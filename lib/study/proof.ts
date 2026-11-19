import {
  distancesFrom,
  greedyColors,
  minimumColors,
  searchStep,
  topologicalChoices,
  validCycle,
} from "./algorithms";
import type { StudyMission, SearchFrame } from "./types";
import { validateStudy, type StudyAnswer } from "./validation";
export type StudyProof = StudyAnswer & {
  order?: string[];
  distances?: Record<string, number | null>;
};
export function verifyProof(m: StudyMission, a: StudyProof): boolean {
  const g = m.graph,
    ids = new Set(g.nodes.map((n) => n.id)),
    order = a.order ?? [];
  if (order.some((id) => !ids.has(id)) || new Set(order).size !== order.length)
    return false;
  if (m.kind === "dijkstra") {
    const expected = distancesFrom(g);
    return g.nodes.every(
      (n) =>
        Object.hasOwn(a.distances ?? {}, n.id) &&
        (a.distances?.[n.id] === null ? Infinity : a.distances?.[n.id]) ===
          expected[n.id],
    );
  }
  if (m.kind === "topological") {
    if (
      order.some(
        (v, i) => !topologicalChoices(g, order.slice(0, i)).includes(v),
      )
    )
      return false;
    return (
      order.length === g.nodes.length ||
      (!topologicalChoices(g, order).length &&
        validCycle(g, a.path ?? []) &&
        (a.path ?? []).every((id) => !order.includes(id)))
    );
  }
  if (m.kind === "greedy")
    return (
      order.length === g.nodes.length &&
      new Set(Object.values(greedyColors(g, order))).size ===
        minimumColors(g).count
    );
  if (m.kind === "bfs" || m.kind === "dfs") {
    let visited: string[] = [],
      frontier: SearchFrame[] = [{ id: g.source, parent: null }];
    for (const id of order) {
      if (id !== frontier[0]?.id) return false;
      frontier = searchStep(g, visited, frontier, m.kind === "dfs");
      visited.push(id);
    }
    return visited.length > 0 && !frontier.length;
  }
  return validateStudy(m, a).valid;
}
