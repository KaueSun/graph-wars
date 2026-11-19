import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { LEADERBOARD_SQL } from "../lib/leaderboard";
import { isSameOriginMutation, validateDisplayName } from "../lib/profile";

test("Display names accept Unicode, trim and normalize spacing without enforcing uniqueness", () => {
  assert.equal(validateDisplayName("  João   da Silva  "), "João da Silva");
  assert.equal(validateDisplayName("Joa\u0303o"), "João");
  assert.equal(validateDisplayName("Estrategista"), "Estrategista");
  assert.equal(validateDisplayName("Estrategista"), "Estrategista");
  for (const value of [
    "",
    "   ",
    null,
    42,
    "a".repeat(25),
    "Nome\u0000",
    "João\u200b",
    "Nome\nSobrenome",
  ])
    assert.throws(() => validateDisplayName(value));
});
test("Profile mutations require the same origin and JSON", () => {
  const request = (origin: string, type = "application/json") =>
    new Request("https://graph.test/api/profile", {
      method: "PUT",
      headers: { origin, "content-type": type },
      body: "{}",
    });
  assert.ok(isSameOriginMutation(request("https://graph.test")));
  assert.ok(
    isSameOriginMutation(
      request("https://graph.test", "application/json; charset=utf-8"),
    ),
  );
  assert.equal(isSameOriginMutation(request("https://other.test")), false);
  assert.equal(isSameOriginMutation(request("null")), false);
  assert.equal(
    isSameOriginMutation(request("https://graph.test", "text/plain")),
    false,
  );
  assert.equal(
    isSameOriginMutation(new Request("https://graph.test/api/profile")),
    false,
  );
  assert.ok(
    isSameOriginMutation(
      new Request("http://localhost:3000/api/rooms", {
        headers: {
          host: "127.0.0.1:3000",
          origin: "http://127.0.0.1:3000",
          "content-type": "application/json",
        },
      }),
    ),
  );
  assert.equal(
    isSameOriginMutation(
      new Request("http://localhost:3000/api/rooms", {
        headers: {
          host: "127.0.0.1:3000",
          origin: "https://attacker.test",
          "content-type": "application/json",
        },
      }),
    ),
    false,
  );
});
test("Two different accounts can persist the same name and edit independently", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(
      readFileSync(
        new URL("../drizzle/0000_tearful_barracuda.sql", import.meta.url),
        "utf8",
      ),
    );
    const insert = db.prepare(
      "INSERT INTO profiles (user_id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)",
    );
    insert.run("oauth-user-1", "Mesmo Nome", 1, 1);
    insert.run("oauth-user-2", "Mesmo Nome", 1, 1);
    assert.equal(
      (
        db
          .prepare(
            "SELECT COUNT(*) AS count FROM profiles WHERE display_name = ?",
          )
          .get("Mesmo Nome") as { count: number }
      ).count,
      2,
    );
    db.prepare("UPDATE profiles SET display_name = ? WHERE user_id = ?").run(
      "Novo Nome",
      "oauth-user-1",
    );
    assert.equal(
      db
        .prepare("SELECT display_name FROM profiles WHERE user_id = ?")
        .get("oauth-user-2")?.display_name,
      "Mesmo Nome",
    );
    assert.throws(() => insert.run("oauth-user-1", "Outro nome", 1, 1));
  } finally {
    db.close();
  }
});
test("Leaderboard keeps identical names separate across accounts and guests", () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of [
      "0000_tearful_barracuda.sql",
      "0001_free_eternity.sql",
      "0002_nappy_the_call.sql",
      "0005_student_career.sql",
    ])
      db.exec(
        readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8"),
      );
    for (const id of ["u1", "u2"])
      db.prepare("INSERT INTO profiles(user_id,display_name,created_at,updated_at) VALUES (?,?,?,?)").run(
        id,
        "Duplicado",
        1,
        1,
      );
    for (const id of ["g1", "g2"])
      db.prepare("INSERT INTO guests VALUES (?,?,?,?)").run(
        id,
        `hash-${id}`,
        "Duplicado",
        99999,
      );
    const insert = db.prepare(
      "INSERT INTO rooms (code,host_id,host_name,mode,difficulty,seed,status,created_at,expires_at,winner_id,winner_score,finished_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
    );
    const ids = ["user:u1", "user:u2", "guest:g1", "guest:g2"];
    ids.forEach((id, i) =>
      insert.run(
        `room-${i}`,
        id,
        "Nome antigo",
        "path",
        "beginner",
        "seed",
        "finished",
        1,
        99999,
        id,
        (i + 1) * 100,
        i + 1,
      ),
    );
    insert.run(
      "extra",
      "guest:g1",
      "Nome antigo",
      "path",
      "beginner",
      "seed",
      "finished",
      1,
      99999,
      "guest:g1",
      50,
      5,
    );
    const ranking = db.prepare(LEADERBOARD_SQL).all(0) as {
      displayName: string;
      score: number;
      wins: number;
    }[];
    assert.equal(ranking.length, 4);
    assert.ok(ranking.every((p) => p.displayName === "Duplicado"));
    assert.deepEqual(
      ranking.map((p) => p.score),
      [400, 350, 200, 100],
    );
    assert.equal(ranking[1].wins, 2);
    db.prepare("UPDATE profiles SET display_name=? WHERE user_id=?").run(
      "Novo Nome",
      "u1",
    );
    assert.equal(
      (db.prepare(LEADERBOARD_SQL).all(0) as { displayName: string }[]).filter(
        (p) => p.displayName === "Novo Nome",
      ).length,
      1,
    );
    assert.deepEqual(Object.keys(ranking[0]).sort(), [
      "displayName",
      "publicId",
      "score",
      "wins",
    ]);
  } finally {
    db.close();
  }
});
