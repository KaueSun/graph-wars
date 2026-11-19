import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import type { Transaction } from "@libsql/client";
import { databaseClient } from "@/db/client";
import { getAccountUser } from "./auth";
import { ensureProfile, jsonBody, privateHeaders, rateLimit } from "./accounts";
import { LESSONS, lesson, type Topic } from "@/lib/education/content";
import {
  grade,
  question,
  type Answer,
  type Question,
} from "@/lib/education/questions";
import {
  diagnose,
  resultsFor,
  scoreResults,
  type Attempt,
  type SessionConfig,
  type SessionView,
} from "@/lib/education/model";
class EducationError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
const settings = z.object({
  topics: z
    .array(z.enum(LESSONS.map((l) => l.id) as [Topic, ...Topic[]]))
    .min(1)
    .max(32),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  count: z.number().int().min(1).max(30),
  seconds: z.number().int().min(0).max(7200),
  correction: z.enum(["immediate", "end"]),
  reveal: z.enum(["finish", "close"]).default("finish"),
});
export function parseConfig(value: unknown): SessionConfig {
  const parsed = settings.parse(value);
  return { ...parsed, topics: [...new Set(parsed.topics)] };
}
export function makeQuestions(config: SessionConfig, seed: string) {
  return Array.from({ length: config.count }, (_, i) =>
    question(
      config.topics[i % config.topics.length],
      `${seed}:${i}`,
      config.difficulty,
    ),
  );
}
type Row = {
  id: string;
  user_id: string;
  mode: SessionView["mode"];
  lesson_id: Topic | null;
  activity_id: string | null;
  config_json: string;
  questions_json: string;
  status: SessionView["status"];
  created_at: number;
  deadline: number | null;
  finished_at: number | null;
};
async function ownSession(id: string, userId: string) {
  const row = (
    await databaseClient().execute({
      sql: "SELECT * FROM edu_sessions WHERE id=? AND user_id=?",
      args: [id, userId],
    })
  ).rows[0] as unknown as Row | undefined;
  if (!row)
    throw new EducationError("Atividade não encontrada para esta conta.", 404);
  return row;
}
async function monitorClass(id: string, userId: string) {
  const row = (
    await databaseClient().execute({
      sql: "SELECT * FROM edu_classes WHERE id=? AND owner_id=?",
      args: [id, userId],
    })
  ).rows[0];
  if (!row)
    throw new EducationError("Você não é responsável por esta turma.", 403);
  return row;
}
async function viewSession(row: Row): Promise<SessionView> {
  const db = databaseClient(),
    now = Date.now();
  let activityClosed = false;
  if (row.activity_id) {
    const a = (
      await db.execute({
        sql: "SELECT status,due_at FROM edu_activities WHERE id=?",
        args: [row.activity_id],
      })
    ).rows[0];
    activityClosed =
      a?.status === "closed" || (!!a?.due_at && Number(a.due_at) <= now);
  }
  if (
    row.status === "active" &&
    ((row.deadline !== null && row.deadline <= now) || activityClosed)
  ) {
    const ended = row.deadline === null ? now : Math.min(now, row.deadline);
    await db.execute({
      sql: "UPDATE edu_sessions SET status=?,finished_at=? WHERE id=? AND status=?",
      args: ["finished", ended, row.id, "active"],
    });
    row = { ...row, status: "finished", finished_at: ended };
  }
  const records = await db.batch(
      [
        {
          sql: "SELECT * FROM edu_answers WHERE session_id=? ORDER BY question_index,attempt",
          args: [row.id],
        },
        {
          sql: "SELECT question_index,MAX(level) AS level FROM edu_hints WHERE session_id=? GROUP BY question_index",
          args: [row.id],
        },
      ],
      "read",
    ),
    config = JSON.parse(row.config_json) as SessionConfig;
  const released =
      config.correction === "immediate" ||
      (row.status === "finished" &&
        (config.reveal === "finish" || activityClosed)),
    answers = records[0].rows.map((r) => ({
      index: Number(r.question_index),
      attempt: Number(r.attempt),
      correct: !!r.correct,
      hints: Number(r.hints),
      submittedAt: Number(r.submitted_at),
      answer: JSON.parse(String(r.answer_json)) as Answer,
    }));
  const view: SessionView = {
    id: row.id,
    mode: row.mode,
    lessonId: row.lesson_id ?? undefined,
    config,
    questions: JSON.parse(row.questions_json),
    createdAt: Number(row.created_at),
    deadline: row.deadline === null ? null : Number(row.deadline),
    finishedAt: row.finished_at === null ? null : Number(row.finished_at),
    status: row.status,
    hints: Object.fromEntries(
      records[1].rows.map((r) => [String(r.question_index), Number(r.level)]),
    ),
    answers: released ? answers : answers.map((a) => ({ ...a, correct: null })),
    released,
  };
  if (row.status === "finished") {
    const actual = resultsFor({ ...view, answers }, grade, released);
    view.results = released
      ? actual
      : actual.map((r) => ({ ...r, correct: null }));
    view.score = released ? scoreResults(actual) : undefined;
    view.elapsedSeconds = Math.max(
      0,
      Math.round(((view.finishedAt ?? now) - view.createdAt) / 1000),
    );
  }
  return view;
}
export async function educationGET(request: Request) {
  try {
    const user = await getAccountUser(),
      url = new URL(request.url);
    if (!user)
      return Response.json({ account: false }, { headers: privateHeaders });
    await ensureProfile(user);
    const db = databaseClient(),
      action = url.searchParams.get("action") ?? "progress";
    if (action === "session")
      return Response.json(
        {
          session: await viewSession(
            await ownSession(url.searchParams.get("id") ?? "", user.userId),
          ),
        },
        { headers: privateHeaders },
      );
    if (action === "progress") {
      const sessions = (
          await db.execute({
            sql: "SELECT * FROM edu_sessions WHERE user_id=? ORDER BY created_at DESC LIMIT 100",
            args: [user.userId],
          })
        ).rows as unknown as Row[],
        answers = (
          await db.execute({
            sql: `SELECT a.correct,a.hints,a.submitted_at,s.lesson_id,json_extract(s.questions_json,'$[' || a.question_index || '].topic') AS topic,a.question_index,s.id AS session_id FROM edu_answers a JOIN edu_sessions s ON s.id=a.session_id WHERE s.user_id=? AND (s.mode='learn' OR json_extract(s.config_json,'$.correction')='immediate' OR s.status='finished' AND (s.mode='exam' OR json_extract(s.config_json,'$.reveal')='finish' OR EXISTS(SELECT 1 FROM edu_activities x WHERE x.id=s.activity_id AND (x.status='closed' OR x.due_at IS NOT NULL AND x.due_at<=unixepoch()*1000)))) ORDER BY a.submitted_at DESC LIMIT 500`,
            args: [user.userId],
          })
        ).rows;
      const history = answers.map((a) => {
        return {
          sessionId: a.session_id,
          topic: String(a.topic),
          correct: !!a.correct,
          hints: Number(a.hints),
          submittedAt: Number(a.submitted_at),
        };
      });
      const completed = (
        await db.execute({
          sql: "SELECT DISTINCT lesson_id FROM edu_sessions WHERE user_id=? AND mode='learn' AND status='finished' AND EXISTS(SELECT 1 FROM edu_answers WHERE session_id=edu_sessions.id AND correct=1)",
          args: [user.userId],
        })
      ).rows.map((r) => String(r.lesson_id));
      return Response.json(
        {
          account: true,
          completed,
          history,
          sessions: sessions.map((s) => ({
            id: s.id,
            mode: s.mode,
            status: s.status,
            lessonId: s.lesson_id,
            createdAt: s.created_at,
          })),
          recommendations: diagnose(
            history.map((h) => ({ ...h, student: user.userId })),
          ),
        },
        { headers: privateHeaders },
      );
    }
    if (action === "classes") {
      const classes = (
        await db.execute({
          sql: "SELECT c.id,c.name,c.code,c.owner_id=? AS monitor,(SELECT COUNT(*) FROM edu_members m WHERE m.class_id=c.id) AS participants FROM edu_classes c WHERE c.owner_id=? OR EXISTS(SELECT 1 FROM edu_members m WHERE m.class_id=c.id AND m.user_id=?) ORDER BY c.created_at DESC",
          args: [user.userId, user.userId, user.userId],
        })
      ).rows;
      return Response.json(
        { account: true, classes },
        { headers: privateHeaders },
      );
    }
    if (action === "activities") {
      const classId = url.searchParams.get("classId") ?? "",
        c = (
          await db.execute({
            sql: "SELECT * FROM edu_classes WHERE id=?",
            args: [classId],
          })
        ).rows[0];
      if (!c) throw new EducationError("Turma não encontrada.", 404);
      const monitor = c.owner_id === user.userId;
      if (
        !monitor &&
        !(
          await db.execute({
            sql: "SELECT 1 FROM edu_members WHERE class_id=? AND user_id=?",
            args: [classId, user.userId],
          })
        ).rows.length
      )
        throw new EducationError(
          "Entre na turma para acessar suas atividades.",
          403,
        );
      const rows = (
        await db.execute({
          sql: "SELECT a.id,a.title,a.config_json,a.status,a.due_at,a.created_at,(SELECT COUNT(DISTINCT s.user_id) FROM edu_sessions s WHERE s.activity_id=a.id) AS respondents FROM edu_activities a WHERE a.class_id=? ORDER BY a.created_at DESC",
          args: [classId],
        })
      ).rows;
      const activities = rows.map((r) => ({
        ...r,
        config: JSON.parse(String(r.config_json)),
        config_json: undefined,
      }));
      return Response.json(
        { monitor, className: c.name, code: c.code, activities },
        { headers: privateHeaders },
      );
    }
    if (action === "presentation") {
      const row = (
        await db.execute({
          sql: "SELECT a.* FROM edu_activities a JOIN edu_classes c ON c.id=a.class_id WHERE a.id=? AND c.owner_id=?",
          args: [url.searchParams.get("activityId") ?? "", user.userId],
        })
      ).rows[0];
      if (!row)
        throw new EducationError(
          "Apresentação restrita ao responsável pela turma.",
          403,
        );
      const questions = JSON.parse(String(row.questions_json)) as Question[];
      return Response.json(
        { questions, resolutions: questions.map((q) => grade(q, undefined)) },
        { headers: privateHeaders },
      );
    }
    if (action === "stats") {
      const classId = url.searchParams.get("classId") ?? "";
      await monitorClass(classId, user.userId);
      const activityId = url.searchParams.get("activityId"),
        topic = url.searchParams.get("topic"),
        from = Number(url.searchParams.get("from") ?? 0),
        to = Number(url.searchParams.get("to") ?? Date.now());
      if (!Number.isFinite(from) || !Number.isFinite(to) || from > to)
        throw new EducationError("Período inválido.");
      const records = (
        await db.execute({
          sql: `SELECT a.correct,a.hints,a.submitted_at,a.answer_json,s.user_id,p.display_name,json_extract(s.questions_json,'$[' || a.question_index || '].topic') AS topic,a.question_index,s.activity_id FROM edu_answers a JOIN edu_sessions s ON s.id=a.session_id JOIN edu_activities x ON x.id=s.activity_id JOIN profiles p ON p.user_id=s.user_id WHERE x.class_id=? AND a.submitted_at>=? AND a.submitted_at<=? AND (? IS NULL OR x.id=?) ORDER BY a.submitted_at DESC LIMIT 10001`,
          args: [classId, from, to, activityId, activityId],
        })
      ).rows;
      const limited = records.length > 10000;
      const rows = records
        .slice(0, 10000)
        .map((r) => {
          return {
            topic: String(r.topic),
            correct: !!r.correct,
            student: String(r.user_id),
            submittedAt: Number(r.submitted_at),
            activity: String(r.activity_id),
            questionIndex: Number(r.question_index),
            hints: Number(r.hints),
            name: String(r.display_name),
            answer: JSON.parse(String(r.answer_json)) as Answer,
          };
        })
        .filter((r) => !topic || r.topic === topic);
      const threshold = Number(url.searchParams.get("threshold") ?? 0.6),
        minSamples = Number(url.searchParams.get("minSamples") ?? 5);
      if (
        !Number.isFinite(threshold) ||
        threshold < 0 ||
        threshold > 1 ||
        !Number.isInteger(minSamples) ||
        minSamples < 1 ||
        minSamples > 100
      )
        throw new EducationError("Critério de revisão inválido.");
      const groups = new Map<string, typeof rows>();
      for (const r of rows) {
        const key = `${r.activity}:${r.questionIndex}`;
        groups.set(key, [...(groups.get(key) ?? []), r]);
      }
      const questions = [...groups]
        .map(([key, g]) => ({
          key,
          topic: g[0].topic,
          attempts: g.length,
          errors: g.filter((r) => !r.correct).length,
          participants: new Set(g.map((r) => r.student)).size,
        }))
        .sort((a, b) => b.errors / b.attempts - a.errors / a.attempts);
      const days = [
        ...new Set(
          rows.map((r) =>
            new Date(r.submittedAt).toLocaleDateString("en-CA", {
              timeZone: "America/Sao_Paulo",
            }),
          ),
        ),
      ].sort();
      const members = Number(
        (
          await db.execute({
            sql: "SELECT COUNT(*) AS n FROM edu_members WHERE class_id=?",
            args: [classId],
          })
        ).rows[0].n,
      );
      return Response.json(
        {
          participants: new Set(rows.map((r) => r.student)).size,
          enrolled: members,
          attempts: rows.length,
          correct: rows.filter((r) => r.correct).length,
          hints: rows.filter((r) => r.hints > 0).length,
          topics: diagnose(rows, threshold, minSamples),
          questions,
          limited,
          responses: rows
            .slice(0, 200)
            .map(({ student, ...response }) => response),
          evolution: days.map((day) => {
            const a = rows.filter(
              (r) =>
                new Date(r.submittedAt).toLocaleDateString("en-CA", {
                  timeZone: "America/Sao_Paulo",
                }) === day,
            );
            return {
              day,
              correct: a.filter((r) => r.correct).length,
              attempts: a.length,
              participants: new Set(a.map((r) => r.student)).size,
            };
          }),
        },
        { headers: privateHeaders },
      );
    }
    throw new EducationError("Consulta inválida.");
  } catch (e) {
    return fail(e);
  }
}
async function insertSession(
  userId: string,
  mode: Row["mode"],
  config: SessionConfig,
  questions: Question[],
  lessonId: Topic | null = null,
  activityId: string | null = null,
  due: number | null = null,
) {
  const now = Date.now(),
    id = randomUUID(),
    deadline = config.seconds ? now + config.seconds * 1000 : null;
  await databaseClient().execute({
    sql: "INSERT INTO edu_sessions(id,user_id,mode,lesson_id,activity_id,config_json,questions_json,created_at,deadline) VALUES(?,?,?,?,?,?,?,?,?)",
    args: [
      id,
      userId,
      mode,
      lessonId,
      activityId,
      JSON.stringify(config),
      JSON.stringify(questions),
      now,
      due === null
        ? deadline
        : deadline === null
          ? due
          : Math.min(deadline, due),
    ],
  });
  return viewSession(await ownSession(id, userId));
}
export async function educationPOST(request: Request) {
  try {
    const body = await jsonBody(request),
      user = await getAccountUser();
    if (!user)
      throw new EducationError(
        "Entre na conta para sincronizar ou participar de uma turma.",
        401,
      );
    await ensureProfile(user);
    await rateLimit(`education:${user.userId}`, 300);
    const db = databaseClient();
    if (body.action === "start") {
      if (body.lessonId) {
        const l = lesson(String(body.lessonId)),
          config = parseConfig({
            topics: [l.id],
            difficulty: body.difficulty ?? "beginner",
            count: 1,
            seconds: 0,
            correction: "immediate",
            reveal: "finish",
          });
        return Response.json(
          {
            session: await insertSession(
              user.userId,
              "learn",
              config,
              makeQuestions(config, randomUUID()),
              l.id,
            ),
          },
          { headers: privateHeaders },
        );
      }
      const config = parseConfig(body.config);
      return Response.json(
        {
          session: await insertSession(
            user.userId,
            "exam",
            { ...config, reveal: "finish" },
            makeQuestions(config, randomUUID()),
          ),
        },
        { headers: privateHeaders },
      );
    }
    if (body.action === "createClass") {
      const name = z.string().trim().min(2).max(80).parse(body.name),
        count = Number(
          (
            await db.execute({
              sql: "SELECT COUNT(*) AS n FROM edu_classes WHERE owner_id=?",
              args: [user.userId],
            })
          ).rows[0].n,
        );
      if (count >= 30)
        throw new EducationError("Limite de 30 turmas por responsável.");
      const id = randomUUID(),
        code = randomBytes(5).toString("hex").toUpperCase();
      await db.execute({
        sql: "INSERT INTO edu_classes(id,owner_id,name,code,created_at) VALUES(?,?,?,?,?)",
        args: [id, user.userId, name, code, Date.now()],
      });
      return Response.json({ id, code }, { headers: privateHeaders });
    }
    if (body.action === "join") {
      const code = z
          .string()
          .trim()
          .toUpperCase()
          .regex(/^[A-F0-9]{10}$/)
          .parse(body.code),
        c = (
          await db.execute({
            sql: "SELECT id,owner_id FROM edu_classes WHERE code=?",
            args: [code],
          })
        ).rows[0];
      if (!c) throw new EducationError("Código de turma não encontrado.", 404);
      if (c.owner_id === user.userId)
        throw new EducationError("Você já é responsável por esta turma.");
      await db.execute({
        sql: "INSERT OR IGNORE INTO edu_members(class_id,user_id,joined_at) VALUES(?,?,?)",
        args: [String(c.id), user.userId, Date.now()],
      });
      return Response.json({ classId: c.id }, { headers: privateHeaders });
    }
    if (body.action === "renameClass") {
      const id = z.string().uuid().parse(body.classId);
      await monitorClass(id, user.userId);
      const name = z.string().trim().min(2).max(80).parse(body.name);
      await db.execute({
        sql: "UPDATE edu_classes SET name=? WHERE id=?",
        args: [name, id],
      });
      return Response.json({ ok: true }, { headers: privateHeaders });
    }
    if (body.action === "createActivity") {
      const classId = z.string().uuid().parse(body.classId);
      await monitorClass(classId, user.userId);
      const config = parseConfig(body.config),
        title = z.string().trim().min(2).max(100).parse(body.title),
        due =
          body.dueAt == null
            ? null
            : z
                .number()
                .int()
                .min(Date.now() + 60000)
                .parse(body.dueAt),
        id = randomUUID(),
        questions = makeQuestions(config, randomUUID());
      await db.execute({
        sql: "INSERT INTO edu_activities(id,class_id,title,config_json,questions_json,created_at,due_at) VALUES(?,?,?,?,?,?,?)",
        args: [
          id,
          classId,
          title,
          JSON.stringify(config),
          JSON.stringify(questions),
          Date.now(),
          due,
        ],
      });
      return Response.json({ id }, { headers: privateHeaders });
    }
    if (body.action === "closeActivity") {
      const id = z.string().uuid().parse(body.activityId),
        row = (
          await db.execute({
            sql: "SELECT class_id FROM edu_activities WHERE id=?",
            args: [id],
          })
        ).rows[0];
      if (!row) throw new EducationError("Atividade não encontrada.", 404);
      await monitorClass(String(row.class_id), user.userId);
      await db.batch(
        [
          {
            sql: "UPDATE edu_activities SET status='closed' WHERE id=?",
            args: [id],
          },
          {
            sql: "UPDATE edu_sessions SET status='finished',finished_at=? WHERE activity_id=? AND status='active'",
            args: [Date.now(), id],
          },
        ],
        "write",
      );
      return Response.json({ ok: true }, { headers: privateHeaders });
    }
    if (body.action === "startActivity") {
      const id = z.string().uuid().parse(body.activityId),
        row = (
          await db.execute({
            sql: "SELECT a.* FROM edu_activities a JOIN edu_members m ON m.class_id=a.class_id WHERE a.id=? AND m.user_id=?",
            args: [id, user.userId],
          })
        ).rows[0];
      if (!row)
        throw new EducationError(
          "Atividade indisponível para esta conta.",
          403,
        );
      const existing = (
        await db.execute({
          sql: "SELECT * FROM edu_sessions WHERE activity_id=? AND user_id=? ORDER BY created_at LIMIT 1",
          args: [id, user.userId],
        })
      ).rows[0] as unknown as Row | undefined;
      if (existing)
        return Response.json(
          { session: await viewSession(existing) },
          { headers: privateHeaders },
        );
      if (
        row.status !== "open" ||
        (row.due_at && Number(row.due_at) <= Date.now())
      )
        throw new EducationError("Esta atividade está encerrada.");
      // Serialize participation so simultaneous starts use one assessment per member.
      const tx = await db.transaction("write");
      let sessionId: string;
      try {
        const old = (
          await tx.execute({
            sql: "SELECT id FROM edu_sessions WHERE activity_id=? AND user_id=?",
            args: [id, user.userId],
          })
        ).rows[0];
        if (old) sessionId = String(old.id);
        else {
          sessionId = randomUUID();
          const config = JSON.parse(String(row.config_json)) as SessionConfig,
            now = Date.now(),
            time = config.seconds ? now + config.seconds * 1000 : null,
            due = row.due_at === null ? null : Number(row.due_at);
          await tx.execute({
            sql: "INSERT INTO edu_sessions(id,user_id,mode,activity_id,config_json,questions_json,created_at,deadline) VALUES(?,?,?,?,?,?,?,?)",
            args: [
              sessionId,
              user.userId,
              "activity",
              id,
              String(row.config_json),
              String(row.questions_json),
              now,
              due === null ? time : time === null ? due : Math.min(time, due),
            ],
          });
        }
        await tx.commit();
      } finally {
        tx.close();
      }
      return Response.json(
        {
          session: await viewSession(await ownSession(sessionId, user.userId)),
        },
        { headers: privateHeaders },
      );
    }
    const row = await ownSession(
        z.string().uuid().parse(body.sessionId),
        user.userId,
      ),
      view = await viewSession(row);
    if (view.status === "finished")
      return Response.json({ session: view }, { headers: privateHeaders });
    if (body.action === "finish") {
      await db.execute({
        sql: "UPDATE edu_sessions SET status='finished',finished_at=? WHERE id=? AND user_id=? AND status='active'",
        args: [Date.now(), row.id, user.userId],
      });
      return Response.json(
        { session: await viewSession(await ownSession(row.id, user.userId)) },
        { headers: privateHeaders },
      );
    }
    const index = z
        .number()
        .int()
        .min(0)
        .max(view.questions.length - 1)
        .parse(body.index),
      q = view.questions[index];
    const tx = await db.transaction("write");
    let response: unknown;
    try {
      const fresh = (
        await tx.execute({
          sql: "SELECT status,deadline FROM edu_sessions WHERE id=?",
          args: [row.id],
        })
      ).rows[0];
      if (
        fresh.status !== "active" ||
        (fresh.deadline !== null && Number(fresh.deadline) <= Date.now())
      )
        throw new EducationError(
          "O prazo terminou. Atualize a atividade para ver o resultado.",
        );
      if (body.action === "hint") {
        const last = Number(
            (
              await tx.execute({
                sql: "SELECT COALESCE(MAX(level),0) AS n FROM edu_hints WHERE session_id=? AND question_index=?",
                args: [row.id, index],
              })
            ).rows[0].n,
          ),
          level = Math.min(3, last + 1);
        if (last < 3)
          await tx.execute({
            sql: "INSERT INTO edu_hints(session_id,question_index,level,used_at) VALUES(?,?,?,?)",
            args: [row.id, index, level, Date.now()],
          });
        response = { level, hint: lesson(q.topic).hints[level - 1] };
      } else if (body.action === "answer") {
        const prev = (
            await tx.execute({
              sql: "SELECT COUNT(*) AS n FROM edu_answers WHERE session_id=? AND question_index=?",
              args: [row.id, index],
            })
          ).rows[0],
          attempt = Number(prev.n) + 1;
        if (attempt > 1 && row.mode !== "learn")
          throw new EducationError("Esta questão já foi enviada.");
        if (attempt > 100)
          throw new EducationError("Inicie uma nova prática para continuar.");
        const mark = grade(q, body.answer),
          hints = Number(
            (
              await tx.execute({
                sql: "SELECT COUNT(*) AS n FROM edu_hints WHERE session_id=? AND question_index=?",
                args: [row.id, index],
              })
            ).rows[0].n,
          );
        const encoded = JSON.stringify(body.answer ?? null);
        if (encoded.length > 12000)
          throw new EducationError("Resposta muito grande.");
        await tx.execute({
          sql: "INSERT INTO edu_answers(session_id,question_index,attempt,answer_json,correct,hints,submitted_at) VALUES(?,?,?,?,?,?,?)",
          args: [
            row.id,
            index,
            attempt,
            encoded,
            Number(mark.correct),
            hints,
            Date.now(),
          ],
        });
        const answered = Number(
          (
            await tx.execute({
              sql: "SELECT COUNT(DISTINCT question_index) AS n FROM edu_answers WHERE session_id=?",
              args: [row.id],
            })
          ).rows[0].n,
        );
        if (
          (row.mode === "learn" && mark.correct) ||
          (row.mode !== "learn" && answered === view.questions.length)
        )
          await tx.execute({
            sql: "UPDATE edu_sessions SET status='finished',finished_at=? WHERE id=?",
            args: [Date.now(), row.id],
          });
        response =
          view.config.correction === "immediate"
            ? { feedback: mark }
            : { recorded: true };
      } else throw new EducationError("Operação inválida.");
      await tx.commit();
    } finally {
      tx.close();
    }
    return Response.json(
      {
        ...(response as object),
        session: await viewSession(await ownSession(row.id, user.userId)),
      },
      { headers: privateHeaders },
    );
  } catch (e) {
    return fail(e);
  }
}
function fail(e: unknown) {
  const message =
    e instanceof EducationError
      ? e.message
      : e instanceof z.ZodError
        ? "Confira os campos e limites da configuração."
        : "Não foi possível concluir. Tente novamente.";
  return Response.json(
    { error: message },
    {
      status: e instanceof EducationError ? e.status : 400,
      headers: privateHeaders,
    },
  );
}
