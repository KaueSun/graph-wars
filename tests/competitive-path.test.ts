import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateDuel } from "../lib/duel";
import { generateChallenge } from "../lib/challenges";
import { decideWinner, type RoundEntry } from "../lib/room-rules";
import {
  neighbors,
  pathCost,
  shortestPath,
  validatePath,
  type Graph,
  type Difficulty,
} from "../lib/graph";
export function longerRoute(graph: Graph): string[] | null {
  const optimum = shortestPath(graph).cost,
    path = [graph.start];
  let answer: string[] | null = null;
  function visit(): boolean {
    const node = path.at(-1)!;
    if (node === graph.end) {
      if (pathCost(graph, path) > optimum) {
        answer = [...path];
        return true;
      }
      return false;
    }
    for (const next of neighbors(graph, node)) {
      if (path.includes(next.id)) continue;
      path.push(next.id);
      if (visit()) return true;
      path.pop();
    }
    return false;
  }
  visit();
  return answer;
}
test("Multiplayer accepts nonminimal routes, rewards efficiency and preserves strict solo validation", () => {
  let checked = 0;
  for (const difficulty of [
    "beginner",
    "intermediate",
    "advanced",
  ] as Difficulty[]) {
    for (let i = 0; i < 30; i++) {
      const seed = `competitive-${i}`,
        graph = generateChallenge(seed, difficulty, "path"),
        route = longerRoute(graph);
      if (!route) continue;
      checked++;
      const optimum = shortestPath(graph),
        full = evaluateDuel(
          "path",
          difficulty,
          seed,
          { path: optimum.path, selected: [], colors: {} },
          0,
          90000,
          3,
        ),
        long = evaluateDuel(
          "path",
          difficulty,
          seed,
          { path: route, selected: [], colors: {} },
          0,
          1000,
          0,
        );
      assert.equal(long.valid, true);
      assert.equal(long.routeCost, pathCost(graph, route));
      assert.equal(validatePath(graph, route).valid, false);
      assert.ok(
        long.score < full.score,
        "Even a fast nonminimal route scores less than the optimal route",
      );
      assert.ok(long.score > 0);
      assert.equal(
        long.score,
        Math.round((full.score * optimum.cost) / long.routeCost!),
      );
      for (const invalid of [
        [graph.start],
        [graph.end, ...route],
        [...route, graph.end],
        [graph.start, "X", graph.end],
        [graph.start, ...route],
      ])
        assert.equal(
          evaluateDuel(
            "path",
            difficulty,
            seed,
            { path: invalid, selected: [], colors: {} },
            0,
            1000,
            0,
          ).valid,
          false,
        );
    }
  }
  assert.ok(checked >= 20);
});
test("Multiplayer path winner prioritizes exact cost before time, including rounded point ties", () => {
  const a: RoundEntry = {
    playerId: "a",
    displayName: "A",
    score: 8,
    elapsedMs: 90000,
    finishedAt: 90000,
    mistakes: 3,
    status: "solved",
    routeCost: 324,
  };
  const b: RoundEntry = {
    ...a,
    playerId: "b",
    elapsedMs: 1000,
    finishedAt: 1000,
    routeCost: 325,
  };
  assert.equal(decideWinner([a, b], "path")?.playerId, "a");
  assert.equal(
    decideWinner([a, { ...b, routeCost: 324 }], "path")?.playerId,
    "b",
  );
  assert.equal(
    decideWinner([a, { ...b, routeCost: 324, elapsedMs: 90000 }], "path"),
    null,
  );
  assert.equal(decideWinner([a, { ...b, status: "pending" }], "path"), null);
});
