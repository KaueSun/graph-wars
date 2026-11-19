import { randomFromSeed, type Difficulty } from "../graph";
import type { StudyGraph } from "../study/types";
import { studyMission } from "../study/generator";
import { validateStudy } from "../study/validation";
import { distancesFrom, hamiltonCycle } from "../study/algorithms";
import { lesson, type Topic } from "./content";
import {
  adjacencyList,
  adjacencyMatrix,
  incidenceMatrix,
  articulations,
  bipartition,
  bridges,
  degrees,
  isTree,
  neighbors,
  parts,
  simple,
  walkType,
} from "./math";
import { traceAlgorithm } from "./trace";
export type QuestionType =
  | "choice"
  | "boolean"
  | "number"
  | "vertices"
  | "edges"
  | "matrix"
  | "list"
  | "path"
  | "partition";
export type Answer =
  string | number | string[] | Record<string, string | number>;
export const QUESTION_TYPE_LABELS = {
  choice: "Múltipla escolha",
  boolean: "Verdadeiro ou falso",
  number: "Resposta numérica",
  vertices: "Seleção de vértices",
  edges: "Construção com arestas",
  matrix: "Matriz",
  list: "Lista de adjacência",
  path: "Sequência de vértices",
  partition: "Agrupamento de componentes",
} satisfies Record<QuestionType, string>;
export type Question = {
  id: string;
  topic: Topic;
  difficulty: Difficulty;
  type: QuestionType;
  estimatedSeconds: number;
  prompt: string;
  graph: StudyGraph;
  choices?: string[];
  focus?: string;
  subset?: string[];
  sequence?: string[];
  matrixKind?: "adjacency" | "incidence";
  givenMatrix?: number[][];
};
export type Mark = {
  correct: boolean;
  message: string;
  explanation: string;
  expected: Answer;
};
export function question(
  topic: Topic,
  seed: string,
  difficulty: Difficulty = "beginner",
): Question {
  lesson(topic);
  const random = randomFromSeed(`edu-v1:${topic}:${seed}:${difficulty}`),
    level = { beginner: 0, intermediate: 1, advanced: 2 }[difficulty],
    n = 4 + level,
    ids = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
  let graph: StudyGraph = {
    nodes: ids.map((id, i) => ({
      id,
      x: 310 + 225 * Math.cos((Math.PI * 2 * i) / n),
      y: 190 + 130 * Math.sin((Math.PI * 2 * i) / n),
    })),
    edges: [],
    directed:
      topic === "directed"
        ? random() < 0.5
        : [
            "adjacency",
            "list",
            "incidence",
            "conversion",
            "bfs",
            "dfs",
            "dijkstra",
          ].includes(topic) &&
          level > 0 &&
          random() < 0.5,
    source: "A",
    target: ids.at(-1)!,
  };
  const add = (from: string, to: string, weight = 1) =>
    graph.edges.push({ id: `e${graph.edges.length}`, from, to, weight });
  for (let i = 1; i < n; i++)
    add(ids[Math.floor(random() * i)], ids[i], Math.floor(random() * 9));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (
        !graph.edges.some((e) => e.from === ids[i] && e.to === ids[j]) &&
        random() < 0.23
      )
        add(ids[i], ids[j], Math.floor(random() * 9));
  if (["complete", "regular", "bipartite", "tree"].includes(topic)) {
    graph.edges = [];
    const yes = random() < 0.5;
    if (topic === "complete")
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++)
          if (yes || !(i === 0 && j === 1)) add(ids[i], ids[j]);
    if (topic === "regular")
      for (let i = 0; i < n; i++)
        if (yes) add(ids[i], ids[(i + 1) % n]);
        else if (i > 0) add("A", ids[i]);
    if (topic === "bipartite") {
      for (let i = 1; i < n; i++) add(ids[i - 1], ids[i]);
      if (!yes) add("A", "C");
    }
    if (topic === "tree") {
      for (let i = 1; i < n; i++) add(ids[Math.floor(random() * i)], ids[i]);
      if (!yes) add(ids[0], ids[n - 1]);
    }
  }
  if (
    ["simple", "multiple"].includes(topic) ||
    (level === 2 &&
      [
        "degree",
        "handshake",
        "adjacency",
        "incidence",
        "list",
        "conversion",
      ].includes(topic))
  ) {
    if (random() < 0.7) add(graph.edges[0].from, graph.edges[0].to);
    if (random() < 0.65) add(ids[0], ids[0]);
  }
  if (
    [
      "components",
      "bridges",
      "articulation",
      "mst",
      "prim",
      "kruskal",
    ].includes(topic) &&
    level > 0 &&
    random() < 0.5
  )
    graph.edges = graph.edges.filter(
      (e) => e.from !== ids.at(-1) && e.to !== ids.at(-1),
    );
  if (graph.directed)
    graph.edges = graph.edges.map((e) =>
      random() < 0.5 ? { ...e, from: e.to, to: e.from } : e,
    );
  if (["bfs", "dfs", "dijkstra"].includes(topic)) {
    graph.source = ids[Math.floor(random() * n)];
    const destinations = ids.filter((id) => id !== graph.source);
    graph.target = destinations[Math.floor(random() * destinations.length)];
  }
  if (topic === "euler" || topic === "hamilton")
    graph = studyMission(
      topic === "euler" ? "euler" : "hamilton-cycle",
      seed,
      difficulty,
    ).graph;
  const q: Question = {
      id: `${topic}:${seed}`,
      topic,
      difficulty,
      graph,
      type: "number",
      estimatedSeconds: 60,
      prompt: "",
    },
    focus = ids[Math.floor(random() * n)];
  const booleans: Partial<Record<Topic, string>> = {
    simple: "Este grafo é simples na convenção da aula?",
    directed: "As ligações têm orientação?",
    complete: "Este é um grafo completo simples não direcionado?",
    regular: "Todos os vértices têm o mesmo grau?",
    bipartite:
      "É possível separar os vértices em dois grupos sem ligações internas a cada grupo?",
    tree: "Esta rede é uma árvore?",
  };
  if (booleans[topic])
    return {
      ...q,
      type: "boolean",
      choices: ["Verdadeiro", "Falso"],
      prompt: booleans[topic]!,
    };
  switch (topic) {
    case "vertices":
      return {
        ...q,
        type: "vertices",
        prompt: `Marque as extremidades da aresta ${graph.edges[0].id}. Selecione cada vértice uma vez.`,
      };
    case "order":
      return { ...q, prompt: "Qual é a ordem |V| deste grafo?" };
    case "size":
      return { ...q, prompt: "Qual é o tamanho |E| deste grafo?" };
    case "degree":
      return {
        ...q,
        focus,
        prompt: `Qual é o grau de ${focus}? Laços contam duas incidências.`,
      };
    case "handshake":
      return { ...q, prompt: "Qual é a soma dos graus de todos os vértices?" };
    case "neighbors":
      return {
        ...q,
        type: "vertices",
        focus,
        prompt: `Marque o conjunto de vizinhos de ${focus}.`,
      };
    case "multiple":
      return {
        ...q,
        type: "choice",
        prompt: "Qual é a classificação mais específica nesta convenção?",
        choices: ["Simples", "Multigrafo sem laços", "Pseudografo com laço"],
      };
    case "subgraph":
      return {
        ...q,
        type: "edges",
        subset: ids.slice(0, 3),
        estimatedSeconds: 90,
        prompt: "Selecione todas as arestas do subgrafo induzido por U.",
      };
    case "complement":
      return {
        ...q,
        type: "edges",
        estimatedSeconds: 120,
        prompt:
          "Construa o complemento: selecione exatamente os pares ausentes no grafo original (linhas roxas).",
      };
    case "adjacency":
    case "incidence":
      return {
        ...q,
        type: "matrix",
        matrixKind: topic,
        estimatedSeconds: 180,
        prompt:
          topic === "adjacency"
            ? "Preencha a matriz de adjacência respeitando orientação e multiplicidades."
            : "Preencha a incidência: colunas são IDs de arestas. No digrafo use −1 na origem e +1 no destino.",
      };
    case "list":
    case "conversion":
      return {
        ...q,
        type: "list",
        givenMatrix:
          topic === "conversion" ? adjacencyMatrix(graph) : undefined,
        estimatedSeconds: 150,
        prompt:
          topic === "list"
            ? "Escreva a lista de adjacência. Separe rótulos por espaço ou vírgula; a ordem é livre."
            : "Converta a matriz apresentada em lista de adjacência.",
      };
    case "walk": {
      graph.edges = [];
      add("A", "B");
      add("B", "C");
      add("C", "A");
      const options = [
        ["A", "B", "C"],
        ["A", "B", "A"],
        ["A", "B", "C", "A"],
        ["A", "B", "C", "A", "D"],
      ];
      return {
        ...q,
        graph,
        type: "choice",
        sequence: options[Math.floor(random() * options.length)],
        choices: ["inválido", "passeio", "trilha", "caminho", "ciclo"],
        prompt:
          "Qual é a classificação mais específica da sequência indicada? Se algum passo não existe, responda inválido.",
      };
    }
    case "components":
      return {
        ...q,
        type: "partition",
        estimatedSeconds: 120,
        prompt:
          "Pinte com a mesma cor exatamente os vértices da mesma componente. Os nomes das cores podem variar.",
      };
    case "bridges":
      return {
        ...q,
        type: "edges",
        estimatedSeconds: 120,
        prompt:
          "Selecione todas as pontes. Se não houver, confirme com a seleção vazia.",
      };
    case "articulation":
      return {
        ...q,
        type: "vertices",
        estimatedSeconds: 120,
        prompt:
          "Selecione todos os vértices de articulação. Se não houver, confirme vazio.",
      };
    case "euler":
    case "hamilton":
      return {
        ...q,
        type: "path",
        estimatedSeconds: 150,
        prompt:
          topic === "euler"
            ? `Partindo de ${graph.source}, percorra todas as arestas exatamente uma vez. Vértices podem repetir.`
            : `Visite todos os vértices uma vez e depois volte a ${graph.source}, formando um ciclo hamiltoniano.`,
      };
    case "spanning":
      return {
        ...q,
        type: "edges",
        estimatedSeconds: 120,
        prompt: "Selecione uma árvore geradora, sem exigir custo mínimo.",
      };
    case "mst":
    case "prim":
    case "kruskal":
      return {
        ...q,
        type: "edges",
        estimatedSeconds: 150,
        prompt: `Construa uma ${parts(graph).length === 1 ? "árvore" : "floresta"} geradora mínima. Soluções alternativas com o mesmo custo são aceitas.`,
      };
    case "bfs":
    case "dfs":
      return {
        ...q,
        type: "path",
        estimatedSeconds: 120,
        prompt: `Construa a ordem de descoberta de ${topic.toUpperCase()} a partir de ${graph.source}. Vizinhos em ordem lexicográfica; somente alcançáveis da origem.`,
      };
    case "dijkstra":
      return {
        ...q,
        estimatedSeconds: 150,
        prompt: `Qual é a distância mínima de ${graph.source} até ${graph.target}? Use ∞ se não houver caminho.`,
      };
    default:
      throw new Error("Assunto sem exercício.");
  }
}
const numeric = (v: unknown) =>
  typeof v === "number"
    ? v
    : typeof v === "string" &&
        ["∞", "inf", "infinito"].includes(v.trim().toLowerCase())
      ? Infinity
      : typeof v === "string" && v.trim()
        ? Number(v)
        : NaN;
