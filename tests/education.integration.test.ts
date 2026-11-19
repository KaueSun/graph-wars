import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { grade } from "../lib/education/questions";
const base = process.env.GRAPH_WARS_TEST_URL;
const dbUrl = process.env.GRAPH_WARS_TEST_DATABASE_URL;

test(
  "educational accounts: progress, sealed assessments, classes, permissions, actual diagnostics and deadlines",
  { skip: !base || !dbUrl },
  async () => {
    assert.ok(
      dbUrl!.startsWith("file:"),
      "integration is restricted to an isolated local database",
    );
    const origin = new URL(base!).origin;
    const db = createClient({ url: dbUrl! });
    async function req(
      cookie: string,
      body?: object,
      query = "",
      customOrigin = origin,
    ) {
      const r = await fetch(
        `${origin}/api/education${query ? `?${query}` : ""}`,
        {
          method: body ? "POST" : "GET",
          headers: {
            Cookie: cookie,
            ...(body
              ? { "Content-Type": "application/json", Origin: customOrigin }
              : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        },
      );
      return { status: r.status, data: (await r.json()) as any };
    }
    async function register(name: string) {
      const r = await fetch(`${origin}/api/account`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: origin },
        body: JSON.stringify({
          action: "register",
          name,
          email: `edu-${crypto.randomUUID()}@example.invalid`,
          password: "educacao grafos senha segura",
        }),
      });
      assert.equal(r.status, 200);
      return r.headers.get("set-cookie")!.split(";")[0];
    }
    try {
      const monitor = await register("Monitor educação"),
        student = await register("Aluno educação"),
        outsider = await register("Outra turma");
      assert.equal((await req("")).data.account, false);
      assert.equal(
        (await req("", { action: "createClass", name: "Turma" })).status,
        401,
      );
      assert.equal(
        (
          await req(
            student,
            { action: "start", lessonId: "degree" },
            "",
            "https://evil.invalid",
          )
        ).status,
        400,
      );
      let r = await req(student, { action: "start", lessonId: "degree" });
      assert.equal(r.status, 200);
      let s = r.data.session;
      assert.equal(s.questions.length, 1);
      for (let level = 1; level <= 4; level++) {
        r = await req(student, { action: "hint", sessionId: s.id, index: 0 });
        assert.equal(r.data.level, Math.min(3, level));
        assert.ok(r.data.hint.length > 10);
      }
      assert.equal(
        (await req(student, undefined, `action=session&id=${s.id}`)).data
          .session.hints[0],
        3,
      );
      r = await req(student, {
        action: "answer",
        sessionId: s.id,
        index: 0,
        answer: -999,
      });
      assert.equal(r.data.feedback.correct, false);
      assert.equal(r.data.session.status, "active");
      r = await req(student, {
        action: "answer",
        sessionId: s.id,
        index: 0,
        answer: grade(s.questions[0], undefined).expected,
      });
      assert.equal(r.data.session.score, 100);
      assert.equal(r.data.session.status, "finished");
      const progress = (await req(student)).data;
      assert.ok(progress.completed.includes("degree"));
      assert.equal(progress.history.length, 2);
      assert.equal(progress.history[0].hints, 3);
      assert.equal(
        (await req(outsider, undefined, `action=session&id=${s.id}`)).status,
        404,
      );
      assert.equal((await req(outsider)).data.history.length, 0);
      const config = {
        topics: ["degree", "adjacency"],
        difficulty: "beginner",
        count: 2,
        seconds: 0,
        correction: "end",
        reveal: "close",
      };
      const c = (
        await req(monitor, { action: "createClass", name: "Grafos monitoria" })
      ).data;
      assert.match(c.code, /^[A-F0-9]{10}$/);
      assert.equal(
        (await req(student, undefined, `action=activities&classId=${c.id}`))
          .status,
        403,
      );
      assert.equal(
        (await req(student, { action: "join", code: c.code })).status,
        200,
      );
      assert.equal(
        (await req(student, { action: "join", code: c.code })).status,
        200,
      );
      assert.equal(
        (
          await req(student, {
            action: "renameClass",
            classId: c.id,
            name: "Invasão",
          })
        ).status,
        403,
      );
      assert.equal(
        (
          await req(monitor, {
            action: "renameClass",
            classId: c.id,
            name: "Grafos I",
          })
        ).status,
        200,
      );
      assert.equal(
        (
          await req(student, {
            action: "createActivity",
            classId: c.id,
            title: "Não permitido",
            config,
          })
        ).status,
        403,
      );
      const activity = (
        await req(monitor, {
          action: "createActivity",
          classId: c.id,
          title: "Diagnóstico de fundamentos",
          config,
        })
      ).data;
      assert.ok(activity.id);
      let stats = (
        await req(monitor, undefined, `action=stats&classId=${c.id}`)
      ).data;
      assert.equal(stats.attempts, 0);
      assert.equal(stats.participants, 0);
      assert.deepEqual(stats.topics, []);
      assert.equal(stats.enrolled, 1);
      assert.equal(
        (await req(student, undefined, `action=stats&classId=${c.id}`)).status,
        403,
      );
      assert.equal(
        (await req(outsider, undefined, `action=stats&classId=${c.id}`)).status,
        403,
      );
      assert.equal(
        (
          await req(
            student,
            undefined,
            `action=presentation&activityId=${activity.id}`,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await req(
            monitor,
            undefined,
            `action=presentation&activityId=${activity.id}`,
          )
        ).data.resolutions.length,
        2,
      );
      assert.equal(
        (
          await req(outsider, {
            action: "startActivity",
            activityId: activity.id,
          })
        ).status,
        403,
      );
      const starts = await Promise.all([
        req(student, { action: "startActivity", activityId: activity.id }),
        req(student, { action: "startActivity", activityId: activity.id }),
      ]);
      assert.equal(starts[0].status, 200);
      assert.equal(starts[1].status, 200);
      assert.equal(starts[0].data.session.id, starts[1].data.session.id);
      s = starts[0].data.session;
      assert.equal(JSON.stringify(s).includes('"expected"'), false);
      await req(student, { action: "hint", sessionId: s.id, index: 0 });
      r = await req(student, {
        action: "answer",
        sessionId: s.id,
        index: 0,
        answer: grade(s.questions[0], undefined).expected,
      });
      assert.equal(r.data.feedback, undefined);
      assert.equal(r.data.session.answers[0].correct, null);
      assert.equal(
        (await req(student)).data.history.length,
        2,
        "progress cannot leak sealed activity correctness",
      );
      assert.equal(
        (
          await req(student, {
            action: "answer",
            sessionId: s.id,
            index: 0,
            answer: 0,
          })
        ).status,
        400,
      );
      r = await req(student, {
        action: "answer",
        sessionId: s.id,
        index: 1,
        answer: {},
      });
      assert.equal(r.data.session.status, "finished");
      assert.equal(r.data.session.released, false);
      assert.equal(r.data.session.score, undefined);
      assert.ok(
        r.data.session.results.every((v: any) => v.correct === null && !v.mark),
      );
      assert.equal(
        (
          await req(outsider, {
            action: "closeActivity",
            activityId: activity.id,
          })
        ).status,
        403,
      );
      stats = (
        await req(
          monitor,
          undefined,
          `action=stats&classId=${c.id}&activityId=${activity.id}`,
        )
      ).data;
      assert.equal(stats.attempts, 2);
      assert.equal(stats.correct, 1);
      assert.equal(stats.participants, 1);
      assert.equal(stats.hints, 1);
      assert.equal(stats.responses.length, 2);
      assert.ok(stats.topics.every((v: any) => v.tentative));
      const filtered = (
        await req(
          monitor,
          undefined,
          `action=stats&classId=${c.id}&topic=adjacency`,
        )
      ).data;
      assert.equal(filtered.attempts, 1);
      assert.equal(filtered.correct, 0);
      assert.equal(
        (
          await req(
            monitor,
            undefined,
            `action=stats&classId=${c.id}&from=0&to=1`,
          )
        ).data.attempts,
        0,
      );
      assert.equal(
        (
          await req(
            monitor,
            undefined,
            `action=stats&classId=${c.id}&from=2&to=1`,
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await req(monitor, {
            action: "closeActivity",
            activityId: activity.id,
          })
        ).status,
        200,
      );
      r = await req(student, undefined, `action=session&id=${s.id}`);
      assert.equal(r.data.session.released, true);
      assert.equal(r.data.session.score, 50);
      assert.ok(r.data.session.results[1].mark.explanation.length > 10);
      assert.equal((await req(student)).data.history.length, 4);
      const outsiderClasses = (await req(outsider, undefined, "action=classes"))
        .data.classes;
      assert.equal(outsiderClasses.length, 0);
      // Deadline mutation applies only to this test's isolated SQLite file.
      s = (
        await req(student, {
          action: "start",
          config: { ...config, seconds: 60 },
        })
      ).data.session;
      await db.execute({
        sql: "UPDATE edu_sessions SET deadline=? WHERE id=?",
        args: [Date.now() - 1, s.id],
      });
      r = await req(student, {
        action: "answer",
        sessionId: s.id,
        index: 0,
        answer: grade(s.questions[0], undefined).expected,
      });
      assert.equal(r.data.session.status, "finished");
      assert.equal(r.data.session.answers.length, 0);
      assert.equal(r.data.session.score, 0);
    } finally {
      db.close();
    }
  },
);
