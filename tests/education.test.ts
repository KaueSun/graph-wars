import { test } from "node:test";
import assert from "node:assert/strict";
import type { StudyGraph } from "../lib/study/types";
import {
  adjacencyList,
  adjacencyMatrix,
  incidenceMatrix,
  degrees,
  parts,
  bridges,
  articulations,
  bipartition,
  walkType,
} from "../lib/education/math";
import { traceAlgorithm } from "../lib/education/trace";
import { question, grade } from "../lib/education/questions";
import { LESSONS, MODULES } from "../lib/education/content";
import { diagnose } from "../lib/education/model";
import { randomFromSeed } from "../lib/graph";
function fixture(
  n: number,
  edges: [string, string, number][],
  directed = false,
): StudyGraph {
  return {
    source: "A",
    target: String.fromCharCode(64 + n),
    directed,
    nodes: Array.from({ length: n }, (_, i) => ({
      id: String.fromCharCode(65 + i),
      x: i * 50,
      y: 80,
    })),
    edges: edges.map(([from, to, weight], i) => ({
      id: `e${i}`,
      from,
      to,
      weight,
    })),
  };
}
test("loops, parallels and directed representations preserve exact incidences", () => {
  const g = fixture(3, [
    ["A", "A", 1],
    ["A", "B", 2],
    ["A", "B", 3],
    ["B", "C", 1],
  ]);
  assert.equal(degrees(g, "A").total, 4);
  assert.equal(
    g.nodes.reduce((s, n) => s + degrees(g, n.id).total, 0),
    2 * g.edges.length,
  );
  assert.deepEqual(adjacencyMatrix(g), [
    [2, 2, 0],
    [2, 0, 1],
    [0, 1, 0],
  ]);
  assert.deepEqual(adjacencyList(g).A, ["A", "A", "B", "B"]);
  assert.deepEqual(incidenceMatrix(g)[0], [2, 1, 1, 0]);
  const d = { ...g, directed: true };
  assert.deepEqual(degrees(d, "A"), { incoming: 1, outgoing: 3, total: 4 });
  assert.deepEqual(adjacencyMatrix(d)[0], [1, 2, 0]);
  assert.deepEqual(incidenceMatrix(d)[0], [0, -1, -1, 0]);
  assert.deepEqual(bridges(g), ["e3"]);
  assert.deepEqual(articulations(g), ["B"]);
  assert.equal(bipartition(g), null);
  assert.equal(
    walkType(fixture(2, [["A", "B", 1]]), ["A", "B", "A"]),
    "passeio",
  );
});
test("search traces record deterministic discovery, processing, return and immutable states", () => {
  const g = fixture(5, [
      ["A", "C", 1],
      ["A", "B", 1],
      ["B", "D", 1],
    ]),
    bfs = traceAlgorithm(g, "bfs"),
    dfs = traceAlgorithm(g, "dfs");
  assert.deepEqual(bfs.at(-1)!.order, ["A", "B", "C", "D", "E"]);
  assert.deepEqual(dfs.at(-1)!.order, ["A", "B", "D", "C", "E"]);
  assert.ok(dfs.some((s) => s.message.includes("retornamos")));
  assert.ok(bfs.some((s) => s.frontier.join(",") === "B,C"));
  assert.deepEqual(traceAlgorithm(g, "bfs", "A", false).at(-1)!.order, [
    "A",
    "B",
    "C",
    "D",
  ]);
  const original = bfs[1].discovered.slice();
  bfs.at(-1)!.discovered.push("X");
  assert.deepEqual(bfs[1].discovered, original);
  const directed = { ...g, directed: true };
  assert.deepEqual(traceAlgorithm(directed, "bfs", "D", false).at(-1)!.order, [
    "D",
  ]);
});
test("Dijkstra has stable ties, zero weights, directional reachability and rejects invalid weights", () => {
  const g = fixture(
      5,
      [
        ["A", "B", 0],
        ["A", "C", 0],
        ["B", "D", 2],
        ["C", "D", 2],
      ],
      true,
    ),
    trace = traceAlgorithm(g, "dijkstra"),
    final = trace.at(-1)!;
  assert.deepEqual(final.distances, { A: 0, B: 0, C: 0, D: 2, E: Infinity });
  assert.deepEqual(final.order, ["A", "B", "C", "D"]);
  assert.equal(final.result!.length, 0);
  assert.throws(
    () =>
      traceAlgorithm(
        { ...g, edges: [{ ...g.edges[0], weight: -1 }] },
        "dijkstra",
      ),
    /não negativos/,
  );
  assert.throws(
    () =>
      traceAlgorithm(
        { ...g, edges: [{ ...g.edges[0], weight: NaN }] },
        "dijkstra",
      ),
    /finitos/,
  );
});
test("Prim and Kruskal produce minimum forests, stable tied costs and handle negative edges", () => {
  const g = fixture(5, [
      ["A", "B", -2],
      ["A", "C", 1],
      ["B", "C", 1],
      ["D", "E", 3],
      ["A", "A", -9],
    ]),
    a = traceAlgorithm(g, "prim").at(-1)!,
    b = traceAlgorithm(g, "kruskal").at(-1)!;
  assert.equal(a.cost, 2);
  assert.equal(b.cost, 2);
  assert.equal(a.selected.length, 3);
  assert.equal(
    parts({ ...g, edges: g.edges.filter((e) => a.selected.includes(e.id)) })
      .length,
    2,
  );
  assert.ok(a.message.includes("Floresta"));
  assert.equal(
    traceAlgorithm(g, "kruskal").at(-1)!.selected.join(","),
    b.selected.join(","),
  );
  assert.throws(
    () => traceAlgorithm({ ...g, directed: true }, "prim"),
    /não direcionado/,
  );
});
test("all lesson templates are reproducible, have three hints and accept their deterministic solutions", () => {
  assert.equal(MODULES.length, 6);
  assert.equal(LESSONS.length, 32);
  for (const l of LESSONS) {
    assert.equal(l.hints.length, 3);
    for (const difficulty of ["beginner", "intermediate", "advanced"] as const)
      for (let i = 0; i < 12; i++) {
        const q = question(l.id, `test${i}`, difficulty);
        assert.deepEqual(q, question(l.id, `test${i}`, difficulty));
        const expected = grade(q, undefined).expected;
        assert.equal(
          grade(q, expected).correct,
          true,
          `${l.id}/${difficulty}/${i}: ${JSON.stringify(expected)}`,
        );
      }
  }
  const q = question("list", "eq"),
    answer = grade(q, null).expected as Record<string, string>,
    reverse = Object.fromEntries(
      Object.entries(answer).map(([k, v]) => [
        k,
        v.split(", ").reverse().join(" "),
      ]),
    );
  assert.equal(grade(q, reverse).correct, true);
  const partition = question("components", "groups", "intermediate"),
    colors = grade(partition, null).expected as Record<string, number>;
  assert.equal(
    grade(
      partition,
      Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, v + 10])),
    ).correct,
    true,
  );
});
test("diagnostics use real denominators and distinguish low scores from insufficient evidence", () => {
  assert.deepEqual(diagnose([]), []);
  const rows = Array.from({ length: 20 }, (_, i) => ({
      topic: "adjacency",
      correct: i < 7,
      student: `s${i % 4}`,
      submittedAt: i,
    })),
    stats = diagnose(rows)[0];
  assert.equal(stats.correct, 7);
  assert.equal(stats.attempts, 20);
  assert.equal(stats.accuracy, 0.35);
  assert.equal(stats.participants, 4);
  assert.equal(stats.tentative, false);
  assert.match(stats.recommendation, /revisão/);
  assert.equal(diagnose(rows.slice(0, 2))[0].tentative, true);
});

