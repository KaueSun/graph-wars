import { test } from "node:test";
import assert from "node:assert/strict";
import { minimumSpanningTree } from "../lib/graph";
import { STUDY_CARDS } from "../lib/study/catalog";
import { studyMission } from "../lib/study/generator";
import {
  adjacent,
  augment,
  augmentingPath,
  components,
  cutCapacity,
  degree,
  dijkstraCandidates,
  distancesFrom,
  flowValue,
  greedyColors,
  hamiltonCycle,
  initialDijkstra,
  lineGraph,
  maximumFlow,
  minimumColors,
  numericAnswer,
  reachable,
  relaxation,
  residualArcs,
  residualReachable,
  searchStep,
  stronglyConnected,
  topologicalChoices,
  topologicalOrder,
  undirected,
  validCycle,
  validFlow,
} from "../lib/study/algorithms";
import { validateStudy } from "../lib/study/validation";
import type { SearchFrame, StudyGraph, StudyMission } from "../lib/study/types";

const levels = ["beginner", "intermediate", "advanced"] as const;
function graph(
  n: number,
  arcs: [number, number, number][],
  directed = true,
): StudyGraph {
  return {
    nodes: Array.from({ length: n }, (_, i) => ({ id: String(i), x: i, y: 0 })),
    edges: arcs.map(([from, to, weight], i) => ({
      id: `e${i}`,
      from: String(from),
      to: String(to),
      weight,
    })),
    directed,
    source: "0",
    target: String(n - 1),
  };
}
function floyd(g: StudyGraph) {
  const ids = g.nodes.map((n) => n.id),
    d = ids.map((u, i) =>
      ids.map((v, j) =>
        i === j
          ? 0
          : Math.min(
              Infinity,
              ...adjacent(g, u)
                .filter((e) => e.id === v)
                .map((e) => e.edge.weight),
            ),
      ),
    );
  for (let k = 0; k < ids.length; k++)
    for (let i = 0; i < ids.length; i++)
      for (let j = 0; j < ids.length; j++)
        d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  return { ids, d };
}
function cuts(g: StudyGraph) {
  return Array.from({ length: 2 ** g.nodes.length }, (_, mask) =>
    g.nodes.filter((_, i) => mask & (1 << i)).map((n) => n.id),
  ).filter((s) => s.includes(g.source) && !s.includes(g.target));
}
function colorCount(n: number, edges: [number, number][]) {
  const colors = Array(n).fill(-1),
    order = Array.from({ length: n }, (_, i) => i).sort(
      (a, b) =>
        edges.filter((e) => e.includes(b)).length -
        edges.filter((e) => e.includes(a)).length,
    );
  function visit(i: number, k: number): boolean {
    if (i === n) return true;
    const u = order[i];
    for (let c = 0; c < k; c++) {
      if (
        edges.some(
          ([a, b]) =>
            (a === u && colors[b] === c) || (b === u && colors[a] === c),
        )
      )
        continue;
      colors[u] = c;
      if (visit(i + 1, k)) return true;
      colors[u] = -1;
    }
    return false;
  }
  for (let k = 1; k <= n; k++) {
    colors.fill(-1);
    if (visit(0, k)) return k;
  }
  return 0;
}

