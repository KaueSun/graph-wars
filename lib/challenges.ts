import {
  chromaticSolution,
  edgeBetween,
  generateGraph,
  minimumSpanningTree,
  neighbors,
  randomFromSeed,
  shortestPath,
  validateColoring,
  validatePath,
  validateTree,
  type Difficulty,
  type Graph,
  type Mode,
  type Validation,
} from "./graph";

export const isRouteMode = (mode: Mode) => mode !== "tree" && mode !== "color";
export const hasWeights = (mode: Mode) => mode === "path" || mode === "tree";

function shuffle<T>(values: T[], random: () => number) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function generateChallenge(
  seed: string,
  difficulty: Difficulty,
  mode: Mode,
): Graph {
  const graph = generateGraph(`${seed}:${mode}`, difficulty);
  graph.seed = seed;
  if (mode === "maze") {
    const random = randomFromSeed(`${seed}:${difficulty}:maze-rules`);
    const middle = shuffle(
      graph.nodes
        .map((n) => n.id)
        .filter((id) => id !== graph.start && id !== graph.end),
      random,
    );
    const count = { beginner: 0, intermediate: 1, advanced: 2 }[difficulty];
    const blocked = middle.splice(0, count);
    const checkpoint = middle[Math.floor(random() * middle.length)];
    // A shuffled witness connects all accessible rooms before reaching the exit.
    const witness = [graph.start, ...middle, graph.end];
    const edges = graph.edges.map((e) => ({ ...e, weight: 1 }));
    for (let i = 1; i < witness.length; i++) {
      const a = witness[i - 1],
        b = witness[i];
      if (
        !edges.some((e) => (e.a === a && e.b === b) || (e.a === b && e.b === a))
      )
        edges.push({ id: `e${edges.length}`, a, b, weight: 1 });
    }
    return { ...graph, edges, blocked, checkpoint };
  }
  if (mode !== "euler" && mode !== "hamilton") return graph;
  const random = randomFromSeed(`${seed}:${difficulty}:${mode}`);
  const ids = graph.nodes.map((n) => n.id);
  const pairs: [string, string][] = [];
  const add = (a: string, b: string) => {
    if (
      a !== b &&
      !pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
    )
      pairs.push([a, b]);
  };
  if (mode === "hamilton") {
    const middle = shuffle(
      ids.filter((id) => id !== graph.start && id !== graph.end),
      random,
    );
    const witness = [graph.start, ...middle, graph.end];
    witness.slice(1).forEach((id, i) => add(witness[i], id));
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++)
        if (
          random() <
          { beginner: 0.06, intermediate: 0.1, advanced: 0.16 }[difficulty]
        )
          add(ids[i], ids[j]);
    return {
      ...graph,
      edges: pairs.map(([a, b], i) => ({ id: `e${i}`, a, b, weight: 1 })),
    };
  }
  const tour = [
    "A",
    ...shuffle(
      ids.filter((id) => id !== "A"),
      random,
    ),
  ];
  for (let i = 0; i < tour.length; i++)
    add(tour[i], tour[(i + 1) % tour.length]);
  for (
    let cycle = 0;
    cycle < { beginner: 1, intermediate: 2, advanced: 4 }[difficulty];
    cycle++
  ) {
    // Adding a triangle increases each involved degree by two, preserving parity.
    const candidates = shuffle(ids, random);
    let added = false;
    for (let i = 0; i < candidates.length && !added; i++)
      for (let j = i + 1; j < candidates.length && !added; j++)
        for (let k = j + 1; k < candidates.length && !added; k++) {
          const triangle: [string, string][] = [
            [candidates[i], candidates[j]],
            [candidates[j], candidates[k]],
            [candidates[k], candidates[i]],
          ];
          if (
            triangle.every(
              ([a, b]) =>
                !pairs.some(
                  ([x, y]) => (x === a && y === b) || (x === b && y === a),
                ),
            )
          ) {
            triangle.forEach(([a, b]) => add(a, b));
            added = true;
          }
        }
  }
  let end = "A";
  if (random() < 0.5) {
    end = tour[1];
    pairs.splice(
      pairs.findIndex(
        ([a, b]) => (a === "A" && b === end) || (b === "A" && a === end),
      ),
      1,
    );
  }
  return {
    ...graph,
    end,
    edges: pairs.map(([a, b], i) => ({ id: `e${i}`, a, b, weight: 1 })),
  };
}

