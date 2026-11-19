import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHAPTERS,
  STAGES,
  earnedBadges,
  streak,
  studyDay,
  unlocked,
  type Progress,
} from "../lib/career";
import { safeReturnTo } from "../lib/profile";
import { studyMission } from "../lib/study/generator";
import { verifyProof, type StudyProof } from "../lib/study/proof";
import type { StudyMission, SearchFrame } from "../lib/study/types";
import {
  adjacent,
  components,
  distancesFrom,
  greedyColors,
  hamiltonCycle,
  maximumFlow,
  minimumColors,
  reachable,
  residualReachable,
  searchStep,
  stronglyConnected,
  topologicalChoices,
  undirected,
} from "../lib/study/algorithms";
import { minimumSpanningTree } from "../lib/graph";
export function solve(m: StudyMission): StudyProof {
  const g = m.graph,
    ids = g.nodes.map((n) => n.id);
  if (m.kind === "dijkstra")
    return { distances: JSON.parse(JSON.stringify(distancesFrom(g))) };
  if (m.kind === "vertex-color" || m.kind === "edge-color")
    return { colors: minimumColors(g, m.kind === "edge-color").colors };
  if (m.kind === "greedy") {
    const colors = minimumColors(g).colors,
      order = [...ids].sort((a, b) => colors[a] - colors[b]);
    return { order, colors: greedyColors(g, order) };
  }
  if (m.kind === "degrees")
    return {
      degrees: Object.fromEntries(
        ids.map((id) => [
          id,
          {
            in: g.edges.filter((e) => e.to === id).length,
            out: g.edges.filter((e) => e.from === id).length,
          },
        ]),
      ),
    };
  if (m.kind === "reachability") return { selected: reachable(g, g.source) };
  if (m.kind === "scc")
    return {
      colors: Object.fromEntries(
        stronglyConnected(g).flatMap((part, i) => part.map((id) => [id, i])),
      ),
    };
  if (m.kind === "directed-path") {
    const queue = [[g.source]];
    while (queue.length) {
      const path = queue.shift()!;
      if (path.at(-1) === g.target) return { path };
      for (const n of adjacent(g, path.at(-1)!))
        if (!path.includes(n.id)) queue.push([...path, n.id]);
    }
  }
  if (m.kind === "topological") {
    const order: string[] = [];
    while (topologicalChoices(g, order).length)
      order.push(topologicalChoices(g, order)[0]);
    if (order.length === ids.length) return { order };
    let cycle: string[] = [];
    function dfs(path: string[]) {
      if (cycle.length) return;
      for (const n of adjacent(g, path.at(-1)!)) {
        if (order.includes(n.id)) continue;
        const i = path.indexOf(n.id);
        if (i >= 0) {
          cycle = [...path.slice(i), n.id];
          return;
        }
        dfs([...path, n.id]);
      }
    }
    for (const id of ids.filter((v) => !order.includes(v))) dfs([id]);
    return { order, path: cycle };
  }
  if (m.kind === "flow") {
    const flow = maximumFlow(g).flow;
    return { flow, cut: residualReachable(g, flow) };
  }
  if (m.kind === "hamilton-cycle") return { path: hamiltonCycle(g) };
  if (m.kind === "hamilton-cut") {
    for (let mask = 1; mask < 2 ** ids.length - 1; mask++) {
      const selected = ids.filter((_, i) => mask & (1 << i));
      if (components(g, selected).length > selected.length) return { selected };
    }
  }
  if (m.kind === "adjacency")
    return {
      matrix: Object.fromEntries(
        ids.flatMap((u) => adjacent(g, u).map((n) => [`${u}:${n.id}`, true])),
      ),
    };
  if (m.kind === "complement")
    return {
      selected: ids.flatMap((u, i) =>
        ids
          .slice(i + 1)
          .filter((v) => !adjacent(g, u).some((n) => n.id === v))
          .map((v) => `${u}:${v}`),
      ),
    };
  if (m.kind === "induced")
    return {
      selected: g.edges
        .filter((e) => m.subset!.includes(e.from) && m.subset!.includes(e.to))
        .map((e) => e.id),
    };
  if (m.kind === "tree")
    return {
      selected: minimumSpanningTree(undirected(g)).edges.map((e) => e.id),
    };
  if (m.kind === "bfs" || m.kind === "dfs") {
    const order: string[] = [];
    let frontier: SearchFrame[] = [{ id: g.source, parent: null }];
    while (frontier.length) {
      const id = frontier[0].id;
      frontier = searchStep(g, order, frontier, m.kind === "dfs");
      order.push(id);
    }
    return { order };
  }
  if (m.kind === "euler") {
    const used = new Set(),
      stack = [g.source],
      path: string[] = [];
    while (stack.length) {
      const n = adjacent(g, stack.at(-1)!).find((n) => !used.has(n.edge.id));
      if (n) {
        used.add(n.edge.id);
        stack.push(n.id);
      } else path.push(stack.pop()!);
    }
    return { path: path.reverse() };
  }
  throw new Error("No solution");
}