test("all 21 study missions are reproducible, well formed and vary across seeds", () => {
  assert.equal(STUDY_CARDS.length, 21);
  for (const card of STUDY_CARDS)
    for (const level of levels) {
      const variants = new Set<string>();
      for (let i = 0; i < 12; i++) {
        const m = studyMission(card.id, `seed${i}`, level),
          g = m.graph;
        assert.deepEqual(m, studyMission(card.id, `seed${i}`, level));
        const ids = g.nodes.map((n) => n.id);
        assert.equal(new Set(ids).size, ids.length);
        assert.ok(ids.includes(g.source));
        assert.ok(ids.includes(g.target));
        assert.ok(
          g.edges.every(
            (e) =>
              e.from !== e.to &&
              ids.includes(e.from) &&
              ids.includes(e.to) &&
              Number.isInteger(e.weight) &&
              e.weight >= 0,
          ),
        );
        assert.equal(new Set(g.edges.map((e) => e.id)).size, g.edges.length);
        assert.equal(
          new Set(
            g.edges.map((e) =>
              g.directed
                ? `${e.from}:${e.to}`
                : [e.from, e.to].sort().join(":"),
            ),
          ).size,
          g.edges.length,
        );
        variants.add(JSON.stringify(g));
      }
      assert.ok(variants.size > 1, `${card.id}/${level} must vary`);
    }
});
test("manual Dijkstra steps match independent Floyd–Warshall, including zero weights and unreachable vertices", () => {
  for (const level of levels)
    for (let i = 0; i < 30; i++) {
      const g = studyMission("dijkstra", String(i), level).graph,
        { ids, d } = floyd(g),
        expected = Object.fromEntries(
          ids.map((id, j) => [id, d[ids.indexOf(g.source)][j]]),
        );
      assert.deepEqual(distancesFrom(g), expected);
      let state = initialDijkstra(g),
        steps = 0;
      while (dijkstraCandidates(g, state).length) {
        const current = dijkstraCandidates(g, state).at(-1)!;
        state = { ...state, current, settled: [...state.settled, current] };
        state = { ...state, distances: relaxation(g, state), current: null };
        assert.ok(++steps <= g.nodes.length);
      }
      assert.deepEqual(state.distances, expected);
      if (level === "advanced")
        assert.ok(Object.values(expected).includes(Infinity));
    }
  const g = graph(4, [
    [0, 1, 0],
    [0, 2, 0],
    [1, 2, 1],
  ]);
  let s = initialDijkstra(g);
  s = { ...s, current: "0", settled: ["0"] };
  s = { ...s, distances: relaxation(g, s), current: null };
  assert.deepEqual(dijkstraCandidates(g, s), ["1", "2"]);
  assert.throws(() => distancesFrom(graph(2, [[0, 1, -1]])), /não negativos/);
  assert.equal(numericAnswer("∞"), Infinity);
  assert.equal(numericAnswer(""), Infinity);
  assert.ok(Number.isNaN(numericAnswer("-2")));
});
test("topological missions accept every eligible source and distinguish cycles from downstream blocked vertices", () => {
  for (const level of levels)
    for (let i = 0; i < 20; i++) {
      const g = studyMission("topological", String(i), level).graph,
        order: string[] = [];
      while (order.length < g.nodes.length) {
        const choices = topologicalChoices(g, order);
        assert.ok(choices.length);
        order.push(choices.at(-1)!);
      }
      assert.ok(
        g.edges.every((e) => order.indexOf(e.from) < order.indexOf(e.to)),
      );
      const cyclic = studyMission("topological-cycle", String(i), level).graph;
      assert.equal(topologicalOrder(cyclic), null);
    }
  const g = graph(5, [
    [0, 1, 1],
    [1, 2, 1],
    [2, 1, 1],
    [2, 3, 1],
    [3, 4, 1],
  ]);
  assert.deepEqual(topologicalChoices(g, ["0"]), []);
  assert.equal(validCycle(g, ["1", "2", "1"]), true);
  assert.equal(validCycle(g, ["3", "4", "3"]), false);
});
test("exact vertex and edge coloring optima match an independent backtracking solver", () => {
  for (const id of ["vertex-color", "edge-color"])
    for (let i = 0; i < 10; i++) {
      const m = studyMission(id, `${i}`),
        g = m.graph,
        reference = id === "edge-color" ? lineGraph(g) : undirected(g),
        ids = reference.nodes.map((n) => n.id);
      const expected = colorCount(
        ids.length,
        reference.edges.map((e) => [ids.indexOf(e.a), ids.indexOf(e.b)]),
      );
      const result = minimumColors(g, id === "edge-color");
      assert.equal(result.count, expected);
      assert.equal(validateStudy(m, { colors: result.colors }).valid, true);
      assert.equal(
        validateStudy(m, {
          colors: Object.fromEntries(ids.map((id) => [id, 0])),
        }).valid,
        false,
      );
    }
});
test("greedy crown missions have chromatic number two and orders that waste a third color", () => {
  for (let i = 0; i < 8; i++) {
    const g = studyMission("greedy", `${i}`).graph,
      optimum = minimumColors(g);
    assert.equal(optimum.count, 2);
    const optimalOrder = [...g.nodes]
      .sort((a, b) => optimum.colors[a.id] - optimum.colors[b.id])
      .map((n) => n.id);
    assert.equal(new Set(Object.values(greedyColors(g, optimalOrder))).size, 2);
    let found = false;
    function permutations(prefix: string[], rest: string[]) {
      if (found) return;
      if (!rest.length) {
        found = new Set(Object.values(greedyColors(g, prefix))).size === 3;
        return;
      }
      for (const v of rest)
        permutations(
          [...prefix, v],
          rest.filter((x) => x !== v),
        );
    }
    permutations(
      [],
      g.nodes.map((n) => n.id),
    );
    assert.equal(found, true);
  }
});
test("directed degree, reachability and SCC answers respect orientation", () => {
  for (const level of levels)
    for (let i = 0; i < 10; i++) {
      const m = studyMission("degrees", String(i), level),
        g = m.graph,
        answer = Object.fromEntries(
          g.nodes.map((n) => [n.id, degree(g, n.id)]),
        );
      assert.equal(
        Object.values(answer).reduce((sum, r) => sum + r.in, 0),
        g.edges.length,
      );
      assert.equal(
        Object.values(answer).reduce((sum, r) => sum + r.out, 0),
        g.edges.length,
      );
      assert.equal(validateStudy(m, { degrees: answer }).valid, true);
      const r = studyMission("reachability", String(i), level),
        reach = reachable(r.graph, r.graph.source);
      assert.equal(reach.length, r.graph.nodes.length - 1);
      assert.equal(validateStudy(r, { selected: reach }).valid, true);
      const s = studyMission("scc", String(i), level),
        { ids, d } = floyd(s.graph),
        groups = stronglyConnected(s.graph),
        colors = Object.fromEntries(
          groups.flatMap((group, index) => group.map((id) => [id, index])),
        );
      for (let a = 0; a < ids.length; a++)
        for (let b = 0; b < ids.length; b++)
          assert.equal(
            colors[ids[a]] === colors[ids[b]],
            Number.isFinite(d[a][b]) && Number.isFinite(d[b][a]),
          );
      assert.equal(validateStudy(s, { colors }).valid, true);
      assert.equal(
        validateStudy(s, {
          colors: Object.fromEntries(ids.map((id) => [id, 0])),
        }).valid,
        false,
      );
    }
  const m: StudyMission = {
    id: "directed-path",
    kind: "directed-path",
    difficulty: "beginner",
    seed: "test",
    graph: graph(3, [
      [1, 0, 1],
      [1, 2, 1],
    ]),
  };
  assert.equal(validateStudy(m, { path: ["0", "1", "2"] }).valid, false);
});
test("maximum flow equals every generated network minimum cut, with feasible conserved flows", () => {
  for (const level of levels)
    for (let i = 0; i < 30; i++)
      for (const id of ["flow", "residual-flow"]) {
        const m = studyMission(id, String(i), level),
          g = m.graph,
          result = maximumFlow(g),
          minimum = Math.min(...cuts(g).map((s) => cutCapacity(g, s)));
        assert.equal(result.value, minimum);
        assert.equal(validFlow(g, result.flow), true);
        const cut = residualReachable(g, result.flow);
        assert.equal(cutCapacity(g, cut), result.value);
        assert.equal(validateStudy(m, { flow: result.flow, cut }).valid, true);
        assert.equal(
          validateStudy(m, { flow: {}, cut: [g.source] }).valid,
          false,
        );
      }
});
test("residual counterexample can only improve through an inverse arc; bottleneck errors do not mutate flow", () => {
  for (let i = 0; i < 20; i++) {
    const m = studyMission("residual-flow", String(i), "advanced"),
      g = m.graph,
      initial = m.initialFlow!,
      before = { ...initial },
      path = augmentingPath(g, initial);
    assert.ok(path.some((a) => a.direction === -1));
    assert.equal(validFlow(g, initial), true);
    const amount = Math.min(...path.map((a) => a.capacity)),
      bad = augment(
        g,
        initial,
        path.map((a) => a.id),
        amount + 1,
      );
    assert.equal(bad.check.valid, false);
    assert.deepEqual(initial, before);
    const good = augment(
      g,
      initial,
      path.map((a) => a.id),
      amount,
    );
    assert.equal(good.check.valid, true);
    assert.equal(validFlow(g, good.flow), true);
    assert.equal(flowValue(g, good.flow), maximumFlow(g).value);
    assert.deepEqual(initial, before);
    assert.equal(augmentingPath(g, good.flow).length, 0);
  }
});
test("residual arcs preserve identity when physical antiparallel arcs exist; invalid capacities fail safely", () => {
  const g = graph(3, [
      [0, 1, 3],
      [1, 0, 2],
      [1, 2, 3],
    ]),
    flow = { e0: 2, e1: 0, e2: 2 },
    arcs = residualArcs(g, flow);
  assert.ok(
    arcs.some(
      (a) =>
        a.id === "e0-" && a.from === "1" && a.to === "0" && a.capacity === 2,
    ),
  );
  assert.ok(
    arcs.some(
      (a) =>
        a.id === "e1+" && a.from === "1" && a.to === "0" && a.capacity === 2,
    ),
  );
  assert.equal(maximumFlow(g).value, 3);
  assert.equal(validFlow(g, { ...flow, e0: 4 }), false);
  assert.equal(validFlow(g, { ...flow, e2: 1 }), false);
  assert.throws(() => maximumFlow(graph(2, [[0, 1, 0.5]])), /inteiras/);
  assert.throws(() => maximumFlow({ ...g, target: g.source }), /distintos/);
});
test("Hamilton missions verify complete cycles and non-Hamiltonian cut certificates, not a failed sufficient condition", () => {
  for (const level of levels)
    for (let i = 0; i < 30; i++) {
      const m = studyMission("hamilton-cycle", String(i), level),
        path = hamiltonCycle(m.graph);
      assert.equal(path.length, m.graph.nodes.length + 1);
      assert.equal(validateStudy(m, { path }).valid, true);
      assert.equal(validateStudy(m, { path: path.slice(0, -1) }).valid, false);
      const impossible = studyMission("hamilton-cut", String(i), level);
      assert.deepEqual(hamiltonCycle(impossible.graph), []);
      const ids = impossible.graph.nodes.map((n) => n.id),
        subsets = Array.from({ length: 2 ** ids.length - 1 }, (_, mask) =>
          ids.filter((_, j) => (mask + 1) & (1 << j)),
        ),
        cut = subsets.find(
          (s) => components(impossible.graph, s).length > s.length,
        );
      assert.ok(cut);
      assert.equal(validateStudy(impossible, { selected: cut }).valid, true);
    }
  const cycle = graph(
    5,
    [
      [0, 1, 1],
      [1, 2, 1],
      [2, 3, 1],
      [3, 4, 1],
      [4, 0, 1],
    ],
    false,
  );
  assert.ok(
    cycle.nodes.every(
      (n) => adjacent(cycle, n.id).length < cycle.nodes.length / 2,
    ),
  );
  assert.equal(hamiltonCycle(cycle).length, 6);
  assert.equal(validCycle(cycle, ["0", "1", "0"]), false);
});
test("matrix, complement and induced graph solutions include all required edges and no others", () => {
  for (const level of levels)
    for (let i = 0; i < 10; i++) {
      const m = studyMission("adjacency", String(i), level),
        g = m.graph,
        matrix: Record<string, boolean> = {};
      for (const u of g.nodes)
        for (const v of adjacent(g, u.id)) matrix[`${u.id}:${v.id}`] = true;
      assert.equal(validateStudy(m, { matrix }).valid, true);
      matrix[`${g.source}:${g.source}`] = true;
      assert.equal(validateStudy(m, { matrix }).valid, false);
      const c = studyMission("complement", String(i), level),
        all = c.graph.nodes.flatMap((u, index) =>
          c.graph.nodes
            .slice(index + 1)
            .filter((v) => !adjacent(c.graph, u.id).some((n) => n.id === v.id))
            .map((v) => `${u.id}:${v.id}`),
        );
      assert.equal(validateStudy(c, { selected: all }).valid, true);
      const induced = studyMission("induced", String(i), level),
        edges = induced.graph.edges
          .filter(
            (e) =>
              induced.subset!.includes(e.from) &&
              induced.subset!.includes(e.to),
          )
          .map((e) => e.id);
      assert.equal(validateStudy(induced, { selected: edges }).valid, true);
    }
});
test("BFS and DFS frontier order matches independent queue and recursive traversals", () => {
  for (const level of levels)
    for (let i = 0; i < 20; i++)
      for (const dfs of [false, true]) {
        const g = studyMission(dfs ? "dfs" : "bfs", String(i), level).graph,
          reference: string[] = [];
        if (dfs) {
          function visit(id: string) {
            if (reference.includes(id)) return;
            reference.push(id);
            for (const n of adjacent(g, id)
              .map((n) => n.id)
              .sort())
              visit(n);
          }
          visit(g.source);
        } else {
          const queue = [g.source];
          while (queue.length) {
            const id = queue.shift()!;
            if (reference.includes(id)) continue;
            reference.push(id);
            queue.push(
              ...adjacent(g, id)
                .map((n) => n.id)
                .sort(),
            );
          }
        }
        let frontier: SearchFrame[] = [{ id: g.source, parent: null }];
        const visited: string[] = [];
        while (frontier.length) {
          const id = frontier[0].id;
          frontier = searchStep(g, visited, frontier, dfs);
          visited.push(id);
        }
        assert.deepEqual(visited, reference);
      }
});
test("tree and Euler practice have verifiable constructive solutions", () => {
  for (const level of levels)
    for (let i = 0; i < 20; i++) {
      const t = studyMission("tree", String(i), level);
      assert.equal(
        validateStudy(t, {
          selected: minimumSpanningTree(undirected(t.graph)).edges.map(
            (e) => e.id,
          ),
        }).valid,
        true,
      );
      const e = studyMission("euler", String(i), level),
        stack = [e.graph.source],
        path: string[] = [],
        used = new Set<string>();
      while (stack.length) {
        const next = adjacent(e.graph, stack.at(-1)!).find(
          (n) => !used.has(n.edge.id),
        );
        if (next) {
          used.add(next.edge.id);
          stack.push(next.id);
        } else path.push(stack.pop()!);
      }
      path.reverse();
      assert.equal(used.size, e.graph.edges.length);
      assert.ok(
        e.graph.nodes.every((n) => adjacent(e.graph, n.id).length % 2 === 0),
      );
      if (level !== "beginner")
        assert.ok(
          path.length > e.graph.nodes.length + 1,
          "Harder Euler missions require revisiting a vertex",
        );
      assert.equal(validateStudy(e, { path }).valid, true);
      assert.equal(
        validateStudy(e, { path: [...path, ...path.slice(1)] }).valid,
        false,
      );
    }
});
