import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSolution, evaluateDuel } from "../lib/duel";
import { generateChallenge } from "../lib/challenges";
import { shortestPath } from "../lib/graph";
test("Duel solutions are bounded, typed and reject malformed payloads", () => {
  assert.deepEqual(parseSolution({ path: ["A"], selected: [], colors: {} }), {
    path: ["A"],
    selected: [],
    colors: {},
  });
  for (const body of [
    null,
    {},
    { path: Array(65).fill("A"), selected: [], colors: {} },
    { path: ["A"], selected: [], colors: { A: 7 } },
    { path: ["A"], selected: [], colors: [] },
    { path: ["A"], selected: [{}], colors: {} },
  ])
    assert.throws(() => parseSolution(body));
});
test("Multiplayer path score depends on route efficiency rather than time or failed attempts", () => {
  const seed = "authority";
  const graph = generateChallenge(seed, "beginner", "path");
  const path = shortestPath(graph).path;
  assert.equal(
    evaluateDuel(
      "path",
      "beginner",
      seed,
      { path, selected: [], colors: {} },
      1000,
      11000,
      0,
    ).score,
    1300,
  );
  assert.equal(
    evaluateDuel(
      "path",
      "beginner",
      seed,
      { path, selected: [], colors: {} },
      1000,
      11000,
      1,
    ).score,
    1300,
  );
  assert.equal(
    evaluateDuel(
      "path",
      "beginner",
      seed,
      { path: ["A"], selected: [], colors: {} },
      1000,
      11000,
      0,
    ).valid,
    false,
  );
});