test("parametric searches vary origins and directions and include unreachable destinations", () => {
  const questions = Array.from({ length: 80 }, (_, i) =>
    question("dijkstra", `reach-${i}`, "advanced"),
  );
  assert.ok(new Set(questions.map((q) => q.graph.source)).size >= 4);
  assert.ok(questions.some((q) => grade(q, null).expected === "∞"));
  assert.ok(
    questions.some(
      (q) => q.graph.directed && q.graph.edges.some((e) => e.from > e.to),
    ),
  );
  const searches = Array.from({ length: 60 }, (_, i) =>
    question("bfs", `reach-${i}`, "advanced"),
  );
  assert.ok(
    searches.some(
      (q) =>
        (grade(q, null).expected as string[]).length < q.graph.nodes.length,
    ),
  );
});

test("new step engines agree with independent Floyd–Warshall and exhaustive spanning forest enumeration", () => {
  for (let seed = 0; seed < 45; seed++) {
    const random = randomFromSeed(`trace-reference:${seed}`),
      n = 4;
    const edges: [string, string, number][] = [];
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (random() < 0.7)
          edges.push([
            String.fromCharCode(65 + i),
            String.fromCharCode(65 + j),
            Math.floor(random() * 8),
          ]);
    const g = fixture(n, edges, seed % 2 === 0);
    const distances = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)),
    );
    for (const e of g.edges) {
      const a = e.from.charCodeAt(0) - 65,
        b = e.to.charCodeAt(0) - 65;
      distances[a][b] = e.weight;
      if (!g.directed) distances[b][a] = e.weight;
    }
    for (let k = 0; k < n; k++)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++)
          distances[i][j] = Math.min(
            distances[i][j],
            distances[i][k] + distances[k][j],
          );
    const final = traceAlgorithm(g, "dijkstra").at(-1)!;
    for (let i = 0; i < n; i++)
      assert.equal(
        final.distances[String.fromCharCode(65 + i)],
        distances[0][i],
      );
    g.directed = false;
    // Enumerate every edge subset. A spanning forest preserves original reachability and has no cycle.
    const reach = (selected: typeof g.edges) => {
      const sets = g.nodes.map((node) => new Set([node.id]));
      for (const e of selected) {
        const a = sets.find((s) => s.has(e.from))!,
          b = sets.find((s) => s.has(e.to))!;
        if (a === b) return null;
        for (const v of b) a.add(v);
        sets.splice(sets.indexOf(b), 1);
      }
      return sets
        .map((s) => [...s].sort().join(""))
        .sort()
        .join("|");
    };
    const union = g.nodes.map((node) => new Set([node.id]));
    for (const e of g.edges) {
      const a = union.find((s) => s.has(e.from))!,
        b = union.find((s) => s.has(e.to))!;
      if (a !== b) {
        for (const v of b) a.add(v);
        union.splice(union.indexOf(b), 1);
      }
    }
    const signature = union
      .map((s) => [...s].sort().join(""))
      .sort()
      .join("|");
    let optimum = Infinity;
    for (let mask = 0; mask < 1 << g.edges.length; mask++) {
      const selected = g.edges.filter((_, i) => mask & (1 << i));
      if (reach(selected) === signature)
        optimum = Math.min(
          optimum,
          selected.reduce((a, e) => a + e.weight, 0),
        );
    }
    for (const algorithm of ["prim", "kruskal"] as const)
      assert.equal(
        traceAlgorithm(g, algorithm).at(-1)!.cost,
        optimum,
        `${algorithm}/${seed}`,
      );
  }
});

test("visual correction accepts alternative optimal trees and rejects cycles, incomplete groups and transposed directed matrices", () => {
  const g = fixture(3, [
    ["A", "B", 1],
    ["B", "C", 1],
    ["A", "C", 1],
  ]);
  const q = { ...question("mst", "ties"), graph: g };
  assert.equal(grade(q, ["e0", "e2"]).correct, true);
  assert.equal(grade(q, ["e1", "e2"]).correct, true);
  assert.equal(grade(q, ["e0", "e1", "e2"]).correct, false);
  assert.equal(grade(q, ["e0", "e0"]).correct, false);
  const partition = { ...question("components", "partition"), graph: g };
  assert.equal(grade(partition, { A: 1, B: 1 }).correct, false);
  const matrix = {
    ...question("adjacency", "directed"),
    graph: fixture(2, [["A", "B", 1]], true),
  };
  assert.equal(
    grade(matrix, { "A:A": 0, "A:B": 0, "B:A": 1, "B:B": 0 }).correct,
    false,
  );
});
