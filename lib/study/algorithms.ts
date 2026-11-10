import { chromaticSolution, type Graph } from "../graph";
import type {
  StudyGraph,
  StudyEdge,
  DijkstraState,
  ResidualArc,
  Check,
  SearchFrame,
} from "./types";
export const adjacent = (g: StudyGraph, id: string) =>
  g.edges.flatMap((e) =>
    e.from === id
      ? [{ id: e.to, edge: e }]
      : !g.directed && e.to === id
        ? [{ id: e.from, edge: e }]
        : [],
  );
export const degree = (g: StudyGraph, id: string) => ({
  in: g.edges.filter((e) => e.to === id).length,
  out: g.edges.filter((e) => e.from === id).length,
});
export function undirected(g: StudyGraph): Graph {
  return {
    nodes: g.nodes,
    edges: g.edges.map((e) => ({
      id: e.id,
      a: e.from,
      b: e.to,
      weight: e.weight,
    })),
    start: g.source,
    end: g.target,
    seed: "study",
  };
}
export function distancesFrom(g: StudyGraph, source = g.source) {
  if (g.edges.some((e) => e.weight < 0))
    throw new Error("Dijkstra exige pesos não negativos.");
  const distances: Record<string, number> = Object.fromEntries(
    g.nodes.map((n) => [n.id, Infinity]),
  );
  distances[source] = 0;
  const pending = new Set(g.nodes.map((n) => n.id));
  while (pending.size) {
    const u = [...pending].sort((a, b) => distances[a] - distances[b])[0];
    if (!Number.isFinite(distances[u])) break;
    pending.delete(u);
    for (const next of adjacent(g, u))
      distances[next.id] = Math.min(
        distances[next.id],
        distances[u] + next.edge.weight,
      );
  }
  return distances;
}
export const initialDijkstra = (g: StudyGraph): DijkstraState => ({
  distances: Object.fromEntries(
    g.nodes.map((n) => [n.id, n.id === g.source ? 0 : Infinity]),
  ),
  settled: [],
  current: null,
  history: [],
});
export function dijkstraCandidates(g: StudyGraph, state: DijkstraState) {
  const pending = g.nodes
    .map((n) => n.id)
    .filter((id) => !state.settled.includes(id));
  const min = Math.min(...pending.map((id) => state.distances[id]));
  return Number.isFinite(min)
    ? pending.filter((id) => state.distances[id] === min)
    : [];
}
export function relaxation(g: StudyGraph, state: DijkstraState) {
  const next = { ...state.distances };
  if (!state.current) return next;
  for (const neighbor of adjacent(g, state.current))
    if (!state.settled.includes(neighbor.id))
      next[neighbor.id] = Math.min(
        next[neighbor.id],
        next[state.current] + neighbor.edge.weight,
      );
  return next;
}
export function reachable(
  g: StudyGraph,
  source: string,
  removed: string[] = [],
) {
  const seen = new Set<string>();
  const queue = [source];
  while (queue.length) {
    const u = queue.shift()!;
    if (seen.has(u) || removed.includes(u)) continue;
    seen.add(u);
    for (const v of adjacent(g, u)) queue.push(v.id);
  }
  return [...seen];
}
export function components(g: StudyGraph, removed: string[] = []) {
  const pending = new Set(
      g.nodes.map((n) => n.id).filter((id) => !removed.includes(id)),
    ),
    result: string[][] = [];
  while (pending.size) {
    const part = reachable({ ...g, directed: false }, [...pending][0], removed);
    result.push(part);
    part.forEach((id) => pending.delete(id));
  }
  return result;
}
export function stronglyConnected(g: StudyGraph) {
  const pending = new Set(g.nodes.map((n) => n.id)),
    result: string[][] = [];
  while (pending.size) {
    const u = [...pending][0],
      out = new Set(reachable(g, u)),
      part = [...pending].filter(
        (v) => out.has(v) && reachable(g, v).includes(u),
      );
    result.push(part);
    part.forEach((v) => pending.delete(v));
  }
  return result;
}
export function topologicalChoices(g: StudyGraph, order: string[]) {
  return g.nodes
    .map((n) => n.id)
    .filter(
      (id) =>
        !order.includes(id) &&
        !g.edges.some((e) => e.to === id && !order.includes(e.from)),
    );
}
export function topologicalOrder(g: StudyGraph) {
  const order: string[] = [];
  while (order.length < g.nodes.length) {
    const next = topologicalChoices(g, order)[0];
    if (!next) return null;
    order.push(next);
  }
  return order;
}
export function validCycle(g: StudyGraph, path: string[]) {
  return (
    path.length >= (g.directed ? 3 : 4) &&
    path[0] === path.at(-1) &&
    new Set(path.slice(0, -1)).size === path.length - 1 &&
    path.slice(1).every((v, i) => adjacent(g, path[i]).some((n) => n.id === v))
  );
}
export function greedyColors(g: StudyGraph, order: string[]) {
  const colors: Record<string, number> = {};
  for (const u of order) {
    const used = new Set(adjacent(g, u).map((v) => colors[v.id]));
    let color = 0;
    while (used.has(color)) color++;
    colors[u] = color;
  }
  return colors;
}
export function lineGraph(g: StudyGraph): Graph {
  return {
    nodes: g.edges.map((e, i) => ({ id: e.id, x: i, y: 0 })),
    edges: g.edges.flatMap((e, i) =>
      g.edges
        .slice(i + 1)
        .filter((f) =>
          [e.from, e.to].some((id) => id === f.from || id === f.to),
        )
        .map((f) => ({ id: `${e.id}-${f.id}`, a: e.id, b: f.id, weight: 1 })),
    ),
    start: g.edges[0]?.id ?? "",
    end: g.edges.at(-1)?.id ?? "",
    seed: "line",
  };
}
export const minimumColors = (g: StudyGraph, edges = false) =>
  chromaticSolution(edges ? lineGraph(g) : undirected(g));
