import { randomFromSeed, type Difficulty } from "../graph";
import { cardFor } from "./catalog";
import type { StudyGraph, StudyMission } from "./types";
function shuffled<T>(items: T[], random: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function studyMission(
  id: string,
  seed: string,
  difficulty: Difficulty = "beginner",
): StudyMission {
  const card = cardFor(id);
  if (!card) throw new Error("Missão desconhecida.");
  const random = randomFromSeed(`academy-v1:${id}:${seed}:${difficulty}`),
    level = { beginner: 0, intermediate: 1, advanced: 2 }[difficulty],
    n = 5 + level;
  const ids = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
  const graph: StudyGraph = {
    nodes: [],
    edges: [],
    directed: [
      "dijkstra",
      "degrees",
      "directed-path",
      "reachability",
      "scc",
      "topological",
      "flow",
    ].includes(card.kind),
    source: "A",
    target: ids.at(-1)!,
  };
  if (card.kind === "adjacency" && level > 0) graph.directed = true;
  const add = (from: string, to: string, weight = 1) => {
    if (
      from === to ||
      graph.edges.some(
        (e) =>
          (e.from === from && e.to === to) ||
          (!graph.directed && e.from === to && e.to === from),
      )
    )
      return;
    graph.edges.push({ id: `e${graph.edges.length}`, from, to, weight });
  };
  let labels = ids,
    initialFlow: Record<string, number> | undefined,
    subset: string[] | undefined;
  if (card.kind === "flow") {
    labels = ["s", "A", "B", "C", "D", "t"];
    graph.source = "s";
    graph.target = "t";
    const k = 2 + Math.floor(random() * (2 + level));
    for (const [from, to] of [
      ["s", "A"],
      ["s", "B"],
      ["A", "C"],
      ["A", "D"],
      ["B", "C"],
      ["C", "t"],
      ["D", "t"],
    ])
      add(from, to, k);
    if (id === "flow" && level > 0) {
      add("B", "D", 1 + Math.floor(random() * 3));
      if (level === 2) add("C", "D", 1 + Math.floor(random() * 3));
    }
    if (id === "residual-flow")
      initialFlow = Object.fromEntries(
        graph.edges.map((e) => [
          e.id,
          ["s:A", "A:C", "C:t"].includes(`${e.from}:${e.to}`) ? k : 0,
        ]),
      );
    graph.nodes = [
      { id: "s", x: 55, y: 195 },
      { id: "A", x: 225, y: 85 },
      { id: "B", x: 225, y: 305 },
      { id: "C", x: 400, y: 85 },
      { id: "D", x: 400, y: 305 },
      { id: "t", x: 565, y: 195 },
    ];
  } else if (card.kind === "greedy") {
    labels = ["A", "B", "C", "D", "E", "F"];
    graph.target = "F";
    for (const [a, b] of [
      ["A", "D"],
      ["A", "F"],
      ["C", "B"],
      ["C", "F"],
      ["E", "B"],
      ["E", "D"],
    ])
      add(a, b);
  } else if (card.kind === "scc") {
    labels =
      level === 2
        ? ["A", "B", "C", "D", "E", "F", "G"]
        : ["A", "B", "C", "D", "E", "F"];
    for (const [a, b] of [
      ["A", "B"],
      ["B", "C"],
      ["C", "A"],
      ["D", "E"],
      ["E", "F"],
      ["F", "D"],
      ["C", "D"],
    ])
      add(a, b);
    if (level === 2) add("F", "G");
  } else if (card.kind === "hamilton-cut") {
    if (level === 0) {
      labels = ["A", "B", "C", "D", "E"];
      for (const [a, b] of [
        ["A", "B"],
        ["B", "C"],
        ["C", "A"],
        ["A", "D"],
        ["D", "E"],
        ["E", "A"],
      ])
        add(a, b);
    } else {
      labels = ["A", "B", "C", "D", "E", "F"];
      for (const a of ["A", "B"])
        for (const b of ["C", "D", "E", "F"]) add(a, b);
    }
  } else if (card.kind === "topological" && id === "topological-cycle") {
    for (const [a, b] of [
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "B"],
      ["D", "E"],
    ])
      add(a, b);
    for (const label of ids.slice(5)) add("E", label);
  } else if (card.kind === "hamilton-cycle" || card.kind === "euler") {
    labels = Array.from({ length: 6 + level }, (_, i) =>
      String.fromCharCode(65 + i),
    );
    const tour = [
      "A",
      ...shuffled(
        labels.filter((x) => x !== "A"),
        random,
      ),
    ];
    tour.forEach((u, i) => add(u, tour[(i + 1) % tour.length]));
    graph.target = "A";
    if (card.kind === "euler" && level > 0) {
      // Add an edge-disjoint triangle: degrees stay even, but vertices must repeat.
      const absent = (a: string, b: string) =>
        !graph.edges.some(
          (e) => [e.from, e.to].includes(a) && [e.from, e.to].includes(b),
        );
      const triangles = labels.flatMap((a, i) =>
        labels.slice(i + 1).flatMap((b, j) =>
          labels
            .slice(i + j + 2)
            .filter((c) => absent(a, b) && absent(b, c) && absent(c, a))
            .map((c) => [a, b, c]),
        ),
      );
      if (triangles.length) {
        const [a, b, c] = triangles[Math.floor(random() * triangles.length)];
        add(a, b);
        add(b, c);
        add(c, a);
      }
    }
    if (card.kind === "hamilton-cycle") {
      for (let i = 0; i < labels.length; i++)
        for (let j = i + 1; j < labels.length; j++)
          if (random() < 0.12 + level * 0.06) add(labels[i], labels[j]);
    }
  } else {
    const order = ["A", ...shuffled(ids.slice(1), random)];
    const limit =
      card.kind === "reachability" || (card.kind === "dijkstra" && level === 2)
        ? n - 1
        : n;
    const weight = () =>
      card.kind === "dijkstra"
        ? Math.floor(random() * 8) + (level === 2 ? 0 : 1)
        : card.kind === "tree"
          ? 1 + Math.floor(random() * 9)
          : 1;
    for (let i = 1; i < limit; i++)
      add(order[Math.floor(random() * i)], order[i], weight());
    for (let i = 0; i < limit; i++)
      for (let j = i + 1; j < limit; j++)
        if (random() < 0.2 + level * 0.04) add(order[i], order[j], weight());
    if (limit < n) {
      add(order.at(-1)!, order[1], weight());
      graph.target = order[limit - 1];
    }
    if (card.kind === "directed-path") {
      for (let i = 1; i < n; i++) add(order[i - 1], order[i]);
      graph.target = order.at(-1)!;
    }
    if (card.kind === "induced")
      subset = shuffled(ids, random).slice(0, 3 + Number(level === 2));
  }
  if (!labels.includes(graph.target)) graph.target = labels.at(-1)!;
  // Counterexamples retain their teaching property, but not a memorized labeling.
  if (
    ["flow", "greedy", "scc", "hamilton-cut"].includes(card.kind) ||
    id === "topological-cycle"
  ) {
    const renameable = labels.filter((id) => !["s", "t"].includes(id)),
      names = shuffled(renameable, random),
      map = new Map(renameable.map((id, i) => [id, names[i]])),
      rename = (id: string) => map.get(id) ?? id;
    graph.edges = graph.edges.map((e) => ({
      ...e,
      from: rename(e.from),
      to: rename(e.to),
    }));
    graph.nodes = graph.nodes.map((n) => ({ ...n, id: rename(n.id) }));
    graph.source = rename(graph.source);
    graph.target = rename(graph.target);
  }
  if (!graph.nodes.length) {
    const arranged = shuffled(labels, random);
    graph.nodes = labels.map((label) => {
      const i = arranged.indexOf(label),
        angle = Math.PI + (Math.PI * 2 * i) / labels.length;
      return {
        id: label,
        x: 310 + 235 * Math.cos(angle),
        y: 195 + 140 * Math.sin(angle),
      };
    });
  }
  return { id, kind: card.kind, seed, difficulty, graph, initialFlow, subset };
}
