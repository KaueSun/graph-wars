import { test } from "node:test";
import assert from "node:assert/strict";
import {
  eulerianPath,
  explorationOrder,
  generateChallenge,
  hamiltonianPath,
  mazePath,
  validateTraversal,
} from "../lib/challenges";
import { type Difficulty, type Graph, neighbors } from "../lib/graph";

for (const difficulty of [
  "beginner",
  "intermediate",
  "advanced",
] as Difficulty[]) {
  test(`100 seeded Euler, Hamilton and maze challenges are solvable: ${difficulty}`, () => {
    let circuits = 0,
      openPaths = 0;
    const topologies = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const seed = `new-modes-${i}`;
      const euler = generateChallenge(seed, difficulty, "euler");
      assert.deepEqual(euler, generateChallenge(seed, difficulty, "euler"));
      const witness = eulerianPath(euler);
      assert.equal(witness.length, euler.edges.length + 1);
      assert.ok(validateTraversal(euler, witness, "euler").valid);
      const odd = euler.nodes.filter(
        (n) => neighbors(euler, n.id).length % 2 === 1,
      );
      if (euler.start === euler.end) {
        circuits++;
        assert.equal(odd.length, 0);
      } else {
        openPaths++;
        assert.equal(odd.length, 2);
        assert.ok(odd.some((n) => n.id === euler.start));
        assert.ok(odd.some((n) => n.id === euler.end));
      }
      topologies.add(
        euler.edges
          .map((e) => [e.a, e.b].sort().join(""))
          .sort()
          .join(","),
      );
      const hamilton = generateChallenge(seed, difficulty, "hamilton");
      const hp = hamiltonianPath(hamilton);
      assert.equal(new Set(hp).size, hamilton.nodes.length);
      assert.ok(validateTraversal(hamilton, hp, "hamilton").valid);
      const maze = generateChallenge(seed, difficulty, "maze");
      const mp = mazePath(maze);
      assert.ok(mp.includes(maze.checkpoint!));
      assert.ok(mp.every((id) => !maze.blocked?.includes(id)));
      assert.ok(validateTraversal(maze, mp, "maze").valid);
      for (const algorithm of ["bfs", "dfs"] as const) {
        const order = explorationOrder(maze, algorithm);
        assert.equal(new Set(order).size, order.length);
        assert.equal(order[0], "A");
        assert.ok(order.every((id) => !maze.blocked?.includes(id)));
      }
    }
    assert.ok(circuits > 20 && openPaths > 20);
    assert.ok(topologies.size > 20);
  });
}
const triangle: Graph = {
  nodes: ["A", "B", "C"].map((id, i) => ({ id, x: i * 20, y: 20 })),
  edges: [
    { id: "ab", a: "A", b: "B", weight: 1 },
    { id: "bc", a: "B", b: "C", weight: 1 },
    { id: "ca", a: "C", b: "A", weight: 1 },
  ],
  start: "A",
  end: "A",
  seed: "fixture",
};
test("Euler validation distinguishes repeated vertices from repeated edges", () => {
  assert.ok(validateTraversal(triangle, ["A", "B", "C", "A"], "euler").valid);
  assert.equal(
    validateTraversal(triangle, ["A", "B", "A", "C"], "euler").valid,
    false,
  );
  assert.equal(validateTraversal(triangle, ["A", "B"], "euler").valid, false);
  assert.equal(
    validateTraversal(triangle, ["A", "Z", "C", "A"], "euler").valid,
    false,
  );
});
test("Hamilton validation rejects repetition, missing vertices, nonexistent links and wrong endpoints", () => {
  const graph = { ...triangle, end: "C" };
  assert.ok(validateTraversal(graph, ["A", "B", "C"], "hamilton").valid);
  for (const path of [
    ["A", "B", "A", "C"],
    ["A", "C"],
    ["B", "A", "C"],
    ["A", "C", "B"],
  ])
    assert.equal(validateTraversal(graph, path, "hamilton").valid, false);
});
test("Maze validates key order, blocked rooms and minimum steps", () => {
  const g = generateChallenge("maze-check", "advanced", "maze");
  const path = mazePath(g);
  assert.ok(validateTraversal(g, path, "maze").valid);
  assert.equal(
    validateTraversal(g, ["A", "C", "D", "E", "G"], "maze").valid,
    false,
  );
  assert.equal(
    validateTraversal(g, ["A", "B", "A", "B", ...path.slice(2)], "maze").valid,
    false,
  );
  assert.equal(validateTraversal(g, ["A", "B", "E", "G"], "maze").valid, false);
});

test("Maze BFS includes the key in its state and permits necessary revisits", () => {
  const graph: Graph = {
    nodes: ["A", "B", "G"].map((id, i) => ({ id, x: i * 100, y: 100 })),
    edges: [
      { id: "ab", a: "A", b: "B", weight: 1 },
      { id: "ag", a: "A", b: "G", weight: 1 },
    ],
    start: "A",
    end: "G",
    checkpoint: "B",
    blocked: [],
    seed: "key-return",
  };
  assert.deepEqual(mazePath(graph), ["A", "B", "A", "G"]);
  assert.ok(validateTraversal(graph, ["A", "B", "A", "G"], "maze").valid);
  assert.equal(
    validateTraversal(graph, ["A", "G", "A", "B", "A", "G"], "maze").valid,
    false,
  );
});