export function residualArcs(
  g: StudyGraph,
  flow: Record<string, number>,
): ResidualArc[] {
  return g.edges.flatMap((e) => {
    const value = flow[e.id] ?? 0,
      result: ResidualArc[] = [];
    if (e.weight - value > 0)
      result.push({
        id: `${e.id}+`,
        from: e.from,
        to: e.to,
        capacity: e.weight - value,
        edgeId: e.id,
        direction: 1,
      });
    if (value > 0)
      result.push({
        id: `${e.id}-`,
        from: e.to,
        to: e.from,
        capacity: value,
        edgeId: e.id,
        direction: -1,
      });
    return result;
  });
}
export function augmentingPath(g: StudyGraph, flow: Record<string, number>) {
  const arcs = residualArcs(g, flow),
    queue = [g.source],
    seen = new Set(queue),
    parents = new Map<string, ResidualArc>();
  for (let i = 0; i < queue.length; i++) {
    for (const arc of arcs.filter((a) => a.from === queue[i])) {
      if (seen.has(arc.to)) continue;
      parents.set(arc.to, arc);
      seen.add(arc.to);
      queue.push(arc.to);
    }
  }
  if (!seen.has(g.target)) return [] as ResidualArc[];
  const path: ResidualArc[] = [];
  let at = g.target;
  while (at !== g.source) {
    const arc = parents.get(at)!;
    path.unshift(arc);
    at = arc.from;
  }
  return path;
}
export function augment(
  g: StudyGraph,
  flow: Record<string, number>,
  ids: string[],
  amount: number,
): { flow: Record<string, number>; check: Check } {
  const fail = (message: string) => ({
      flow,
      check: { valid: false, message },
    }),
    arcs = residualArcs(g, flow),
    path = ids.map((id) => arcs.find((a) => a.id === id));
  if (!path.length || path.some((a) => !a))
    return fail("Escolha um caminho residual de s até t.");
  const steps = path as ResidualArc[],
    vertices = [steps[0].from, ...steps.map((a) => a.to)];
  if (
    vertices[0] !== g.source ||
    vertices.at(-1) !== g.target ||
    new Set(vertices).size !== vertices.length ||
    steps.some((a, i) => i > 0 && steps[i - 1].to !== a.from)
  )
    return fail(
      "O caminho precisa ir da fonte ao destino, respeitando as setas e sem repetir vértices.",
    );
  const bottleneck = Math.min(...steps.map((a) => a.capacity));
  if (!Number.isInteger(amount) || amount !== bottleneck)
    return fail(
      `O gargalo é o menor residual do caminho: ${steps.map((a) => a.capacity).join(", ")}. Envie exatamente ${bottleneck}.`,
    );
  const next = { ...flow };
  for (const arc of steps)
    next[arc.edgeId] = (next[arc.edgeId] ?? 0) + arc.direction * amount;
  return {
    flow: next,
    check: {
      valid: true,
      message: `+${amount} unidades. ${steps.some((a) => a.direction === -1) ? "Uma aresta inversa desfez parte de um envio anterior." : "Capacidades e conservação preservadas."}`,
    },
  };
}
export function flowValue(g: StudyGraph, flow: Record<string, number>) {
  return g.edges.reduce(
    (n, e) =>
      n +
      (e.from === g.source ? (flow[e.id] ?? 0) : 0) -
      (e.to === g.source ? (flow[e.id] ?? 0) : 0),
    0,
  );
}
export function validFlow(g: StudyGraph, flow: Record<string, number>) {
  return (
    g.edges.every(
      (e) =>
        Number.isInteger(flow[e.id] ?? 0) &&
        (flow[e.id] ?? 0) >= 0 &&
        (flow[e.id] ?? 0) <= e.weight,
    ) &&
    g.nodes
      .filter((n) => n.id !== g.source && n.id !== g.target)
      .every(
        (n) =>
          g.edges.reduce(
            (sum, e) =>
              sum +
              (e.to === n.id ? (flow[e.id] ?? 0) : 0) -
              (e.from === n.id ? (flow[e.id] ?? 0) : 0),
            0,
          ) === 0,
      )
  );
}
export function maximumFlow(g: StudyGraph) {
  if (
    !g.directed ||
    g.source === g.target ||
    !g.nodes.some((n) => n.id === g.source) ||
    !g.nodes.some((n) => n.id === g.target) ||
    g.edges.some((e) => !Number.isInteger(e.weight) || e.weight < 0)
  )
    throw new Error(
      "A rede deve ser dirigida, com fonte e destino distintos e capacidades inteiras não negativas.",
    );
  let flow: Record<string, number> = {};
  let path = augmentingPath(g, flow);
  while (path.length) {
    const result = augment(
      g,
      flow,
      path.map((a) => a.id),
      Math.min(...path.map((a) => a.capacity)),
    );
    if (!result.check.valid) throw new Error(result.check.message);
    flow = result.flow;
    path = augmentingPath(g, flow);
  }
  return { value: flowValue(g, flow), flow };
}
export function cutCapacity(g: StudyGraph, side: string[]) {
  const set = new Set(side);
  return g.edges
    .filter((e) => set.has(e.from) && !set.has(e.to))
    .reduce((sum, e) => sum + e.weight, 0);
}
export function residualReachable(g: StudyGraph, flow: Record<string, number>) {
  const arcs = residualArcs(g, flow),
    seen = new Set([g.source]),
    queue = [g.source];
  for (let i = 0; i < queue.length; i++)
    for (const a of arcs.filter((a) => a.from === queue[i]))
      if (!seen.has(a.to)) {
        seen.add(a.to);
        queue.push(a.to);
      }
  return [...seen];
}
export function searchStep(
  g: StudyGraph,
  visited: string[],
  frontier: SearchFrame[],
  dfs: boolean,
) {
  const current = frontier[0];
  if (!current) return [];
  const visitedNext = [...visited, current.id],
    next = adjacent(g, current.id)
      .map((n) => n.id)
      .sort()
      .filter((id) => !visitedNext.includes(id))
      .map((id) => ({ id, parent: current.id }));
  const pending = dfs
    ? [...next, ...frontier.slice(1)]
    : [...frontier.slice(1), ...next];
  const used = new Set<string>();
  return pending.filter((frame) => {
    if (visitedNext.includes(frame.id) || used.has(frame.id)) return false;
    used.add(frame.id);
    return true;
  });
}
export function hamiltonCycle(g: StudyGraph) {
  const path = [g.source],
    used = new Set(path);
  function visit(): boolean {
    if (path.length === g.nodes.length)
      return adjacent(g, path.at(-1)!).some((v) => v.id === g.source);
    for (const next of adjacent(g, path.at(-1)!)) {
      if (used.has(next.id)) continue;
      used.add(next.id);
      path.push(next.id);
      if (visit()) return true;
      path.pop();
      used.delete(next.id);
    }
    return false;
  }
  return visit() ? [...path, g.source] : [];
}
export function edgeSetEqual(actual: string[], expected: string[]) {
  return (
    actual.length === expected.length &&
    new Set(actual).size === actual.length &&
    expected.every((id) => actual.includes(id))
  );
}
export function numericAnswer(value: string) {
  if (
    !value.trim() ||
    ["∞", "inf", "infinito"].includes(value.trim().toLowerCase())
  )
    return Infinity;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
export function displayDistance(value: number) {
  return Number.isFinite(value) ? String(value) : "∞";
}
