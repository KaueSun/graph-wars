import { test } from "node:test";
import assert from "node:assert/strict";
import {
  generateGraph,
  shortestPath,
  minimumSpanningTree,
  chromaticSolution,
  validatePath,
  validateTree,
  validateColoring,
  calculateScore,
  hasCycle,
  dailySeed,
  weeklyKey,
  type Graph,
  type Difficulty,
} from "../lib/graph";

function fixture(n: number, edges: [number, number, number][]): Graph {
  return {
    nodes: Array.from({ length: n }, (_, i) => ({
      id: String.fromCharCode(65 + i),
      x: i * 50,
      y: 50,
    })),
    edges: edges.map(([a, b, weight], i) => ({
      id: `e${i}`,
      a: String.fromCharCode(65 + a),
      b: String.fromCharCode(65 + b),
      weight,
    })),
    start: "A",
    end: String.fromCharCode(64 + n),
    seed: "test",
  };
}
function brutePath(graph: Graph) {
  let minimum = Infinity;
  function visit(id: string, seen: Set<string>, cost: number) {
    if (id === graph.end) {
      minimum = Math.min(minimum, cost);
      return;
    }
    if (cost >= minimum) return;
    for (const e of graph.edges) {
      const next = e.a === id ? e.b : e.b === id ? e.a : null;
      if (next && !seen.has(next))
        visit(next, new Set([...seen, next]), cost + e.weight);
    }
  }
  visit(graph.start, new Set([graph.start]), 0);
  return minimum;
}
function primCost(graph: Graph) {
  const visited = new Set([graph.start]);
  let cost = 0;
  while (visited.size < graph.nodes.length) {
    const edge = graph.edges
      .filter((e) => visited.has(e.a) !== visited.has(e.b))
      .sort((a, b) => a.weight - b.weight)[0];
    assert.ok(edge, "Connected graph");
    visited.add(edge.a);
    visited.add(edge.b);
    cost += edge.weight;
  }
  return cost;
}
function canColor(graph: Graph, limit: number) {
  const assigned: Record<string, number> = {};
  function visit(i: number): boolean {
    if (i === graph.nodes.length) return true;
    const id = graph.nodes[i].id;
    for (let c = 0; c < limit; c++) {
      if (
        graph.edges.some(
          (e) =>
            (e.a === id && assigned[e.b] === c) ||
            (e.b === id && assigned[e.a] === c),
        )
      )
        continue;
      assigned[id] = c;
      if (visit(i + 1)) return true;
      delete assigned[id];
    }
    return false;
  }
  return visit(0);
}

