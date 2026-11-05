export type Mode = "path" | "tree" | "color" | "euler" | "hamilton" | "maze";
export type Difficulty = "beginner" | "intermediate" | "advanced";
export type Vertex = { id: string; x: number; y: number };
export type Edge = { id: string; a: string; b: string; weight: number };
export type Graph = {
  nodes: Vertex[];
  edges: Edge[];
  start: string;
  end: string;
  seed: string;
  blocked?: string[];
  checkpoint?: string;
};
export type Validation = { valid: boolean; message: string; optimum: number };

export function randomFromSeed(seed: string) {
  let state = 2166136261;
  for (const char of seed) {
    state ^= char.charCodeAt(0);
    state = Math.imul(state, 16777619);
  }
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function generateGraph(
  seed: string,
  difficulty: Difficulty = "beginner",
): Graph {
  const random = randomFromSeed(`v3:${seed}:${difficulty}`);
  const [low, spread, extra, maxWeight] = {
    beginner: [6, 3, 2, 9],
    intermediate: [9, 3, 5, 16],
    advanced: [12, 3, 9, 25],
  }[difficulty];
  const n = low + Math.floor(random() * spread);
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const angle = random() * Math.PI * 2;
  const layout = Math.floor(random() * 3);
  const nodes = order
    .map((label, i) => {
      const theta = angle + (i * Math.PI * 2) / n + (random() - 0.5) * 0.16;
      const radius = 0.82 + random() * 0.18;
      const inner = layout === 2 && i < Math.floor(n / 3);
      const x =
        layout === 1
          ? 100 + (i % 4) * 205 + (random() - 0.5) * 35
          : 430 + (inner ? 135 : 335) * radius * Math.cos(theta);
      const y =
        layout === 1
          ? 80 +
            Math.floor(i / 4) * (280 / Math.max(1, Math.ceil(n / 4) - 1)) +
            (random() - 0.5) * 25
          : 218 + (inner ? 70 : 155) * radius * Math.sin(theta);
      return { id: String.fromCharCode(65 + label), x, y };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  const edges: Edge[] = [];
  const degree = Array(n).fill(0);
  const add = (a: number, b: number) => {
    if (
      a === b ||
      edges.some(
        (e) =>
          (e.a === nodes[a].id && e.b === nodes[b].id) ||
          (e.b === nodes[a].id && e.a === nodes[b].id),
      )
    )
      return false;
    edges.push({
      id: `e${edges.length}`,
      a: nodes[a].id,
      b: nodes[b].id,
      weight: 1 + Math.floor(random() * maxWeight),
    });
    degree[a]++;
    degree[b]++;
    return true;
  };
  // A random spanning tree guarantees connectivity; there is no fixed backbone.
  for (let i = 1; i < n; i++) add(order[i], order[Math.floor(random() * i)]);
  const candidates: { a: number; b: number; priority: number }[] = [];
  for (let a = 0; a < n; a++)
    for (let b = a + 1; b < n; b++)
      candidates.push({ a, b, priority: random() });
  const minimumExtra = { beginner: 1, intermediate: 3, advanced: 6 }[
    difficulty
  ];
  const target =
    n - 1 + minimumExtra + Math.floor(random() * (extra - minimumExtra + 1));
  for (const { a, b } of candidates.sort((a, b) => a.priority - b.priority)) {
    if (edges.length >= target) break;
    if (degree[a] < 4 && degree[b] < 4) add(a, b);
  }
  if (degree[0] === n - 1) {
    // Avoid the rare star centered on A: move one spoke to a different room.
    const a = nodes[1].id,
      b = nodes[2].id;
    const index = edges.findIndex(
      (e) => (e.a === "A" && e.b === a) || (e.b === "A" && e.a === a),
    );
    edges.splice(index, 1);
    add(1, 2);
    edges.forEach((edge, i) => {
      edge.id = `e${i}`;
    });
  }
  // Relax the layout once, outside rendering; repel nodes to keep labels apart.
  for (let step = 0; step < 90; step++) {
    const delta = nodes.map(() => ({ x: 0, y: 0 }));
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++) {
        const dx = nodes[a].x - nodes[b].x,
          dy = (nodes[a].y - nodes[b].y) * 1.6;
        const distance = Math.max(8, Math.hypot(dx, dy)),
          force = Math.min(4, 1700 / (distance * distance));
        delta[a].x += (dx / distance) * force;
        delta[a].y += (dy / distance) * force;
        delta[b].x -= (dx / distance) * force;
        delta[b].y -= (dy / distance) * force;
      }
    for (let i = 0; i < n; i++) {
      nodes[i].x = Math.max(65, Math.min(795, nodes[i].x + delta[i].x));
      nodes[i].y = Math.max(65, Math.min(365, nodes[i].y + delta[i].y));
    }
  }
  // Choose a distant objective so a single click cannot finish a path mission.
  const hops = new Map<string, number>([["A", 0]]),
    queue = ["A"];
  for (let i = 0; i < queue.length; i++) {
    for (const edge of edges) {
      const next =
        edge.a === queue[i] ? edge.b : edge.b === queue[i] ? edge.a : null;
      if (next && !hops.has(next)) {
        hops.set(next, hops.get(queue[i])! + 1);
        queue.push(next);
      }
    }
  }
  const farthest = Math.max(...hops.values());
  const goals = nodes.filter(
    (node) => hops.get(node.id)! >= Math.max(2, farthest - 1),
  );
  const end = goals[Math.floor(random() * goals.length)].id;
  return { nodes, edges, start: "A", end, seed };
}

export function neighbors(graph: Graph, id: string) {
  return graph.edges
    .filter((e) => e.a === id || e.b === id)
    .map((e) => ({ id: e.a === id ? e.b : e.a, edge: e }));
}
export function edgeBetween(graph: Graph, a: string, b: string) {
  return graph.edges.find(
    (e) => (e.a === a && e.b === b) || (e.a === b && e.b === a),
  );
}
export function shortestPath(graph: Graph) {
  if (graph.edges.some((e) => e.weight < 0))
    throw new Error("Dijkstra exige pesos não negativos.");
  const distances = new Map(graph.nodes.map((n) => [n.id, Infinity]));
  const previous = new Map<string, string>();
  const pending = new Set(graph.nodes.map((n) => n.id));
  distances.set(graph.start, 0);
  while (pending.size) {
    const current = [...pending].sort(
      (a, b) => distances.get(a)! - distances.get(b)!,
    )[0];
    if (distances.get(current) === Infinity) break;
    pending.delete(current);
    if (current === graph.end) break;
    for (const next of neighbors(graph, current)) {
      const candidate = distances.get(current)! + next.edge.weight;
      if (candidate < distances.get(next.id)!) {
        distances.set(next.id, candidate);
        previous.set(next.id, current);
      }
    }
  }
  if (distances.get(graph.end) === Infinity)
    return { cost: Infinity, path: [] as string[] };
  const path = [graph.end];
  while (path[0] !== graph.start) path.unshift(previous.get(path[0])!);
  return { cost: distances.get(graph.end)!, path };
}
export class UnionFind {
  private parent: Map<string, string>;
  constructor(ids: string[]) {
    this.parent = new Map(ids.map((id) => [id, id]));
  }
  find(id: string): string {
    const p = this.parent.get(id);
    if (!p) throw new Error("Vértice inválido");
    if (p !== id) this.parent.set(id, this.find(p));
    return this.parent.get(id)!;
  }
  union(a: string, b: string) {
    const ra = this.find(a),
      rb = this.find(b);
    if (ra === rb) return false;
    this.parent.set(ra, rb);
    return true;
  }
}
export function minimumSpanningTree(graph: Graph) {
  const uf = new UnionFind(graph.nodes.map((n) => n.id));
  const edges: Edge[] = [];
  for (const edge of [...graph.edges].sort((a, b) => a.weight - b.weight))
    if (uf.union(edge.a, edge.b)) edges.push(edge);
  return { cost: edges.reduce((s, e) => s + e.weight, 0), edges };
}
export function hasCycle(graph: Graph, selected: string[]) {
  const uf = new UnionFind(graph.nodes.map((n) => n.id));
  return graph.edges
    .filter((e) => selected.includes(e.id))
    .some((e) => !uf.union(e.a, e.b));
}
// Exact DSATUR backtracking: these small graphs allow a proven minimum.
export function chromaticSolution(graph: Graph) {
  const adjacency = new Map(
    graph.nodes.map((n) => [n.id, neighbors(graph, n.id).map((v) => v.id)]),
  );
  for (let limit = 1; limit <= graph.nodes.length; limit++) {
    const colors: Record<string, number> = {};
    function search(): boolean {
      if (Object.keys(colors).length === graph.nodes.length) return true;
      const pending = graph.nodes
        .filter((n) => colors[n.id] === undefined)
        .sort((a, b) => {
          const saturation = (id: string) =>
            new Set(
              adjacency
                .get(id)!
                .filter((x) => colors[x] !== undefined)
                .map((x) => colors[x]),
            ).size;
          return (
            saturation(b.id) - saturation(a.id) ||
            adjacency.get(b.id)!.length - adjacency.get(a.id)!.length
          );
        });
      const id = pending[0].id,
        forbidden = new Set(adjacency.get(id)!.map((x) => colors[x]));
      const used = Object.values(colors);
      const maxUsed = used.length ? Math.max(...used) : -1;
      for (let c = 0; c < Math.min(limit, maxUsed + 2); c++)
        if (!forbidden.has(c)) {
          colors[id] = c;
          if (search()) return true;
          delete colors[id];
        }
      return false;
    }
    if (search()) return { count: limit, colors: { ...colors } };
  }
  throw new Error("Grafo inválido");
}
export function pathCost(graph: Graph, path: string[]) {
  return path
    .slice(1)
    .reduce(
      (sum, id, i) =>
        sum + (edgeBetween(graph, path[i], id)?.weight ?? Infinity),
      0,
    );
}
export function validatePath(
  graph: Graph,
  path: string[],
  requireOptimal = true,
): Validation {
  const optimum = shortestPath(graph).cost;
  const fail = (message: string) => ({ valid: false, message, optimum });
  if (path[0] !== graph.start || path.at(-1) !== graph.end)
    return fail(
      `Conecte ${graph.start} até ${graph.end} para concluir o caminho.`,
    );
  if (new Set(path).size !== path.length)
    return fail("O caminho não pode repetir vértices.");
  const cost = pathCost(graph, path);
  if (!Number.isFinite(cost))
    return fail("O caminho contém uma ligação que não existe.");
  if (requireOptimal && cost !== optimum)
    return fail(
      `Seu caminho custa ${cost}. Existe uma rota de menor custo. Tente outra combinação!`,
    );
  return {
    valid: true,
    message: requireOptimal
      ? "Você encontrou o caminho de menor custo!"
      : "Trajeto válido registrado.",
    optimum,
  };
}
export function validateTree(graph: Graph, selected: string[]): Validation {
  const optimum = minimumSpanningTree(graph).cost;
  const fail = (message: string) => ({ valid: false, message, optimum });
  if (
    new Set(selected).size !== selected.length ||
    selected.some((id) => !graph.edges.some((e) => e.id === id))
  )
    return fail("A seleção contém arestas inválidas.");
  if (hasCycle(graph, selected))
    return fail("Há um ciclo na rede. Remova uma das arestas para economizar.");
  if (selected.length !== graph.nodes.length - 1)
    return fail(
      `Conecte todos os ${graph.nodes.length} vértices com exatamente ${graph.nodes.length - 1} arestas.`,
    );
  const cost = graph.edges
    .filter((e) => selected.includes(e.id))
    .reduce((s, e) => s + e.weight, 0);
  if (cost !== optimum)
    return fail(
      `A rede está conectada, mas seu custo de ${cost} pode ser menor.`,
    );
  return {
    valid: true,
    message: "Todas as cidades conectadas pelo menor custo!",
    optimum,
  };
}
export function validateColoring(
  graph: Graph,
  colors: Record<string, number>,
): Validation {
  const optimum = chromaticSolution(graph).count;
  const fail = (message: string) => ({ valid: false, message, optimum });
  if (
    graph.nodes.some(
      (n) =>
        !Number.isInteger(colors[n.id]) || colors[n.id] < 0 || colors[n.id] > 4,
    )
  )
    return fail("Escolha uma cor para cada vértice antes de validar.");
  const conflict = graph.edges.find((e) => colors[e.a] === colors[e.b]);
  if (conflict)
    return fail(
      `Os vértices ${conflict.a} e ${conflict.b} são vizinhos e têm a mesma cor.`,
    );
  const count = new Set(graph.nodes.map((n) => colors[n.id])).size;
  if (count !== optimum)
    return fail(
      `Coloração válida com ${count} cores. Você consegue usar menos!`,
    );
  return {
    valid: true,
    message: "Nenhum conflito. O mínimo de cores. Perfeito!",
    optimum,
  };
}
export function calculateScore(
  seconds: number,
  hints: number,
  mistakes: number,
  difficulty: Difficulty,
) {
  return Math.max(
    100,
    1000 +
      { beginner: 0, intermediate: 250, advanced: 500 }[difficulty] +
      Math.max(0, 300 - Math.floor(seconds) * 2) -
      hints * 100 -
      mistakes * 50,
  );
}
export function dailySeed(date = new Date()) {
  return `daily-${new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(date)}`;
}
export function weeklyKey(date = new Date()) {
  const localDate = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  }).format(date);
  const monday = new Date(`${localDate}T12:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday.toISOString().slice(0, 10);
}
