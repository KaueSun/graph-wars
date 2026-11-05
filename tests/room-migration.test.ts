import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
test("Persistent-room migration preserves valid old invitations, members and leaderboard history", () => {
  const db = new DatabaseSync(":memory:");
  try {
    for (const file of [
      "0000_tearful_barracuda.sql",
      "0001_free_eternity.sql",
      "0002_nappy_the_call.sql",
    ])
      db.exec(
        readFileSync(new URL(`../drizzle/${file}`, import.meta.url), "utf8"),
      );
    const insert = db.prepare(
      "INSERT INTO rooms(code,host_id,host_name,guest_id,guest_name,mode,difficulty,seed,status,created_at,expires_at,winner_id,winner_score,finished_at) VALUES(?,?,?,?,?,'path','beginner','old-seed',?,?,?,?,?,?)",
    );
    insert.run(
      "ABCD2345",
      "host",
      "Mesmo nome",
      "guest",
      "Mesmo nome",
      "finished",
      Date.now() - 10000,
      Date.now() + 600000,
      "host",
      1200,
      Date.now() - 1000,
    );
    insert.run(
      "ABCD2346",
      "other",
      "Outro",
      null,
      null,
      "playing",
      Date.now() - 10000,
      Date.now() - 5000,
      null,
      null,
      null,
    );
    db.exec(
      readFileSync(
        new URL("../drizzle/0003_persistent_lobbies.sql", import.meta.url),
        "utf8",
      ),
    );
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM lobbies").get()?.n, 1);
    assert.equal(
      db.prepare("SELECT code FROM lobbies").get()?.code,
      "ABCD2345",
    );
    assert.equal(
      db.prepare("SELECT COUNT(*) AS n FROM lobby_members").get()?.n,
      2,
    );
    assert.equal(
      db.prepare("SELECT winner_score FROM rooms WHERE code=?").get("ABCD2345")
        ?.winner_score,
      1200,
    );
    assert.equal(
      db.prepare("SELECT current_round FROM lobbies").get()?.current_round,
      null,
    );
  } finally {
    db.close();
  }
});
