import { test } from "node:test";
import assert from "node:assert/strict";
import { generateChallenge } from "../lib/challenges";
import { shortestPath } from "../lib/graph";
import type { RoomState } from "../lib/duel";
const base = process.env.GRAPH_WARS_TEST_URL;
test(
  "Guest duels: isolated identities, duplicate names, protected profiles and one atomic winner",
  { skip: !base },
  async () => {
    const origin = new URL(base!).origin;
    async function request(
      path: string,
      method = "GET",
      body?: unknown,
      cookie = "",
      overrideOrigin = origin,
    ) {
      const response = await fetch(`${origin}${path}`, {
        method,
        headers: {
          ...(cookie ? { Cookie: cookie } : {}),
          ...(method !== "GET"
            ? { "Content-Type": "application/json", Origin: overrideOrigin }
            : {}),
        },
        ...(method !== "GET" ? { body: JSON.stringify(body || {}) } : {}),
      });
      const text = await response.text();
      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        data = { error: text };
      }
      return { response, data };
    }
    assert.equal((await request("/api/profile")).data.account, null);
    assert.equal(
      (await request("/api/profile", "PUT", { displayName: "Blocked" }))
        .response.status,
      401,
    );
    assert.equal(
      (
        await request("/api/rooms", "POST", {
          mode: "path",
          difficulty: "beginner",
        })
      ).response.status,
      401,
    );
    assert.equal(
      (await request("/api/guest", "POST", {}, "", "https://wrong.test"))
        .response.status,
      403,
    );
    const sharedName = "Duplo " + crypto.randomUUID().slice(0, 6);
    const first = await request("/api/guest", "POST", {
        displayName: sharedName,
      }),
      second = await request("/api/guest", "POST", { displayName: sharedName });
    assert.equal(first.response.status, 200);
    assert.equal(second.response.status, 200);
    const firstHeader = first.response.headers.get("set-cookie")!,
      secondHeader = second.response.headers.get("set-cookie")!;
    assert.ok(firstHeader.includes("HttpOnly"));
    assert.ok(firstHeader.includes("SameSite=Lax"));
    const a = firstHeader.split(";")[0],
      b = secondHeader.split(";")[0];
    assert.ok(a !== b, "Guests must have independent sessions");
    assert.ok(
      first.data.guest.id !== second.data.guest.id,
      "Separate stable guest IDs",
    );
    assert.equal(first.data.guest.displayName, second.data.guest.displayName);
    await request("/api/guest", "POST", { displayName: "Novo Nome" }, a);
    assert.equal(
      (await request("/api/profile", "GET", undefined, a)).data.guest
        .displayName,
      "Novo Nome",
    );
    assert.equal(
      (await request("/api/profile", "GET", undefined, b)).data.guest
        .displayName,
      sharedName,
    );
    assert.equal(
      (await request("/api/profile", "PUT", { displayName: "No OAuth" }, a))
        .response.status,
      401,
    );
    await request("/api/guest", "POST", { displayName: sharedName }, a);
    const created = await request(
      "/api/rooms",
      "POST",
      { mode: "path", difficulty: "beginner" },
      a,
    );
    assert.equal(created.response.status, 200);
    const room = created.data.room as RoomState;
    assert.equal(room.status, "waiting");
    const joined = await request(`/api/rooms/${room.code}`, "POST", {}, b);
    assert.equal(joined.response.status, 200);
    assert.equal(joined.data.room.status, "playing");
    const hostView = (
      await request(`/api/rooms/${room.code}`, "GET", undefined, a)
    ).data.room as RoomState;
    assert.equal(hostView.seed, joined.data.room.seed);
    assert.equal(hostView.startsAt, joined.data.room.startsAt);
    assert.equal(hostView.seat, "host");
    assert.equal(joined.data.room.seat, "guest");
    assert.equal(
      (
        await request(
          `/api/rooms/${room.code}`,
          "PUT",
          { path: ["A"], selected: [], colors: {} },
          a,
        )
      ).response.status,
      425,
    );
    const third = await request("/api/guest", "POST", {
      displayName: "Terceiro",
    });
    const c = third.response.headers.get("set-cookie")!.split(";")[0];
    assert.equal(
      (await request(`/api/rooms/${room.code}`, "GET", undefined, c)).response
        .status,
      403,
    );
    assert.equal(
      (await request(`/api/rooms/${room.code}`, "POST", {}, c)).response.status,
      409,
    );
    await new Promise((r) =>
      setTimeout(r, Math.max(0, hostView.startsAt! - Date.now() + 40)),
    );
    const invalid = await request(
      `/api/rooms/${room.code}`,
      "PUT",
      { path: ["A"], selected: [], colors: {} },
      a,
    );
    assert.equal(invalid.data.valid, false);
    assert.equal(invalid.data.room.mistakes, 1);
    await new Promise((r) => setTimeout(r, 430));
    const graph = generateChallenge(room.seed, room.difficulty, room.mode);
    const solution = {
      path: shortestPath(graph).path,
      selected: [],
      colors: {},
      score: 999999999,
      elapsed: 0,
      mode: "color",
    };
    const [submittedA, submittedB] = await Promise.all([
      request(`/api/rooms/${room.code}`, "PUT", solution, a),
      request(`/api/rooms/${room.code}`, "PUT", solution, b),
    ]);
    assert.ok([200, 409].includes(submittedA.response.status));
    assert.ok([200, 409].includes(submittedB.response.status));
    const finishedA = (
      await request(`/api/rooms/${room.code}`, "GET", undefined, a)
    ).data.room as RoomState;
    const finishedB = (
      await request(`/api/rooms/${room.code}`, "GET", undefined, b)
    ).data.room as RoomState;
    assert.equal(finishedA.status, "finished");
    assert.equal(finishedA.winner, finishedB.winner);
    assert.ok(finishedA.winner === "host" || finishedA.winner === "guest");
    assert.ok(
      finishedA.winnerScore! <= 1300 && finishedA.winnerScore! >= 100,
      "Server rejects client-supplied score",
    );
    assert.equal(
      [submittedA, submittedB].filter((r) => r.data.won === true).length,
      1,
      "Exactly one winner",
    );
    assert.equal(
      (
        await request(
          `/api/rooms/${room.code}`,
          "PUT",
          solution,
          a,
          "https://wrong.test",
        )
      ).response.status,
      403,
    );
    const newRoom = (
      await request(
        "/api/rooms",
        "POST",
        { mode: "path", difficulty: "beginner" },
        a,
      )
    ).data.room as RoomState;
    const ready = (await request(`/api/rooms/${newRoom.code}`, "POST", {}, b))
      .data.room as RoomState;
    await new Promise((r) =>
      setTimeout(r, Math.max(0, ready.startsAt! - Date.now() + 40)),
    );
    const otherCookie = finishedA.winner === "host" ? b : a;
    const otherGraph = generateChallenge(
      ready.seed,
      ready.difficulty,
      ready.mode,
    );
    assert.equal(
      (
        await request(
          `/api/rooms/${newRoom.code}`,
          "PUT",
          { path: shortestPath(otherGraph).path, selected: [], colors: {} },
          otherCookie,
        )
      ).data.won,
      true,
    );
    const ranking = (await request("/api/leaderboard")).data;
    assert.ok(
      ranking.players.filter((p: any) => p.displayName === sharedName)
        .length === 2,
      "Same nickname must not merge distinct players in rankings",
    );
    assert.ok(
      ranking.players.every(
        (p: any) =>
          Object.keys(p).sort().join(",") === "displayName,score,wins",
      ),
      "Ranking must not expose account IDs or email",
    );
    assert.equal(
      (await request("/api/leaderboard?scope=season")).data.scope,
      "season",
    );
    const waiting = (
      await request(
        "/api/rooms",
        "POST",
        { mode: "color", difficulty: "beginner" },
        a,
      )
    ).data.room as RoomState;
    assert.equal(
      (await request(`/api/rooms/${waiting.code}`, "DELETE", {}, c)).response
        .status,
      403,
    );
    assert.equal(
      (await request(`/api/rooms/${waiting.code}`, "DELETE", {}, a)).data.room
        .status,
      "cancelled",
    );
    assert.equal(
      (await request(`/api/rooms/${waiting.code}`, "POST", {}, b)).response
        .status,
      409,
    );
  },
);
