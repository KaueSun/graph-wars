import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chatText,
  decideWinner,
  parseSettings,
  type RoundEntry,
} from "../lib/room-rules";
const entry = (
  playerId: string,
  score: number,
  elapsedMs: number,
  status: RoundEntry["status"] = "solved",
): RoundEntry => ({
  playerId,
  displayName: "Mesmo nome",
  status,
  score,
  elapsedMs,
  finishedAt: elapsedMs,
  mistakes: 0,
});
test("Winner waits for everyone; score, time, exact ties and no solutions are deterministic", () => {
  assert.equal(
    decideWinner([entry("a", 1300, 300), entry("b", 0, 0, "pending")]),
    null,
  );
  assert.equal(
    decideWinner([entry("a", 1200, 300), entry("b", 1250, 500)])?.playerId,
    "b",
  );
  assert.equal(
    decideWinner([entry("a", 1250, 300), entry("b", 1250, 500)])?.playerId,
    "a",
  );
  assert.equal(
    decideWinner([entry("a", 1250, 300), entry("b", 1250, 300)]),
    null,
  );
  assert.equal(
    decideWinner([entry("a", 0, 0, "timeout"), entry("b", 0, 0, "gave_up")]),
    null,
  );
  assert.equal(
    decideWinner([entry("a", 1300, 300, "banned"), entry("b", 1200, 500)])
      ?.playerId,
    "b",
  );
});
test("Room settings enforce numeric capacity, deadline and allowed modes", () => {
  assert.deepEqual(
    parseSettings({
      mode: "color",
      difficulty: "advanced",
      maxPlayers: 8,
      roundSeconds: 900,
    }),
    { mode: "color", difficulty: "advanced", maxPlayers: 8, roundSeconds: 900 },
  );
  for (const patch of [
    { maxPlayers: 1 },
    { maxPlayers: 9 },
    { maxPlayers: "4" },
    { maxPlayers: 3.5 },
    { roundSeconds: 0 },
    { roundSeconds: 901 },
    { roundSeconds: Infinity },
    { mode: "fake" },
    { difficulty: "god" },
  ])
    assert.throws(() =>
      parseSettings({ mode: "path", difficulty: "beginner", ...patch }),
    );
});
test("Temporary chat bounds Unicode text and rejects control characters", () => {
  assert.equal(chatText("  Olá   sala!  "), "Olá sala!");
  assert.equal(chatText("🎮".repeat(280)).length, 560);
  for (const value of [
    "",
    null,
    {},
    "a".repeat(281),
    "a\n",
    "x\u0000",
    "x\u200b",
  ])
    assert.throws(() => chatText(value));
  assert.equal(
    chatText("<script>alert(1)</script>"),
    "<script>alert(1)</script>",
  );
});
