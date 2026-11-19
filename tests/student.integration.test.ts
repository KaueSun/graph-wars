import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { STAGES } from "../lib/career";
import { solve } from "./study-solver";
const base = process.env.GRAPH_WARS_TEST_URL,
  dbUrl = process.env.GRAPH_WARS_TEST_DATABASE_URL;
test(
  "student accounts, all career stages, proof verification, idempotency, recovery, privacy and friendships",
  { skip: !base || !dbUrl },
  async () => {
    assert.ok(dbUrl!.startsWith("file:"));
    const db = createClient({ url: dbUrl! }),
      origin = new URL(base!).origin;
    async function request(
      path: string,
      body?: unknown,
      cookie = "",
      customOrigin = origin,
    ) {
      const r = await fetch(origin + path, {
        method: body ? "POST" : "GET",
        headers: {
          ...(cookie ? { Cookie: cookie } : {}),
          ...(body
            ? { "Content-Type": "application/json", Origin: customOrigin }
            : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      return {
        status: r.status,
        data: (await r.json()) as any,
        cookie: r.headers.get("set-cookie")?.split(";")[0] ?? "",
      };
    }
    const unique = crypto.randomUUID(),
      email = `a-${unique}@example.invalid`,
      password = "grafo teste senha longa",
      second = `b-${unique}@example.invalid`;
    const registration = await request("/api/account", {
      action: "register",
      email,
      password,
      name: "Mesmo nome",
    });
    assert.equal(registration.status, 200);
    assert.match(registration.cookie, /gw_account=/);
    assert.equal(registration.data.recoveryCode.length, 32);
    const a = registration.cookie;
    const another = await request("/api/account", {
      action: "register",
      email: second,
      password,
      name: "Mesmo nome",
    });
    assert.equal(another.status, 200);
    const b = another.cookie;
    const actor = await request("/api/profile", undefined, a);
    assert.equal(actor.data.account.provider, "E-mail");
    assert.equal(
      (
        await request("/api/account", {
          action: "login",
          email,
          password: "senha diferente",
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          "/api/account",
          { action: "login", email, password },
          "",
          "https://evil.test",
        )
      ).status,
      400,
    );
    const ids = (await request("/api/community", undefined, a)).data,
      other = (await request("/api/community", undefined, b)).data;
    assert.notEqual(ids.publicId, other.publicId);
    const profile = await request(
      `/api/community?profile=${ids.publicId}`,
      undefined,
      b,
    );
    assert.equal(JSON.stringify(profile.data).includes(email), false);
    assert.equal(JSON.stringify(profile.data).includes("password"), false);
    assert.equal(
      (
        await request(
          "/api/community",
          { action: "showcase", badges: ["graduate"] },
          a,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          "/api/career",
          { action: "start", stageId: STAGES[1].id },
          a,
        )
      ).status,
      403,
    );
    let firstAttempt = "",
      firstProof: unknown;
    for (const [i, stage] of STAGES.entries()) {
      const start = await request(
        "/api/career",
        { action: "start", stageId: stage.id },
        a,
      );
      assert.equal(start.status, 200, `${stage.id} start`);
      const attemptId = start.data.attemptId,
        proof = solve(start.data.mission);
      if (!i) {
        firstAttempt = attemptId;
        firstProof = proof;
        assert.equal(
          (
            await request(
              "/api/career",
              { action: "submit", attemptId, proof, mistakes: 0 },
              b,
            )
          ).status,
          400,
        );
        assert.equal(
          (
            await request(
              "/api/career",
              { action: "submit", attemptId, proof: {} },
              a,
            )
          ).status,
          400,
        );
        const hint = await request(
          "/api/career",
          { action: "hint", attemptId },
          a,
        );
        assert.equal(typeof hint.data.hint, "string");
      }
      const result = await request(
        "/api/career",
        { action: "submit", attemptId, proof, mistakes: 0, hints: 0 },
        a,
      );
      assert.equal(result.status, 200, `${stage.id} finish`);
      assert.equal(result.data.state.progress.length, i + 1);
    }
    const state = await request("/api/career", undefined, a),
      xp = state.data.xp;
    assert.ok(state.data.badges.some((b: any) => b.badge_id === "graduate"));
    assert.equal(state.data.streak.current, 1);
    const duplicates = await Promise.all(
      Array.from({ length: 3 }, () =>
        request(
          "/api/career",
          {
            action: "submit",
            attemptId: firstAttempt,
            proof: firstProof,
            mistakes: 0,
          },
          a,
        ),
      ),
    );
    assert.ok(duplicates.every((r) => r.data.state.xp === xp));
    await request(
      "/api/community",
      { action: "showcase", badges: ["first", "graduate", "perfect"] },
      a,
    );
    const visible = await request(`/api/community?profile=${ids.publicId}`);
    assert.equal(visible.data.profile.badges.length, 3);
    await request(
      "/api/community",
      { action: "request", publicId: other.publicId },
      a,
    );
    await request(
      "/api/community",
      { action: "request", publicId: ids.publicId },
      b,
    );
    assert.equal(
      (
        await request(
          "/api/community",
          { action: "accept", publicId: other.publicId },
          a,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          "/api/community",
          { action: "accept", publicId: ids.publicId },
          b,
        )
      ).status,
      200,
    );
    assert.equal(
      (await request("/api/community", undefined, a)).data.friends[0].state,
      "accepted",
    );
    await request(
      "/api/community",
      { action: "remove", publicId: other.publicId },
      a,
    );
    assert.equal(
      (await request("/api/community", undefined, b)).data.friends.length,
      0,
    );
    const recovered = await request("/api/account", {
      action: "recover",
      email,
      password: "nova frase secreta segura",
      code: registration.data.recoveryCode,
    });
    assert.equal(recovered.status, 200);
    assert.equal(
      (await request("/api/profile", undefined, a)).data.account,
      null,
    );
    assert.equal(
      (
        await request("/api/account", {
          action: "recover",
          email,
          password,
          code: registration.data.recoveryCode,
        })
      ).status,
      400,
    );
    const restored = await request("/api/career", undefined, recovered.cookie);
    assert.equal(restored.data.xp, xp);
    assert.equal(
      (await request("/api/account", { action: "logout" }, recovered.cookie))
        .status,
      200,
    );
    assert.equal(
      (await request("/api/profile", undefined, recovered.cookie)).data.account,
      null,
    );
    const stored = await db.execute({
      sql: "SELECT password_hash,recovery_hash FROM credentials WHERE email=?",
      args: [email],
    });
    assert.ok(!String(stored.rows[0].password_hash).includes("nova frase"));
    assert.ok(
      !String(stored.rows[0].recovery_hash).includes(
        recovered.data.recoveryCode,
      ),
    );
    db.close();
  },
);