export function eulerianPath(graph: Graph): string[] {
  const used = new Set<string>(),
    stack = [graph.start],
    path: string[] = [];
  while (stack.length) {
    const node = stack.at(-1)!;
    const next = neighbors(graph, node).find((x) => !used.has(x.edge.id));
    if (next) {
      used.add(next.edge.id);
      stack.push(next.id);
    } else path.unshift(stack.pop()!);
  }
  return used.size === graph.edges.length &&
    path.length === graph.edges.length + 1 &&
    path.at(-1) === graph.end
    ? path
    : [];
}
export function hamiltonianPath(graph: Graph): string[] {
  const path = [graph.start],
    used = new Set(path);
  function search(): boolean {
    if (path.length === graph.nodes.length) return path.at(-1) === graph.end;
    for (const next of neighbors(graph, path.at(-1)!)) {
      if (
        used.has(next.id) ||
        (next.id === graph.end && path.length < graph.nodes.length - 1)
      )
        continue;
      used.add(next.id);
      path.push(next.id);
      if (search()) return true;
      path.pop();
      used.delete(next.id);
    }
    return false;
  }
  return search() ? [...path] : [];
}
export function mazePath(graph: Graph): string[] {
  const queue = [
    {
      id: graph.start,
      key: graph.start === graph.checkpoint,
      path: [graph.start],
    },
  ];
  const seen = new Set<string>();
  while (queue.length) {
    const current = queue.shift()!;
    const state = `${current.id}:${current.key}`;
    if (seen.has(state)) continue;
    seen.add(state);
    if (current.id === graph.end && (!graph.checkpoint || current.key))
      return current.path;
    for (const n of neighbors(graph, current.id)) {
      if (graph.blocked?.includes(n.id)) continue;
      const key = current.key || n.id === graph.checkpoint;
      if (n.id === graph.end && graph.checkpoint && !key) continue;
      queue.push({ id: n.id, key, path: [...current.path, n.id] });
    }
  }
  return [];
}
export function explorationOrder(graph: Graph, algorithm: "bfs" | "dfs") {
  const pending = [graph.start],
    seen = new Set<string>(),
    order: string[] = [];
  while (pending.length) {
    const current = algorithm === "bfs" ? pending.shift()! : pending.pop()!;
    if (seen.has(current) || graph.blocked?.includes(current)) continue;
    seen.add(current);
    order.push(current);
    const adjacent = neighbors(graph, current)
      .map((x) => x.id)
      .sort();
    pending.push(...(algorithm === "dfs" ? adjacent.reverse() : adjacent));
  }
  return order;
}
export function validateTraversal(
  graph: Graph,
  path: string[],
  mode: "euler" | "hamilton" | "maze",
): Validation {
  const optimum =
    mode === "euler"
      ? graph.edges.length
      : mode === "hamilton"
        ? graph.nodes.length
        : Math.max(0, mazePath(graph).length - 1);
  const fail = (message: string) => ({ valid: false, message, optimum });
  if (path[0] !== graph.start) return fail(`Comece no vértice ${graph.start}.`);
  if (path.some((id) => !graph.nodes.some((n) => n.id === id)))
    return fail("O percurso contém um vértice inválido.");
  const edgeIds: string[] = [];
  for (let i = 1; i < path.length; i++) {
    const edge = edgeBetween(graph, path[i - 1], path[i]);
    if (!edge) return fail("O percurso contém uma ligação que não existe.");
    edgeIds.push(edge.id);
  }
  if (mode === "euler") {
    if (new Set(edgeIds).size !== edgeIds.length)
      return fail("Cada aresta deve ser percorrida exatamente uma vez.");
    if (edgeIds.length !== graph.edges.length)
      return fail(
        `Você percorreu ${edgeIds.length} de ${graph.edges.length} arestas. Continue o percurso.`,
      );
    if (path.at(-1) !== graph.end)
      return fail(`Termine no vértice ${graph.end}.`);
    return {
      valid: true,
      optimum,
      message:
        graph.start === graph.end
          ? "Circuito completo: todas as arestas, uma única vez!"
          : "Caminho euleriano completo. Nenhuma aresta ficou para trás!",
    };
  }
  if (mode === "hamilton") {
    if (new Set(path).size !== path.length)
      return fail("Visite cada vértice uma única vez.");
    if (path.length !== graph.nodes.length)
      return fail(
        `Você visitou ${path.length} de ${graph.nodes.length} vértices.`,
      );
    if (path.at(-1) !== graph.end)
      return fail(`O percurso deve terminar em ${graph.end}.`);
    return {
      valid: true,
      optimum,
      message:
        "Todos os vértices visitados uma vez. Caminho hamiltoniano encontrado!",
    };
  }
  if (path.some((id) => graph.blocked?.includes(id)))
    return fail("O caminho passa por uma sala bloqueada.");
  if (graph.checkpoint && !path.includes(graph.checkpoint))
    return fail(
      `Pegue a chave na sala ${graph.checkpoint} antes de ir ao destino.`,
    );
  if (
    graph.checkpoint &&
    path.slice(0, path.indexOf(graph.checkpoint)).includes(graph.end)
  )
    return fail("A porta do destino só abre depois de pegar a chave.");
  if (path.at(-1) !== graph.end)
    return fail(`Leve o personagem até a sala ${graph.end}.`);
  if (edgeIds.length !== optimum)
    return fail(
      `Você escapou em ${edgeIds.length} passos, mas existe um caminho mais curto.`,
    );
  return {
    valid: true,
    optimum,
    message: "Chave coletada e destino alcançado pelo menor número de passos!",
  };
}
export function validateSolution(
  graph: Graph,
  mode: Mode,
  path: string[],
  selected: string[],
  colors: Record<string, number>,
): Validation {
  return mode === "path"
    ? validatePath(graph, path)
    : mode === "tree"
      ? validateTree(graph, selected)
      : mode === "color"
        ? validateColoring(graph, colors)
        : validateTraversal(graph, path, mode);
}
export function solutionOptimum(graph: Graph, mode: Mode) {
  return mode === "path"
    ? shortestPath(graph).cost
    : mode === "tree"
      ? minimumSpanningTree(graph).cost
      : mode === "color"
        ? chromaticSolution(graph).count
        : mode === "euler"
          ? graph.edges.length
          : mode === "hamilton"
            ? graph.nodes.length
            : mazePath(graph).length - 1;
}
export function challengeCopy(mode: Mode, graph: Graph, optimal: number) {
  const copy = {
    path: {
      heading: `De ${graph.start} até ${graph.end}.|Pelo menor custo.`,
      description:
        "Encontre o caminho de menor peso entre os vértices de início e destino.",
      hint: "O menor caminho nem sempre usa menos arestas. Some os pesos e mantenha o menor custo conhecido para cada vértice.",
      metric: "Custo atual",
      unit: "pts",
      result: "Você encontrou um caminho de custo mínimo.",
      resultMetric: "Custo ótimo",
    },
    tree: {
      heading: "Uma rede completa.|O menor custo.",
      description:
        "Conecte todos os vértices sem criar ciclos e com a menor soma de pesos.",
      hint: `Você precisa de ${graph.nodes.length - 1} arestas. Considere as de menor peso primeiro e pule ligações que fechem um ciclo.`,
      metric: "Custo atual",
      unit: "pts",
      result: "Você construiu uma árvore geradora mínima.",
      resultMetric: "Custo ótimo",
    },
    color: {
      heading: "Vizinhos diferentes.|O mínimo de cores.",
      description:
        "Vértices conectados por uma aresta precisam ter cores diferentes.",
      hint: `Este grafo pode ser colorido com ${optimal} cores. Comece pelos vértices com mais vizinhos.`,
      metric: "Cores usadas",
      unit: "cores",
      result: "Você usou o menor número possível de cores.",
      resultMetric: "Cores mínimas",
    },
    euler: {
      heading:
        graph.start === graph.end
          ? "Saia e volte a A.|Sem repetir arestas."
          : `De A até ${graph.end}.|Todas as arestas.`,
      description:
        "Percorra cada aresta exatamente uma vez. Vértices podem ser visitados novamente.",
      hint: "Com zero vértices de grau ímpar, o percurso volta ao início. Com dois, ele começa em um e termina no outro. Evite cortar o acesso às arestas restantes.",
      metric: "Percorridas",
      unit: `/ ${graph.edges.length}`,
      result: "Você percorreu todas as arestas exatamente uma vez.",
      resultMetric: "Arestas percorridas",
    },
    hamilton: {
      heading: "Cada vértice.|Uma única visita.",
      description: `Visite todos os vértices uma vez, começando em A e terminando em ${graph.end}.`,
      hint: `Planeje o percurso até ${graph.end} por último. Vértices com poucas conexões limitam suas opções. Ao ficar sem saída, desfaça e tente outro ramo.`,
      metric: "Visitados",
      unit: `/ ${graph.nodes.length}`,
      result: "Todos os vértices visitados exatamente uma vez.",
      resultMetric: "Vértices visitados",
    },
    maze: {
      heading: `Pegue a chave em ${graph.checkpoint}.|Encontre a saída.`,
      description: `Vá de A até ${graph.end}, colete a chave em ${graph.checkpoint} e evite as salas bloqueadas. Use o menor número de passos.`,
      hint: "BFS explora uma camada por vez e encontra o menor número de passos. DFS segue um ramo até o fim e depois retorna. A chave faz parte do estado da busca.",
      metric: "Passos",
      unit: "salas",
      result: "Chave coletada e labirinto resolvido com o menor percurso.",
      resultMetric: "Passos mínimos",
    },
  };
  return copy[mode];
}