test("Dijkstra agrees with enumeration; accepts tied optimal paths", () => {
  const g = fixture(4, [
    [0, 1, 1],
    [0, 2, 1],
    [1, 3, 2],
    [2, 3, 2],
    [0, 3, 8],
  ]);
  assert.equal(shortestPath(g).cost, 3);
  assert.ok(validatePath(g, ["A", "B", "D"]).valid);
  assert.ok(validatePath(g, ["A", "C", "D"]).valid);
  assert.equal(validatePath(g, ["A", "D"]).valid, false);
  assert.equal(validatePath(g, ["A", "B", "A", "C", "D"]).valid, false);
  assert.equal(validatePath(g, ["A", "B"]).valid, false);
});
test("Dijkstra rejects negative weights and handles unreachable destination", () => {
  assert.throws(() => shortestPath(fixture(2, [[0, 1, -1]])));
  assert.equal(shortestPath(fixture(3, [[0, 1, 1]])).cost, Infinity);
  assert.equal(validatePath(fixture(3, [[0, 1, 1]]), ["A", "C"]).valid, false);
});
test("Kruskal accepts alternate minimum trees and rejects cycles/disconnection/invalid edges", () => {
  const g = fixture(4, [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 0, 1],
    [0, 2, 4],
  ]);
  assert.equal(minimumSpanningTree(g).cost, 3);
  assert.ok(validateTree(g, ["e0", "e1", "e2"]).valid);
  assert.ok(validateTree(g, ["e1", "e2", "e3"]).valid);
  assert.ok(hasCycle(g, ["e0", "e1", "e2", "e3"]));
  for (const selection of [
    [],
    ["e0", "e0", "e1"],
    ["bad"],
    ["e0", "e1", "e4"],
    ["e0", "e2", "e4"],
  ])
    assert.equal(validateTree(g, selection).valid, false);
});
test("Exact coloring handles empty edges, odd/even cycles, and K4", () => {
  const empty = fixture(3, []);
  assert.equal(chromaticSolution(empty).count, 1);
  const triangle = fixture(3, [
    [0, 1, 1],
    [1, 2, 1],
    [0, 2, 1],
  ]);
  assert.equal(chromaticSolution(triangle).count, 3);
  assert.ok(validateColoring(triangle, { A: 4, B: 1, C: 3 }).valid);
  assert.equal(validateColoring(triangle, { A: 0, B: 0, C: 1 }).valid, false);
  assert.equal(validateColoring(triangle, { A: 0, B: 1 }).valid, false);
  const square = fixture(4, [
    [0, 1, 1],
    [1, 2, 1],
    [2, 3, 1],
    [3, 0, 1],
  ]);
  assert.equal(chromaticSolution(square).count, 2);
  assert.equal(
    validateColoring(square, { A: 0, B: 1, C: 2, D: 3 }).valid,
    false,
  );
  const k4 = fixture(4, [
    [0, 1, 1],
    [0, 2, 1],
    [0, 3, 1],
    [1, 2, 1],
    [1, 3, 1],
    [2, 3, 1],
  ]);
  assert.equal(chromaticSolution(k4).count, 4);
});
test("Generated challenges reproduce and vary topology", () => {
  assert.deepEqual(generateGraph("same"), generateGraph("same"));
  const topologies = new Set(
    Array.from({ length: 20 }, (_, i) =>
      generateGraph(String(i))
        .edges.map((e) => `${e.a}${e.b}`)
        .join(","),
    ),
  );
  assert.ok(topologies.size > 5);
});
for (const difficulty of [
  "beginner",
  "intermediate",
  "advanced",
] as Difficulty[])
  test(`50 seeded ${difficulty} graphs match independent reference algorithms`, () => {
    for (let i = 0; i < 50; i++) {
      const g = generateGraph(`verification-${i}`, difficulty);
      const shortest = shortestPath(g);
      assert.equal(shortest.cost, brutePath(g));
      assert.ok(validatePath(g, shortest.path).valid);
      const tree = minimumSpanningTree(g);
      assert.equal(tree.cost, primCost(g));
      assert.equal(tree.edges.length, g.nodes.length - 1);
      assert.ok(
        validateTree(
          g,
          tree.edges.map((e) => e.id),
        ).valid,
      );
      const coloring = chromaticSolution(g);
      assert.ok(coloring.count <= 5);
      assert.ok(validateColoring(g, coloring.colors).valid);
      assert.equal(canColor(g, coloring.count - 1), false);
      const maxWeight = { beginner: 9, intermediate: 16, advanced: 25 }[difficulty];
      assert.ok(g.edges.every((e) => e.weight >= 1 && e.weight <= maxWeight));
    }
  });
test("Scoring rewards efficiency and enforces lower bound", () => {
  assert.equal(calculateScore(0, 0, 0, "beginner"), 1300);
  assert.equal(calculateScore(30, 1, 2, "intermediate"), 1290);
  assert.equal(calculateScore(1000, 20, 20, "advanced"), 100);
});
test("Daily and weekly seeds use São Paulo midnight, including Sunday", () => {
  assert.equal(dailySeed(new Date("2026-11-06T02:59:00Z")), "daily-2026-11-05");
  assert.equal(dailySeed(new Date("2026-11-06T03:00:00Z")), "daily-2026-11-06");
  assert.equal(weeklyKey(new Date("2026-11-08T14:00:00Z")), "2026-11-02");
  assert.equal(weeklyKey(new Date("2026-11-09T03:00:00Z")), "2026-11-09");
});
