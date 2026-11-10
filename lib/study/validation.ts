import { validateTree } from "../graph";
import {
  adjacent,
  components,
  cutCapacity,
  edgeSetEqual,
  flowValue,
  minimumColors,
  reachable,
  stronglyConnected,
  undirected,
  validCycle,
  validFlow,
} from "./algorithms";
import type { StudyMission, Check } from "./types";
export type StudyAnswer = {
  path?: string[];
  selected?: string[];
  colors?: Record<string, number>;
  matrix?: Record<string, boolean>;
  degrees?: Record<string, { in: number; out: number }>;
  flow?: Record<string, number>;
  cut?: string[];
};
export function validateStudy(m: StudyMission, a: StudyAnswer): Check {
  const g = m.graph,
    path = a.path ?? [],
    selected = a.selected ?? [],
    colors = a.colors ?? {},
    fail = (message: string) => ({ valid: false, message }),
    ok = (message: string) => ({ valid: true, message });
  if (m.kind === "vertex-color" || m.kind === "edge-color") {
    const ids =
      m.kind === "edge-color"
        ? g.edges.map((e) => e.id)
        : g.nodes.map((n) => n.id);
    if (
      ids.some(
        (id) =>
          !Number.isInteger(colors[id]) || colors[id] < 0 || colors[id] > 7,
      )
    )
      return fail("Pinte todos os elementos antes de confirmar.");
    if (m.kind === "vertex-color") {
      const conflict = g.edges.find((e) => colors[e.from] === colors[e.to]);
      if (conflict)
        return fail(
          `${conflict.from} e ${conflict.to} são vizinhos e têm a mesma cor.`,
        );
    } else
      for (let i = 0; i < g.edges.length; i++)
        for (const edge of g.edges.slice(i + 1))
          if (
            colors[g.edges[i].id] === colors[edge.id] &&
            [g.edges[i].from, g.edges[i].to].some(
              (id) => id === edge.from || id === edge.to,
            )
          )
            return fail(
              `As arestas ${g.edges[i].from}–${g.edges[i].to} e ${edge.from}–${edge.to} compartilham uma extremidade e uma cor.`,
            );
    const used = new Set(ids.map((id) => colors[id])).size,
      optimum = minimumColors(g, m.kind === "edge-color").count;
    return used === optimum
      ? ok(`Sem conflitos e com o mínimo: ${used} cores.`)
      : fail(
          `A coloração é própria, mas usa ${used} cores. O mínimo deste desafio é ${optimum}; tente reutilizar cores.`,
        );
  }
  if (m.kind === "degrees") {
    for (const n of g.nodes) {
      const row = a.degrees?.[n.id],
        incoming = g.edges.filter((e) => e.to === n.id).length,
        outgoing = g.edges.filter((e) => e.from === n.id).length;
      if (!row || row.in !== incoming || row.out !== outgoing)
        return fail(
          `Revise ${n.id}: conte separadamente as setas que entram e as que saem.`,
        );
    }
    return ok(
      `Graus corretos. Cada soma de graus de entrada ou de saída é ${g.edges.length}.`,
    );
  }
  if (m.kind === "scc") {
    if (g.nodes.some((n) => !Number.isInteger(colors[n.id])))
      return fail("Dê uma cor a cada vértice.");
    const groups = stronglyConnected(g);
    for (const group of groups)
      if (new Set(group.map((id) => colors[id])).size !== 1)
        return fail(
          `${group.join(", ")} têm caminhos de ida e volta e precisam da mesma cor.`,
        );
    if (new Set(groups.map((group) => colors[group[0]])).size !== groups.length)
      return fail(
        "Componentes fortes diferentes precisam de cores diferentes. Uma ligação só de ida não une componentes.",
      );
    return ok(
      `${groups.length} componentes fortes identificadas. A volta importa tanto quanto a ida.`,
    );
  }
  if (m.kind === "reachability")
    return edgeSetEqual(selected, reachable(g, g.source))
      ? ok("Todas as estações alcançáveis foram identificadas.")
      : fail(
          "Revise o alcance seguindo somente as setas a partir da origem; inclua a própria origem.",
        );
  if (m.kind === "directed-path") {
    if (path[0] !== g.source || path.at(-1) !== g.target)
      return fail(`Comece em ${g.source} e termine em ${g.target}.`);
    if (
      new Set(path).size !== path.length ||
      path
        .slice(1)
        .some((id, i) => !adjacent(g, path[i]).some((n) => n.id === id))
    )
      return fail(
        "Seu caminho precisa seguir as setas e não repetir vértices.",
      );
    return ok("Destino alcançado seguindo a orientação de todos os arcos.");
  }
  if (m.kind === "hamilton-cycle")
    return validCycle(g, path) && path.length === g.nodes.length + 1
      ? ok(
          "Ciclo hamiltoniano completo: todos os vértices, uma visita, retorno à origem.",
        )
      : fail(
          "Visite todos os vértices exatamente uma vez e depois feche na origem. Um subciclo próprio não basta.",
        );
  if (m.kind === "hamilton-cut") {
    if (
      !selected.length ||
      selected.length === g.nodes.length ||
      new Set(selected).size !== selected.length ||
      selected.some((id) => !g.nodes.some((n) => n.id === id))
    )
      return fail(
        "Escolha um conjunto S não vazio, deixando vértices no grafo.",
      );
    const count = components(g, selected).length;
    return count > selected.length
      ? ok(
          `Certificado: retirar ${selected.length} vértice(s) deixa ${count} componentes. Como ${count} > ${selected.length}, não há ciclo hamiltoniano.`,
        )
      : fail(
          `A remoção deixa ${count} componente(s), mas |S| = ${selected.length}. Esse conjunto não prova impossibilidade.`,
        );
  }
  if (m.kind === "adjacency") {
    for (const u of g.nodes)
      for (const v of g.nodes) {
        const expected = g.edges.some(
          (e) =>
            (e.from === u.id && e.to === v.id) ||
            (!g.directed && e.from === v.id && e.to === u.id),
        );
        if (Boolean(a.matrix?.[`${u.id}:${v.id}`]) !== expected)
          return fail(
            `Revise a célula da linha ${u.id}, coluna ${v.id}. Linha é origem e coluna é destino.`,
          );
      }
    return ok("Matriz e desenho representam a mesma rede.");
  }
  if (m.kind === "complement") {
    const expected: string[] = [];
    g.nodes.forEach((u, i) =>
      g.nodes.slice(i + 1).forEach((v) => {
        if (
          !g.edges.some(
            (e) =>
              (e.from === u.id && e.to === v.id) ||
              (e.from === v.id && e.to === u.id),
          )
        )
          expected.push(`${u.id}:${v.id}`);
      }),
    );
    return edgeSetEqual(selected, expected)
      ? ok("Complemento construído: todos os pares ausentes, e só eles.")
      : fail(
          "Compare cada par: uma aresta aparece no complemento se e somente se não aparece no original.",
        );
  }
  if (m.kind === "induced") {
    const expected = g.edges
      .filter((e) => m.subset!.includes(e.from) && m.subset!.includes(e.to))
      .map((e) => e.id);
    return edgeSetEqual(selected, expected)
      ? ok(
          "Subgrafo induzido correto: nenhuma aresta interna ao conjunto ficou de fora.",
        )
      : fail(
          "Inclua todas as arestas com as duas pontas em U e exclua as demais.",
        );
  }
  if (m.kind === "tree") {
    const result = validateTree(undirected(g), selected);
    return { valid: result.valid, message: result.message };
  }
  if (m.kind === "euler") {
    if (path[0] !== g.source) return fail(`Comece em ${g.source}.`);
    const used: string[] = [];
    for (let i = 1; i < path.length; i++) {
      const edge = adjacent(g, path[i - 1]).find((n) => n.id === path[i])?.edge;
      if (!edge) return fail("Uma das ligações não existe.");
      used.push(edge.id);
    }
    return used.length === g.edges.length && new Set(used).size === used.length
      ? ok("Todas as arestas foram percorridas uma única vez.")
      : fail(
          "Percorra todas as arestas exatamente uma vez. Vértices podem se repetir.",
        );
  }
  if (m.kind === "flow") {
    const flow = a.flow ?? {},
      side = a.cut ?? [];
    if (!validFlow(g, flow))
      return fail(
        "Revise limites e conservação: nos vértices internos, entrada deve igualar saída.",
      );
    if (
      !side.includes(g.source) ||
      side.includes(g.target) ||
      side.some((id) => !g.nodes.some((n) => n.id === id))
    )
      return fail("O lado S do corte deve conter s e não pode conter t.");
    const value = flowValue(g, flow),
      capacity = cutCapacity(g, side);
    return value === capacity
      ? ok(
          `Fluxo ${value} = capacidade do corte ${capacity}. Isso certifica o máximo.`,
        )
      : fail(
          `O fluxo vale ${value}, mas o corte vale ${capacity}. Ainda falta aumentar o fluxo ou escolher o corte que o certifica.`,
        );
  }
  return fail("Complete as etapas interativas para concluir a missão.");
}
