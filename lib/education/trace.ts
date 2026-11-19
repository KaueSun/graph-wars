import type { StudyGraph } from "../study/types";
import { validateGraph } from "./math";
export type Algorithm = "bfs" | "dfs" | "dijkstra" | "prim" | "kruskal";
export type TraceStep = {
  message: string;
  discovered: string[];
  processed: string[];
  frontier: string[];
  order: string[];
  selected: string[];
  examined: string[];
  distances: Record<string, number>;
  parents: Record<string, string>;
  cost: number;
  components: Record<string, string>;
  current?: string;
  result?: string[];
};
export function traceAlgorithm(
  g: StudyGraph,
  algorithm: Algorithm,
  start = g.source,
  coverAll = true,
): TraceStep[] {
  validateGraph(g);
  if (!g.nodes.some((n) => n.id === start))
    throw new Error("Escolha uma origem existente.");
  if (["prim", "kruskal"].includes(algorithm) && g.directed)
    throw new Error(
      "Prim e Kruskal aqui exigem grafo não direcionado. Remover setas muda o problema.",
    );
  if (algorithm === "dijkstra" && g.edges.some((e) => e.weight < 0))
    throw new Error(
      "Dijkstra exige pesos não negativos: uma aresta negativa pode melhorar uma distância já fixada.",
    );
  const ids = g.nodes.map((n) => n.id).sort(),
    steps: TraceStep[] = [],
    state: TraceStep = {
      message: "",
      discovered: [],
      processed: [],
      frontier: [],
      order: [],
      selected: [],
      examined: [],
      distances: {},
      parents: {},
      cost: 0,
      components: Object.fromEntries(ids.map((id) => [id, id])),
    };
  const emit = (message: string) => {
    if (algorithm === "dijkstra")
      state.frontier = ids
        .filter(
          (id) =>
            Number.isFinite(state.distances[id]) &&
            !state.processed.includes(id),
        )
        .sort(
          (a, b) =>
            state.distances[a] - state.distances[b] || a.localeCompare(b),
        );
    if (algorithm === "prim")
      state.frontier = g.edges
        .filter(
          (e) =>
            state.discovered.includes(e.from) !==
            state.discovered.includes(e.to),
        )
        .sort((a, b) => a.weight - b.weight || a.id.localeCompare(b.id))
        .map((e) => e.id);
    state.message = message;
    steps.push(structuredClone(state));
  };
  const adjacent = (id: string) =>
    g.edges
      .flatMap((e) =>
        e.from === id
          ? [{ id: e.to, edge: e }]
          : !g.directed && e.to === id
            ? [{ id: e.from, edge: e }]
            : [],
      )
      .sort(
        (a, b) =>
          a.id.localeCompare(b.id) || a.edge.id.localeCompare(b.edge.id),
      );
  const roots = [start, ...ids.filter((id) => id !== start)];
  emit(
    `Preparação de ${algorithm.toUpperCase()}. Empates usam rótulos e IDs de aresta em ordem lexicográfica.`,
  );
  if (algorithm === "bfs") {
    for (const root of roots) {
      if (state.discovered.includes(root) || (root !== start && !coverAll))
        continue;
      state.discovered.push(root);
      state.frontier.push(root);
      emit(
        `Descobrimos ${root}; ele entra no fim da fila${root !== start ? " como uma nova raiz da floresta de busca" : ""}.`,
      );
      while (state.frontier.length) {
        const u = state.frontier.shift()!;
        state.current = u;
        state.order.push(u);
        emit(`Visitamos ${u} porque é o próximo elemento da fila.`);
        for (const n of adjacent(u)) {
          state.examined = [n.edge.id];
          emit(`Analisamos ${u} → ${n.id}.`);
          if (!state.discovered.includes(n.id)) {
            state.discovered.push(n.id);
            state.frontier.push(n.id);
            state.selected.push(n.edge.id);
            state.parents[n.id] = u;
            emit(`${n.id} foi descoberto por ${u} e entra no fim da fila.`);
          }
        }
        state.processed.push(u);
        emit(
          `Todos os vizinhos de ${u} foram analisados; ${u} está processado.`,
        );
      }
    }
  } else if (algorithm === "dfs") {
    const visit = (u: string) => {
      state.current = u;
      state.discovered.push(u);
      state.frontier.push(u);
      state.order.push(u);
      emit(
        `Entramos em ${u}. A pilha mostra a recursão, com o topo à direita.`,
      );
      for (const n of adjacent(u)) {
        state.current = u;
        state.examined = [n.edge.id];
        emit(`Analisamos ${u} → ${n.id}.`);
        if (!state.discovered.includes(n.id)) {
          state.selected.push(n.edge.id);
          state.parents[n.id] = u;
          visit(n.id);
        }
      }
      state.frontier.pop();
      state.processed.push(u);
      state.current = state.frontier.at(-1);
      emit(
        `Concluímos ${u} e retornamos ${state.current ? `a ${state.current}` : "ao nível anterior; a pilha está vazia"}.`,
      );
    };
    for (const root of roots)
      if (!state.discovered.includes(root) && (root === start || coverAll))
        visit(root);
  } else if (algorithm === "dijkstra") {
    state.distances = Object.fromEntries(
      ids.map((id) => [id, id === start ? 0 : Infinity]),
    );
    state.discovered = [start];
    emit(`A origem ${start} recebe distância 0; as demais começam em ∞.`);
    while (state.processed.length < ids.length) {
      const u = ids
        .filter((id) => !state.processed.includes(id))
        .sort(
          (a, b) =>
            state.distances[a] - state.distances[b] || a.localeCompare(b),
        )[0];
      if (!Number.isFinite(state.distances[u])) break;
      state.current = u;
      state.processed.push(u);
      state.order.push(u);
      emit(`Fixamos ${u}, menor distância provisória: ${state.distances[u]}.`);
      for (const n of adjacent(u)) {
        state.examined = [n.edge.id];
        const candidate = state.distances[u] + n.edge.weight,
          old = state.distances[n.id];
        if (!state.processed.includes(n.id) && candidate < old) {
          state.distances[n.id] = candidate;
          state.parents[n.id] = u;
          if (!state.discovered.includes(n.id)) state.discovered.push(n.id);
          state.selected = state.selected.filter(
            (id) =>
              !g.edges.some(
                (e) =>
                  e.id === id &&
                  (e.to === n.id || (!g.directed && e.from === n.id)),
              ),
          );
          state.selected.push(n.edge.id);
          emit(
            `Relaxamos ${u} → ${n.id}: min(${Number.isFinite(old) ? old : "∞"}, ${state.distances[u]} + ${n.edge.weight}) = ${candidate}.`,
          );
        } else
          emit(
            `A passagem por ${u} custa ${candidate}; d(${n.id}) = ${Number.isFinite(old) ? old : "∞"} não melhora.`,
          );
      }
    }
    const path: string[] = [];
    let at = g.target;
    const seen = new Set<string>();
    while (at !== start && state.parents[at] && !seen.has(at)) {
      seen.add(at);
      const p = state.parents[at],
        e = adjacent(p).find(
          (n) =>
            n.id === at &&
            state.distances[p] + n.edge.weight === state.distances[at],
        );
      if (!e) break;
      path.unshift(e.edge.id);
      at = p;
    }
    state.result = at === start ? path : [];
    emit(
      `Distâncias finais a partir de ${start}. ${ids.filter((id) => !Number.isFinite(state.distances[id])).join(", ") || "Nenhum vértice"} permanece inalcançável. Caminho até ${g.target}: ${Number.isFinite(state.distances[g.target]) ? state.distances[g.target] : "não existe"}.`,
    );
    return steps;
  } else {
    const edgeOrder = [...g.edges].sort(
        (a, b) => a.weight - b.weight || a.id.localeCompare(b.id),
      ),
      find = (id: string): string =>
        state.components[id] === id ? id : find(state.components[id]);
    if (algorithm === "prim") {
      for (const root of roots) {
        if (state.discovered.includes(root)) continue;
        state.discovered.push(root);
        state.processed.push(root);
        state.order.push(root);
        emit(
          `Iniciamos uma árvore em ${root}${root !== start ? ": não há ligação com a árvore anterior" : ""}.`,
        );
        while (true) {
          const edge = edgeOrder.find(
            (e) =>
              state.discovered.includes(e.from) !==
              state.discovered.includes(e.to),
          );
          if (!edge) break;
          state.examined = [edge.id];
          emit(
            `A menor aresta que cruza a fronteira é ${edge.from}–${edge.to}, peso ${edge.weight}.`,
          );
          const next = state.discovered.includes(edge.from)
            ? edge.to
            : edge.from;
          state.current = next;
          state.discovered.push(next);
          state.processed.push(next);
          state.order.push(next);
          state.selected.push(edge.id);
          state.cost += edge.weight;
          emit(`Incorporamos ${next}; custo acumulado ${state.cost}.`);
        }
      }
    } else {
      state.frontier = edgeOrder.map((e) => e.id);
      emit(
        "Ordenamos as arestas por peso e, em empate, por ID. Cada vértice começa em uma componente.",
      );
      for (const e of edgeOrder) {
        state.examined = [e.id];
        state.frontier.shift();
        const a = find(e.from),
          b = find(e.to);
        emit(
          `Testamos ${e.from}–${e.to}, peso ${e.weight}; componentes ${a} e ${b}.`,
        );
        if (a === b) {
          emit(
            "Rejeitamos: as pontas já estão na mesma componente; essa aresta fecharia um ciclo.",
          );
          continue;
        }
        state.components[b] = a;
        for (const id of ids) state.components[id] = find(id);
        state.selected.push(e.id);
        state.cost += e.weight;
        state.discovered = [...new Set([...state.discovered, e.from, e.to])];
        emit(
          `Unimos componentes e selecionamos a aresta. Custo acumulado ${state.cost}.`,
        );
      }
      state.processed = [...ids];
    }
    const count = ids.length - state.selected.length;
    state.result = [...state.selected];
    emit(
      `${count === 1 ? "Árvore geradora mínima" : "Floresta geradora mínima"}: ${count} componente(s), ${state.selected.length} arestas e custo ${state.cost}. Um grafo desconexo não possui árvore que alcance todos os vértices.`,
    );
    return steps;
  }
  state.examined = [];
  state.current = undefined;
  state.result = [...state.selected];
  emit(
    `Busca concluída: ordem ${state.order.join(" → ")}. ${ids.filter((id) => !state.discovered.includes(id)).length} vértice(s) não explorado(s). As arestas selecionadas formam a árvore ou floresta de busca, não necessariamente uma árvore de custo mínimo.`,
  );
  return steps;
}
