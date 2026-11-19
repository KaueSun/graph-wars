import type { StudyGraph } from "../study/types";
export function validateGraph(g: StudyGraph) {
  if (
    !g ||
    !Array.isArray(g.nodes) ||
    !Array.isArray(g.edges) ||
    g.nodes.length < 1 ||
    g.nodes.length > 16 ||
    g.edges.length > 60
  )
    throw new Error("Use de 1 a 16 vértices e até 60 arestas.");
  const ids = g.nodes.map((n) => n.id);
  if (
    ids.some((id) => typeof id !== "string" || !/^\w{1,8}$/.test(id)) ||
    new Set(ids).size !== ids.length ||
    !ids.includes(g.source) ||
    !ids.includes(g.target)
  )
    throw new Error("Identificadores de vértices devem ser únicos.");
  if (
    new Set(g.edges.map((e) => e.id)).size !== g.edges.length ||
    g.edges.some(
      (e) =>
        !ids.includes(e.from) ||
        !ids.includes(e.to) ||
        !Number.isFinite(e.weight),
    )
  )
    throw new Error(
      "Arestas precisam de IDs únicos, pontas existentes e pesos finitos.",
    );
}
export function neighbors(g: StudyGraph, id: string) {
  return [
    ...new Set(
      g.edges.flatMap((e) =>
        e.from === id ? [e.to] : !g.directed && e.to === id ? [e.from] : [],
      ),
    ),
  ].sort();
}
export function degrees(g: StudyGraph, id: string) {
  const incoming = g.edges.filter((e) => e.to === id).length,
    outgoing = g.edges.filter((e) => e.from === id).length;
  return { incoming, outgoing, total: incoming + outgoing };
}
export function adjacencyMatrix(g: StudyGraph) {
  return g.nodes.map((u) =>
    g.nodes.map((v) =>
      g.edges.reduce(
        (sum, e) =>
          sum +
          (g.directed
            ? Number(e.from === u.id && e.to === v.id)
            : Number(e.from === u.id && e.to === v.id) +
              Number(e.to === u.id && e.from === v.id)),
        0,
      ),
    ),
  );
}
export function adjacencyList(g: StudyGraph) {
  const matrix = adjacencyMatrix(g);
  return Object.fromEntries(
    g.nodes.map((n, i) => [
      n.id,
      g.nodes.flatMap((v, j) => Array(matrix[i][j]).fill(v.id) as string[]),
    ]),
  );
}
export function incidenceMatrix(g: StudyGraph) {
  return g.nodes.map((n) =>
    g.edges.map((e) =>
      g.directed
        ? Number(e.to === n.id) - Number(e.from === n.id)
        : Number(e.to === n.id) + Number(e.from === n.id),
    ),
  );
}
export function parts(
  g: StudyGraph,
  removedNodes: string[] = [],
  removedEdges: string[] = [],
) {
  const pending = new Set(
      g.nodes.map((n) => n.id).filter((id) => !removedNodes.includes(id)),
    ),
    result: string[][] = [];
  while (pending.size) {
    const queue = [[...pending][0]],
      part: string[] = [];
    while (queue.length) {
      const id = queue.shift()!;
      if (!pending.delete(id)) continue;
      part.push(id);
      for (const e of g.edges)
        if (!removedEdges.includes(e.id)) {
          if (e.from === id && pending.has(e.to)) queue.push(e.to);
          if (e.to === id && pending.has(e.from)) queue.push(e.from);
        }
    }
    result.push(part.sort());
  }
  return result;
}
export function bridges(g: StudyGraph) {
  const count = parts(g).length;
  return g.edges
    .filter((e) => parts(g, [], [e.id]).length > count)
    .map((e) => e.id);
}
export function articulations(g: StudyGraph) {
  const count = parts(g).length;
  return g.nodes
    .filter((n) => parts(g, [n.id]).length > count)
    .map((n) => n.id);
}
export function simple(g: StudyGraph) {
  const keys = g.edges.map((e) =>
    g.directed ? `${e.from}:${e.to}` : [e.from, e.to].sort().join(":"),
  );
  return (
    g.edges.every((e) => e.from !== e.to) && new Set(keys).size === keys.length
  );
}
export function bipartition(g: StudyGraph) {
  const colors: Record<string, number> = {};
  for (const n of g.nodes) {
    if (colors[n.id] !== undefined) continue;
    colors[n.id] = 0;
    const queue = [n.id];
    while (queue.length) {
      const u = queue.shift()!;
      for (const e of g.edges) {
        const v = e.from === u ? e.to : e.to === u ? e.from : null;
        if (v === null) continue;
        if (colors[v] === colors[u]) return null;
        if (colors[v] === undefined) {
          colors[v] = 1 - colors[u];
          queue.push(v);
        }
      }
    }
  }
  return colors;
}
export function isTree(g: StudyGraph) {
  return (
    !g.directed &&
    simple(g) &&
    parts(g).length === 1 &&
    g.edges.length === g.nodes.length - 1
  );
}
export function edgeBetween(g: StudyGraph, u: string, v: string) {
  return g.edges
    .filter(
      (e) =>
        (e.from === u && e.to === v) ||
        (!g.directed && e.to === u && e.from === v),
    )
    .sort((a, b) => a.id.localeCompare(b.id));
}
export function walkType(g: StudyGraph, path: string[]) {
  const used: string[] = [];
  for (let i = 1; i < path.length; i++) {
    const e =
      edgeBetween(g, path[i - 1], path[i]).find((e) => !used.includes(e.id)) ??
      edgeBetween(g, path[i - 1], path[i])[0];
    if (!e) return "inválido";
    used.push(e.id);
  }
  if (!path.length || path.some((v) => !g.nodes.some((n) => n.id === v)))
    return "inválido";
  const closed = path.length > 1 && path[0] === path.at(-1);
  if (
    closed &&
    new Set(path.slice(0, -1)).size === path.length - 1 &&
    new Set(used).size === used.length
  )
    return "ciclo";
  if (new Set(path).size === path.length) return "caminho";
  if (new Set(used).size === used.length) return "trilha";
  return "passeio";
}
