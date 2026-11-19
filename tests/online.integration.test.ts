import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@libsql/client";
import { generateChallenge } from "../lib/challenges";
import {
  chromaticSolution,
  shortestPath,
  neighbors,
  pathCost,
} from "../lib/graph";
import type { RoomState } from "../lib/duel";
const base = process.env.GRAPH_WARS_TEST_URL;
const dbUrl = process.env.GRAPH_WARS_TEST_DATABASE_URL;
test(
  "Persistent rooms: capacity races, all-player settlement, rematch, host authority, bans, chat, timeouts and leaderboard",
  { skip: !base || !dbUrl },
  async () => {
    assert.ok(
      dbUrl!.startsWith("file:"),
      "Integration requires an isolated local database, never production",
    );
    const db = createClient({ url: dbUrl! });
    const origin = new URL(base!).origin;
    async function request(
      path: string,
      method = "GET",
      body: unknown = undefined,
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
        ...(method !== "GET" ? { body: JSON.stringify(body ?? {}) } : {}),
      });
      return {
        status: response.status,
        data: (await response.json()) as any,
        headers: response.headers,
      };
    }
    async function guest(name: string) {
      const result = await request("/api/guest", "POST", { displayName: name });
      assert.equal(result.status, 200);
      return {
        cookie: result.headers.get("set-cookie")!.split(";")[0],
        id: `guest:${result.data.guest.id}`,
      };
    }
    const shared = `Equipe ${crypto.randomUUID().slice(0, 6)}`;
    const a = await guest(shared),
      b = await guest(shared),
      c = await guest("Terceiro"),
      d = await guest("Quarto");
    assert.notEqual(a.cookie, b.cookie);
    assert.notEqual(a.id, b.id);
    assert.equal((await request("/api/profile")).data.account, null);
    assert.equal(
      (await request("/api/profile", "PUT", { displayName: "no" }, a.cookie))
        .status,
      401,
    );
    assert.equal(
      (
        await request("/api/rooms", "POST", {
          mode: "path",
          difficulty: "beginner",
        })
      ).status,
      401,
    );
    assert.equal(
      (await request("/api/rooms", "POST", {}, a.cookie, "https://wrong.test"))
        .status,
      403,
    );
    const created = await request(
      "/api/rooms",
      "POST",
      {
        mode: "color",
        difficulty: "advanced",
        maxPlayers: 3,
        roundSeconds: 30,
      },
      a.cookie,
    );
    assert.equal(created.status, 200);
    const room = created.data.room as RoomState,
      route = `/api/rooms/${room.code}`;
    assert.equal(room.members.length, 1);
    assert.equal(room.roundId, null);
    const joinB = await request(route, "POST", {}, b.cookie);
    assert.equal(joinB.status, 200);
    assert.equal(
      joinB.data.room.status,
      "waiting",
      "Host explicitly starts rounds",
    );
    const race = await Promise.all([
      request(route, "POST", {}, c.cookie),
      request(route, "POST", {}, d.cookie),
    ]);
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
    const third = race[0].status === 200 ? c : d,
      outsider = race[0].status === 200 ? d : c;
    assert.equal(
      (await request(route, "GET", undefined, outsider.cookie)).status,
      403,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "start", roundNumber: 0 },
          b.cookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "ban", playerId: a.id },
          b.cookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          {
            action: "settings",
            revision: 0,
            mode: "path",
            difficulty: "beginner",
            maxPlayers: 2,
            roundSeconds: 30,
          },
          a.cookie,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "chat", text: "x".repeat(281) },
          a.cookie,
        )
      ).status,
      400,
    );
    const chat = await request(
      route,
      "PATCH",
      { action: "chat", text: "<b>Olá sala</b>" },
      a.cookie,
    );
    assert.equal(chat.status, 200);
    assert.equal(
      (await request(route, "GET", undefined, b.cookie)).data.room.messages[0]
        .text,
      "<b>Olá sala</b>",
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "chat", text: "spam" },
          a.cookie,
        )
      ).status,
      429,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "chat", text: "invasão" },
          outsider.cookie,
        )
      ).status,
      403,
    );
    const starts = await Promise.all([
      request(route, "PATCH", { action: "start", roundNumber: 0 }, a.cookie),
      request(route, "PATCH", { action: "start", roundNumber: 0 }, a.cookie),
    ]);
    assert.deepEqual(starts.map((r) => r.status).sort(), [200, 409]);
    let current = starts.find((r) => r.status === 200)!.data.room as RoomState;
    assert.equal(current.entries.length, 3);
    assert.equal(current.roundNumber, 1);
    const guestView = (await request(route, "GET", undefined, b.cookie)).data
      .room as RoomState;
    assert.equal(current.seed, guestView.seed);
    assert.equal(current.deadline, guestView.deadline);
    assert.equal(
      (
        await request(
          route,
          "PUT",
          { roundId: current.roundId, path: [], selected: [], colors: {} },
          a.cookie,
        )
      ).status,
      425,
    );
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, current.startsAt! - Date.now() + 50)),
    );
    const invalid = await request(
      route,
      "PUT",
      { roundId: current.roundId, path: [], selected: [], colors: {} },
      a.cookie,
    );
    assert.equal(invalid.data.valid, false);
    assert.equal(invalid.data.room.mistakes, 1);
    await new Promise((resolve) => setTimeout(resolve, 430));
    const graph = generateChallenge(
      current.seed,
      current.difficulty,
      current.mode,
    );
    const colors = chromaticSolution(graph).colors;
    assert.ok(
      Object.keys(colors).length >= 12,
      "Advanced coloring accepts all 12–14 vertices",
    );
    const payload = {
      roundId: current.roundId,
      path: [],
      selected: [],
      colors,
      score: 99999999,
      elapsed: 0,
    };
    const first = await request(route, "PUT", payload, a.cookie);
    assert.equal(first.status, 200);
    assert.equal(first.data.valid, true);
    assert.equal(first.data.room.status, "playing");
    assert.equal(first.data.room.winnerId, null);
    assert.equal(
      (await request(route, "GET", undefined, b.cookie)).data.room.entries.find(
        (e: any) => e.playerId === a.id,
      ).score,
      0,
      "Opponent score hidden until result",
    );
    assert.equal((await request(route, "PUT", payload, a.cookie)).status, 409);
    const next = await request(route, "PUT", payload, b.cookie);
    assert.equal(next.data.room.status, "playing");
    const finish = await request(
      route,
      "PUT",
      { roundId: current.roundId, giveUp: true },
      third.cookie,
    );
    assert.equal(finish.status, 200);
    current = finish.data.room;
    assert.equal(current.status, "finished");
    assert.equal(
      current.winnerId,
      b.id,
      "More points beats the first valid solution",
    );
    assert.equal(current.members.length, 3);
    assert.equal(current.code, room.code);
    assert.ok(current.winnerScore! <= 1800);
    let ledger = await db.execute({
      sql: "SELECT COUNT(*) AS n FROM rooms WHERE code=?",
      args: [`round-${current.roundId}`],
    });
    assert.equal(ledger.rows[0].n, 1);
    await Promise.all([
      request(route, "GET", undefined, a.cookie),
      request(route, "GET", undefined, b.cookie),
    ]);
    ledger = await db.execute({
      sql: "SELECT COUNT(*) AS n FROM rooms WHERE code=?",
      args: [`round-${current.roundId}`],
    });
    assert.equal(ledger.rows[0].n, 1, "Settlement is idempotent");
    const saved = await request(
      route,
      "PATCH",
      {
        action: "settings",
        revision: current.revision,
        mode: "path",
        difficulty: "beginner",
        maxPlayers: 3,
        roundSeconds: 30,
      },
      a.cookie,
    );
    assert.equal(saved.status, 200);
    const rematch = await request(
      route,
      "PATCH",
      { action: "start", roundNumber: 1 },
      a.cookie,
    );
    assert.equal(rematch.status, 200);
    const secondRound = rematch.data.room as RoomState;
    assert.equal(secondRound.code, current.code);
    assert.equal(secondRound.members.length, 3);
    assert.notEqual(secondRound.roundId, current.roundId);
    assert.notEqual(secondRound.seed, current.seed);
    assert.equal(
      (await request(route, "PUT", payload, a.cookie)).status,
      409,
      "Late previous-round payload rejected",
    );
    const changed = await request(
      route,
      "PATCH",
      {
        action: "settings",
        revision: secondRound.revision,
        mode: "euler",
        difficulty: "intermediate",
        maxPlayers: 4,
        roundSeconds: 120,
      },
      a.cookie,
    );
    assert.equal(changed.status, 200);
    assert.equal(changed.data.room.mode, "path");
    assert.equal(changed.data.room.nextSettings.mode, "euler");
    assert.equal(changed.data.room.deadline, secondRound.deadline);
    const watching = await request(route, "POST", {}, outsider.cookie);
    assert.equal(watching.status, 200);
    assert.ok(
      !watching.data.room.entries.some((e: any) => e.playerId === outsider.id),
    );
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, secondRound.startsAt! - Date.now() + 50)),
    );
    assert.equal(
      (
        await request(
          route,
          "PUT",
          { roundId: secondRound.roundId, giveUp: true },
          outsider.cookie,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "ban", playerId: a.id },
          a.cookie,
        )
      ).status,
      400,
    );
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "ban", playerId: third.id },
          a.cookie,
        )
      ).status,
      200,
    );
    assert.equal(
      (await request(route, "GET", undefined, third.cookie)).status,
      403,
    );
    assert.equal((await request(route, "POST", {}, third.cookie)).status, 403);
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "chat", text: "ban evasion" },
          third.cookie,
        )
      ).status,
      403,
    );
    const secondGraph = generateChallenge(
      secondRound.seed,
      secondRound.difficulty,
      secondRound.mode,
    );
    assert.equal(
      (
        await request(
          route,
          "PUT",
          {
            roundId: secondRound.roundId,
            path: shortestPath(secondGraph).path,
            selected: [],
            colors: {},
          },
          a.cookie,
        )
      ).data.valid,
      true,
    );
    const secondFinish = await request(
      route,
      "PUT",
      { roundId: secondRound.roundId, giveUp: true },
      b.cookie,
    );
    assert.equal(secondFinish.data.room.status, "finished");
    assert.equal(secondFinish.data.room.winnerId, a.id);
    const ranking = (await request("/api/leaderboard")).data;
    assert.equal(
      ranking.players.filter((p: any) => p.displayName === shared).length,
      2,
      "Duplicate names retain distinct totals across rounds",
    );
    assert.ok(
      ranking.players.every(
        (p: any) =>
          Object.keys(p).sort().join(",") === "displayName,publicId,score,wins",
      ),
    );
    assert.equal((await request(route, "DELETE", {}, a.cookie)).status, 200);
    const newHost = (await request(route, "GET", undefined, b.cookie)).data
      .room as RoomState;
    assert.equal(newHost.seat, "host");
    assert.equal(newHost.code, room.code);
    assert.equal(newHost.members.length, 2);
    assert.equal(
      (
        await request(
          route,
          "PATCH",
          { action: "start", roundNumber: 2 },
          a.cookie,
        )
      ).status,
      403,
    );
    const thirdRound = (
      await request(
        route,
        "PATCH",
        { action: "start", roundNumber: 2 },
        b.cookie,
      )
    ).data.room as RoomState;
    assert.equal(thirdRound.mode, "euler");
    assert.equal(thirdRound.entries.length, 2);
    // Move only the isolated test database clock instead of waiting two minutes.
    await db.execute({
      sql: "UPDATE lobby_rounds SET starts_at=?,deadline=? WHERE id=?",
      args: [Date.now() - 121000, Date.now() - 1, thirdRound.roundId],
    });
    const timedOut = (await request(route, "GET", undefined, b.cookie)).data
      .room as RoomState;
    assert.equal(timedOut.status, "finished");
    assert.equal(timedOut.winnerId, null);
    assert.ok(timedOut.entries.every((e) => e.status === "timeout"));
    assert.equal(
      (
        await request(
          route,
          "PUT",
          { roundId: thirdRound.roundId, giveUp: true },
          b.cookie,
        )
      ).status,
      409,
    );
    await request(
      route,
      "PATCH",
      {
        action: "settings",
        revision: timedOut.revision,
        mode: "path",
        difficulty: "beginner",
        maxPlayers: 4,
        roundSeconds: 30,
      },
      b.cookie,
    );
    const partial = (
      await request(
        route,
        "PATCH",
        { action: "start", roundNumber: 3 },
        b.cookie,
      )
    ).data.room as RoomState;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, partial.startsAt! - Date.now() + 40)),
    );
    const partialGraph = generateChallenge(
      partial.seed,
      partial.difficulty,
      partial.mode,
    );
    const partialSolution = {
      roundId: partial.roundId,
      path: shortestPath(partialGraph).path,
      selected: [],
      colors: {},
    };
    assert.equal(
      (await request(route, "PUT", partialSolution, b.cookie)).data.room.status,
      "playing",
    );
    await db.execute({
      sql: "UPDATE lobby_rounds SET deadline=? WHERE id=?",
      args: [Date.now() - 1, partial.roundId],
    });
    const timeoutWin = (await request(route, "GET", undefined, b.cookie)).data
      .room as RoomState;
    assert.equal(timeoutWin.status, "finished");
    assert.equal(timeoutWin.winnerId, b.id);
    assert.equal(
      timeoutWin.entries.find((e) => e.playerId === outsider.id)?.status,
      "timeout",
    );
    const concurrent = (
      await request(
        route,
        "PATCH",
        { action: "start", roundNumber: 4 },
        b.cookie,
      )
    ).data.room as RoomState;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, concurrent.startsAt! - Date.now() + 40)),
    );
    const cg = generateChallenge(
      concurrent.seed,
      concurrent.difficulty,
      concurrent.mode,
    );
    const simultaneous = {
      roundId: concurrent.roundId,
      path: shortestPath(cg).path,
      selected: [],
      colors: {},
    };
    const sent = await Promise.all([
      request(route, "PUT", simultaneous, b.cookie),
      request(route, "PUT", simultaneous, outsider.cookie),
    ]);
    assert.ok(
      sent.every(
        (response) => response.status === 200 && response.data.valid === true,
      ),
    );
    const finalRound = (await request(route, "GET", undefined, b.cookie)).data
      .room as RoomState;
    assert.equal(finalRound.status, "finished");
    assert.equal(
      finalRound.entries.filter((e) => e.status === "solved").length,
      2,
    );
    const awards = await db.execute({
      sql: "SELECT COUNT(*) AS n FROM rooms WHERE code=?",
      args: [`round-${finalRound.roundId}`],
    });
    assert.equal(awards.rows[0].n, finalRound.winnerId ? 1 : 0);
    // A slower, cheaper route must beat an earlier expensive submission.
    let fixtureSeed = "",
      expensive: string[] = [];
    for (let i = 0; i < 100 && !expensive.length; i++) {
      const seed = `competitive-${i}`,
        graph = generateChallenge(seed, "beginner", "path"),
        optimum = shortestPath(graph).cost,
        path = [graph.start];
      function visit(): boolean {
        if (path.at(-1) === graph.end) {
          if (pathCost(graph, path) > optimum) {
            expensive = [...path];
            return true;
          }
          return false;
        }
        for (const next of neighbors(graph, path.at(-1)!)) {
          if (path.includes(next.id)) continue;
          path.push(next.id);
          if (visit()) return true;
          path.pop();
        }
        return false;
      }
      if (visit()) fixtureSeed = seed;
    }
    assert.ok(expensive.length);
    let competitive = (
      await request(
        route,
        "PATCH",
        { action: "start", roundNumber: 5 },
        b.cookie,
      )
    ).data.room as RoomState;
    await db.execute({
      sql: "UPDATE lobby_rounds SET seed=? WHERE id=?",
      args: [fixtureSeed, competitive.roundId],
    });
    competitive = (await request(route, "GET", undefined, b.cookie)).data.room;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, competitive.startsAt! - Date.now() + 40)),
    );
    const submitted = await request(
      route,
      "PUT",
      {
        roundId: competitive.roundId,
        path: expensive,
        selected: [],
        colors: {},
        routeCost: 0,
        score: 9999999,
      },
      outsider.cookie,
    );
    assert.equal(submitted.status, 200);
    assert.equal(submitted.data.valid, true);
    assert.equal(submitted.data.room.status, "playing");
    assert.equal(submitted.data.room.winnerId, null);
    assert.equal(submitted.data.room.mistakes, 0);
    const reference = generateChallenge(fixtureSeed, "beginner", "path"),
      best = shortestPath(reference);
    assert.equal(
      submitted.data.room.entries.find((e: any) => e.playerId === outsider.id)
        .routeCost,
      pathCost(reference, expensive),
    );
    const hidden = (await request(route, "GET", undefined, b.cookie)).data.room;
    assert.equal(
      hidden.entries.find((e: any) => e.playerId === outsider.id).routeCost,
      null,
    );
    const cheaper = await request(
      route,
      "PUT",
      {
        roundId: competitive.roundId,
        path: best.path,
        selected: [],
        colors: {},
      },
      b.cookie,
    );
    assert.equal(cheaper.data.room.status, "finished");
    assert.equal(cheaper.data.room.winnerId, b.id);
    const winner = cheaper.data.room.entries.find(
        (e: any) => e.playerId === b.id,
      ),
      other = cheaper.data.room.entries.find(
        (e: any) => e.playerId === outsider.id,
      );
    assert.equal(winner.routeCost, best.cost);
    assert.equal(winner.score, 1300);
    assert.ok(winner.score > other.score);
    assert.ok(winner.elapsedMs >= other.elapsedMs);
    // Unfinished rounds from the previous deployment only accepted optimal paths.
    const transition = (
      await request(
        route,
        "PATCH",
        { action: "start", roundNumber: 6 },
        b.cookie,
      )
    ).data.room as RoomState;
    await new Promise((resolve) =>
      setTimeout(resolve, Math.max(0, transition.startsAt! - Date.now() + 40)),
    );
    await db.execute({
      sql: "UPDATE lobby_entries SET status='solved',score=1200,elapsed_ms=0,finished_at=?,route_cost=NULL WHERE round_id=? AND player_id=?",
      args: [transition.startsAt, transition.roundId, outsider.id],
    });
    const tg = generateChallenge(
        transition.seed,
        transition.difficulty,
        "path",
      ),
      tp = shortestPath(tg);
    const normalized = await request(
      route,
      "PUT",
      { roundId: transition.roundId, path: tp.path, selected: [], colors: {} },
      b.cookie,
    );
    assert.equal(normalized.data.room.winnerId, outsider.id);
    assert.ok(
      normalized.data.room.entries.every(
        (e: any) => e.routeCost === tp.cost && e.score === 1300,
      ),
    );
    // TTL filtering and cap are server-side, not just client rendering.
    await db.execute({
      sql: "UPDATE lobby_messages SET expires_at=? WHERE room_code=?",
      args: [Date.now() - 1, room.code],
    });
    assert.equal(
      (await request(route, "GET", undefined, b.cookie)).data.room.messages
        .length,
      0,
    );
    const memberName = "A".repeat(24);
    for (let i = 0; i < 55; i++)
      await db.execute({
        sql: "INSERT INTO lobby_messages VALUES(?,?,?,?,?,?,?)",
        args: [
          `test-${i}`,
          room.code,
          b.id,
          memberName,
          `msg ${i}`,
          Date.now() + i,
          Date.now() + 100000,
        ],
      });
    assert.equal(
      (await request(route, "GET", undefined, b.cookie)).data.room.messages
        .length,
      50,
    );
    assert.equal((await request(route, "DELETE", {}, b.cookie)).status, 200);
    assert.equal(
      (await request(route, "DELETE", {}, outsider.cookie)).status,
      200,
    );
    assert.equal(
      (await request(route, "POST", {}, a.cookie)).status,
      410,
      "Empty room expires",
    );
    db.close();
  },
);