const equalSet = (a: unknown, b: string[]) =>
  Array.isArray(a) &&
  a.every((v) => typeof v === "string") &&
  a.length === new Set(a).size &&
  a.length === b.length &&
  b.every((v) => a.includes(v));
export function grade(q: Question, answer: unknown): Mark {
  const g = q.graph,
    t = q.topic;
  let expected: Answer = "",
    correct = false,
    explanation = "";
  const yn = (v: boolean) => (v ? "Verdadeiro" : "Falso");
  switch (t) {
    case "vertices":
      expected = [...new Set([g.edges[0].from, g.edges[0].to])];
      explanation = `A aresta ${g.edges[0].id} liga ${g.edges[0].from} a ${g.edges[0].to}. Essas são suas extremidades.`;
      break;
    case "order":
      expected = g.nodes.length;
      explanation = `Conte cada vértice uma vez: ${g.nodes.map((n) => n.id).join(", ")}. Assim, |V| = ${g.nodes.length}.`;
      break;
    case "size":
      expected = g.edges.length;
      explanation = `Há ${g.edges.length} ligações identificadas: ${g.edges.map((e) => e.id).join(", ") || "nenhuma"}. Arestas paralelas são contadas separadamente.`;
      break;
    case "degree":
      expected = degrees(g, q.focus!).total;
      explanation = `Em ${q.focus}, incidências: ${g.edges
        .filter((e) => e.from === q.focus || e.to === q.focus)
        .map((e) => `${e.id} contribui ${e.from === e.to ? 2 : 1}`)
        .join("; ")}. Total ${expected}.`;
      break;
    case "handshake":
      expected = g.nodes.reduce((s, n) => s + degrees(g, n.id).total, 0);
      explanation = `Há ${g.edges.length} arestas, cada uma com duas incidências: 2 × ${g.edges.length} = ${expected}.`;
      break;
    case "neighbors":
      expected = neighbors(g, q.focus!);
      explanation = `Os vizinhos distintos de ${q.focus} são {${(expected as string[]).join(", ")}}. Repetir uma ligação não cria outro vizinho.`;
      break;
    case "simple":
      expected = yn(simple(g));
      break;
    case "multiple":
      expected = g.edges.some((e) => e.from === e.to)
        ? "Pseudografo com laço"
        : simple(g)
          ? "Simples"
          : "Multigrafo sem laços";
      break;
    case "directed":
      expected = yn(g.directed);
      break;
    case "complete":
      expected = yn(
        !g.directed &&
          simple(g) &&
          g.edges.length === (g.nodes.length * (g.nodes.length - 1)) / 2,
      );
      break;
    case "regular":
      expected = yn(
        new Set(g.nodes.map((n) => degrees(g, n.id).total)).size === 1,
      );
      explanation = `Graus: ${g.nodes.map((n) => `${n.id}=${degrees(g, n.id).total}`).join(", ")}. Regularidade exige que todos sejam iguais.`;
      break;
    case "bipartite":
      expected = yn(bipartition(g) !== null);
      break;
    case "subgraph":
      expected = g.edges
        .filter((e) => q.subset!.includes(e.from) && q.subset!.includes(e.to))
        .map((e) => e.id);
      break;
    case "complement":
      expected = g.nodes.flatMap((u, i) =>
        g.nodes
          .slice(i + 1)
          .filter(
            (v) =>
              !g.edges.some(
                (e) =>
                  [e.from, e.to].includes(u.id) &&
                  [e.from, e.to].includes(v.id),
              ),
          )
          .map((v) => `${u.id}:${v.id}`),
      );
      break;
    case "walk":
      expected = walkType(g, q.sequence!);
      break;
    case "bridges":
      expected = bridges(g);
      break;
    case "articulation":
      expected = articulations(g);
      break;
    case "tree":
      expected = yn(isTree(g));
      explanation = `Esta rede tem ${g.nodes.length} vértices, ${g.edges.length} arestas e ${parts(g).length} componente(s). Uma árvore simples não direcionada é conexa e tem n−1 arestas; essas condições juntas excluem ciclos.`;
      break;
    case "dijkstra": {
      const d = distancesFrom(g);
      expected = Number.isFinite(d[g.target]) ? d[g.target] : "∞";
      explanation = `Distâncias mínimas: ${Object.entries(d)
        .map(([id, d]) => `${id}=${Number.isFinite(d) ? d : "∞"}`)
        .join(" · ")}. Origem ${g.source}; destino ${g.target}.`;
      break;
    }
  }
  const object =
    answer && typeof answer === "object" && !Array.isArray(answer)
      ? (answer as Record<string, unknown>)
      : {};
  if (q.type === "number") correct = numeric(answer) === numeric(expected);
  if (q.type === "choice" || q.type === "boolean")
    correct = answer === expected;
  if (q.type === "vertices" || q.type === "edges")
    correct = equalSet(answer, expected as string[]);
  if (q.type === "matrix") {
    const matrix =
        q.matrixKind === "incidence" ? incidenceMatrix(g) : adjacencyMatrix(g),
      cols =
        q.matrixKind === "incidence"
          ? g.edges.map((e) => e.id)
          : g.nodes.map((n) => n.id);
    expected = Object.fromEntries(
      g.nodes.flatMap((n, i) =>
        cols.map((c, j) => [`${n.id}:${c}`, matrix[i][j]]),
      ),
    );
    correct = Object.entries(expected).every(
      ([key, value]) => numeric(object[key]) === value,
    );
  }
  if (q.type === "list") {
    const lists = adjacencyList(g);
    expected = Object.fromEntries(
      Object.entries(lists).map(([id, v]) => [id, v.join(", ")]),
    );
    correct = g.nodes.every(
      (n) =>
        typeof object[n.id] === "string" &&
        String(object[n.id])
          .trim()
          .split(/[\s,;]+/)
          .filter(Boolean)
          .sort()
          .join(",") === lists[n.id].slice().sort().join(","),
    );
  }
  if (q.type === "partition") {
    const groups = parts(g);
    expected = Object.fromEntries(
      groups.flatMap((part, i) => part.map((id) => [id, i + 1])),
    );
    correct =
      g.nodes.every((n) => Number.isInteger(numeric(object[n.id]))) &&
      groups.every((part) =>
        part.every((id) => numeric(object[id]) === numeric(object[part[0]])),
      ) &&
      new Set(groups.map((part) => numeric(object[part[0]]))).size ===
        groups.length;
  }
  if (["mst", "spanning", "prim", "kruskal"].includes(t)) {
    const selected = Array.isArray(answer) ? answer : [],
      edges = g.edges.filter((e) => selected.includes(e.id)),
      count = parts(g).length,
      ref = traceAlgorithm(g, "kruskal").at(-1)!;
    expected = ref.selected;
    const forest =
      equalSet(
        selected,
        edges.map((e) => e.id),
      ) &&
      edges.length === g.nodes.length - count &&
      parts({ ...g, edges }).length === count;
    correct =
      forest &&
      (t === "spanning" ||
        edges.reduce((s, e) => s + e.weight, 0) === ref.cost);
    explanation = `Uma floresta geradora tem n−c = ${g.nodes.length - count} arestas sem ciclos e cobre as ${count} componente(s). ${t !== "spanning" ? `O menor custo é ${ref.cost}.` : ""}`;
  }
  if (t === "bfs" || t === "dfs") {
    expected = traceAlgorithm(g, t, g.source, false).at(-1)!.order;
    correct =
      Array.isArray(answer) &&
      answer.join(",") === (expected as string[]).join(",");
  }
  if (t === "euler" || t === "hamilton") {
    const m = studyMission(
      t === "euler" ? "euler" : "hamilton-cycle",
      "unused",
      q.difficulty,
    );
    m.graph = g;
    correct = Array.isArray(answer) && validateStudy(m, { path: answer }).valid;
    if (t === "hamilton") expected = hamiltonCycle(g);
    else {
      const used = new Set<string>(),
        stack = [g.source],
        route: string[] = [];
      while (stack.length) {
        const u = stack.at(-1)!,
          e = g.edges.find(
            (e) => !used.has(e.id) && (e.from === u || e.to === u),
          );
        if (e) {
          used.add(e.id);
          stack.push(e.from === u ? e.to : e.from);
        } else route.push(stack.pop()!);
      }
      expected = route.reverse();
    }
  }
  if (!explanation)
    explanation = `${lesson(t).definition} ${lesson(t).summary}`;
  let message = correct
    ? "Construção correta."
    : "Revise sua construção e as condições do enunciado.";
  if (!correct && q.type === "number") message = lesson(t).hints[1];
  if (!correct && q.type === "path") message = lesson(t).hints[1];
  if (!correct && q.type === "matrix") {
    const first = Object.entries(expected as Record<string, number>).find(
      ([k, v]) => numeric(object[k]) !== v,
    );
    message = `Revise a célula ${first?.[0].replace(":", " → ")}. Linhas e colunas têm papéis diferentes.`;
  }
  return { correct, message, explanation, expected };
}
