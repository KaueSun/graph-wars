"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Lightbulb, RotateCcw, Undo2 } from "lucide-react";
import { cardFor } from "@/lib/study/catalog";
import {
  adjacent,
  augment,
  augmentingPath,
  components,
  cutCapacity,
  dijkstraCandidates,
  displayDistance,
  flowValue,
  greedyColors,
  initialDijkstra,
  minimumColors,
  numericAnswer,
  relaxation,
  residualArcs,
  searchStep,
  topologicalChoices,
  validCycle,
} from "@/lib/study/algorithms";
import { validateStudy } from "@/lib/study/validation";
import type {
  Check as StudyCheck,
  StudyMission as Mission,
} from "@/lib/study/types";
import type { StudyProof } from "@/lib/study/proof";
import StudyBoard, { STUDY_PALETTE, type BoardEdge } from "./StudyBoard";

export type StudyCompletion = {
  message: string;
  mistakes: number;
  hints: number;
  seconds: number;
  proof: StudyProof;
};
type Props = {
  mission: Mission;
  exam: boolean;
  done: boolean;
  onComplete: (result: StudyCompletion) => void;
  onExit: () => void;
  onHint?: () => Promise<void>;
  onMistake?: () => void;
};

export default function StudyMission({
  mission: m,
  exam,
  done,
  onComplete,
  onExit,
  onHint,
  onMistake,
}: Props) {
  const g = m.graph,
    card = cardFor(m.id),
    kind = m.kind;
  const started = useRef(Date.now()),
    finished = useRef(false);
  const [mistakes, setMistakes] = useState(0),
    [hint, setHint] = useState(false);
  const [feedback, setFeedback] = useState<StudyCheck | null>(null);
  const [path, setPath] = useState<string[]>(
      kind === "topological" ? [] : [g.source],
    ),
    [selected, setSelected] = useState<string[]>([]);
  const [colors, setColors] = useState<Record<string, number>>({}),
    [brush, setBrush] = useState(0),
    [order, setOrder] = useState<string[]>([]);
  const [dijkstra, setDijkstra] = useState(() => initialDijkstra(g)),
    [draft, setDraft] = useState<Record<string, string>>({});
  const [matrix, setMatrix] = useState<Record<string, boolean>>({}),
    [counts, setCounts] = useState<Record<string, { in: string; out: string }>>(
      {},
    ),
    [focus, setFocus] = useState(g.source);
  const [flow, setFlow] = useState<Record<string, number>>(m.initialFlow ?? {}),
    [arcPath, setArcPath] = useState<string[]>([]),
    [amount, setAmount] = useState("");
  const [frontier, setFrontier] = useState([
    { id: g.source, parent: null as string | null },
  ]);
  const residual = residualArcs(g, flow),
    canAugment = augmentingPath(g, flow).length > 0;
  const isCycleTask =
    kind === "topological" &&
    order.length < g.nodes.length &&
    !topologicalChoices(g, order).length;
  const optimum = useMemo(
    () =>
      ["vertex-color", "edge-color", "greedy"].includes(kind)
        ? minimumColors(g, kind === "edge-color").count
        : 0,
    [g, kind],
  );
  const toggle = (id: string) =>
    setSelected((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
    );

  function wrong(message: string) {
    if (done || finished.current) return;
    setMistakes((n) => n + 1);
    onMistake?.();
    setFeedback({ valid: false, message });
  }
  function complete(message: string, override: StudyProof = {}) {
    if (finished.current || done) return;
    finished.current = true;
    setFeedback({ valid: true, message });
    onComplete({
      message,
      mistakes,
      hints: Number(hint),
      seconds: Math.round((Date.now() - started.current) / 1000),
      proof: {
        path,
        selected,
        colors,
        matrix,
        flow,
        cut: selected,
        order,
        distances: dijkstra.distances,
        degrees: Object.fromEntries(
          g.nodes.map((n) => [
            n.id,
            { in: Number(counts[n.id]?.in), out: Number(counts[n.id]?.out) },
          ]),
        ),
        ...override,
      },
    });
  }
  function checked(result: StudyCheck) {
    if (result.valid) complete(result.message);
    else wrong(result.message);
  }
  function addResidual(id: string) {
    if (done) return;
    const arc = residual.find((a) => a.id === id),
      last = arcPath.length
        ? residual.find((a) => a.id === arcPath.at(-1))!.to
        : g.source;
    const seen = [
      g.source,
      ...arcPath.map((id) => residual.find((a) => a.id === id)!.to),
    ];
    if (!arc || arc.from !== last || seen.includes(arc.to)) {
      wrong(
        `Continue de ${last} seguindo uma seta residual, sem repetir estações.`,
      );
      return;
    }
    setArcPath([...arcPath, id]);
    setFeedback(null);
  }
  function nodeClick(id: string) {
    if (done) return;
    setFeedback(null);
    if (kind === "dijkstra") {
      if (dijkstra.current) {
        wrong(
          "Antes de escolher outra estação, confirme o relaxamento da estação atual.",
        );
        return;
      }
      if (!dijkstraCandidates(g, dijkstra).includes(id)) {
        wrong(
          "Escolha a menor distância finita entre os vértices ainda não fixados. Empates são permitidos.",
        );
        return;
      }
      setDijkstra({
        ...dijkstra,
        current: id,
        settled: [...dijkstra.settled, id],
      });
      setDraft({});
      return;
    }
    if (kind === "topological") {
      if (!isCycleTask) {
        if (!topologicalChoices(g, order).includes(id)) {
          wrong(
            "Esse vértice ainda recebe uma seta de uma estação não removida. Escolha uma fonte no grafo restante.",
          );
          return;
        }
        const next = [...order, id];
        setOrder(next);
        if (next.length === g.nodes.length)
          complete(
            "Ordem válida: todo arco vai de uma estação anterior para uma posterior. Mais de uma ordem pode estar correta.",
            { order: next },
          );
        return;
      }
      if (order.includes(id)) {
        wrong(
          "O certificado deve usar somente os vértices que permaneceram no grafo.",
        );
        return;
      }
      if (!path.length) {
        setPath([id]);
        return;
      }
      if (!adjacent(g, path.at(-1)!).some((n) => n.id === id)) {
        wrong("O próximo passo precisa seguir uma seta do ciclo.");
        return;
      }
      if (path.includes(id) && id !== path[0]) {
        wrong("Feche o ciclo na primeira estação escolhida.");
        return;
      }
      setPath([...path, id]);
      return;
    }
    if (kind === "greedy") {
      if (order.includes(id)) return;
      const next = [...order, id];
      setOrder(next);
      setColors(greedyColors(g, next));
      return;
    }
    if (kind === "bfs" || kind === "dfs") {
      if (frontier[0]?.id !== id) {
        wrong(
          `Use ${kind === "dfs" ? "o topo da pilha" : "o início da fila"}. A fronteira mostra a próxima estação à esquerda.`,
        );
        return;
      }
      const next = searchStep(g, order, frontier, kind === "dfs");
      setOrder([...order, id]);
      setFrontier(next);
      if (!next.length)
        complete(
          `${kind.toUpperCase()} concluída. ${kind === "bfs" ? "A fila explorou o grafo por camadas." : "A pilha aprofundou cada ramo antes de voltar."}`,
          { order: [...order, id] },
        );
      return;
    }
    if (kind === "vertex-color" || kind === "scc") {
      setColors({ ...colors, [id]: brush });
      return;
    }
    if (kind === "degrees") {
      setFocus(id);
      return;
    }
    if (
      ["reachability", "hamilton-cut"].includes(kind) ||
      (kind === "flow" && !canAugment)
    ) {
      toggle(id);
      return;
    }
    if (kind === "flow") {
      const last = arcPath.length
          ? residual.find((a) => a.id === arcPath.at(-1))!.to
          : g.source,
        arc = residual.find((a) => a.from === last && a.to === id);
      if (arc) addResidual(arc.id);
      else wrong(`Não há arco residual disponível de ${last} para ${id}.`);
      return;
    }
    if (["directed-path", "hamilton-cycle", "euler"].includes(kind)) {
      if (id === path.at(-1)) return;
      if (!adjacent(g, path.at(-1)!).some((n) => n.id === id)) {
        wrong("Não existe uma ligação permitida nesse sentido.");
        return;
      }
      if (kind === "directed-path" && path.includes(id)) {
        wrong(
          "Neste caminho simples, cada estação só pode ser visitada uma vez.",
        );
        return;
      }
      if (
        kind === "hamilton-cycle" &&
        path.includes(id) &&
        !(id === g.source && path.length === g.nodes.length)
      ) {
        wrong(
          "Visite todas as estações antes de voltar à origem, sem repetir vértices.",
        );
        return;
      }
      if (kind === "hamilton-cycle" && path.length > g.nodes.length) {
        wrong(
          "O ciclo já foi fechado. Confirme a solução ou desfaça o último passo.",
        );
        return;
      }
      if (kind === "euler") {
        const e = adjacent(g, path.at(-1)!).find((n) => n.id === id)!.edge;
        if (
          path
            .slice(1)
            .some(
              (v, i) =>
                adjacent(g, path[i]).find((n) => n.id === v)?.edge.id === e.id,
            )
        ) {
          wrong(
            "Essa aresta já foi percorrida. Euler permite repetir vértices, mas não arestas.",
          );
          return;
        }
      }
      setPath([...path, id]);
    }
  }
  function edgeClick(id: string) {
    if (done) return;
    if (kind === "edge-color") setColors({ ...colors, [id]: brush });
    else if (kind === "flow" && canAugment) addResidual(id);
    else if (["tree", "induced", "complement"].includes(kind)) toggle(id);
  }
  function confirm() {
    if (kind === "dijkstra") {
      if (!dijkstra.current) {
        wrong("Selecione primeiro a próxima estação de menor distância.");
        return;
      }
      const expected = relaxation(g, dijkstra),
        neighbors = adjacent(g, dijkstra.current).filter(
          (n) => !dijkstra.settled.includes(n.id),
        );
      const bad = neighbors.find(
        (n) => numericAnswer(draft[n.id] ?? "") !== expected[n.id],
      );
      if (bad) {
        wrong(
          `Revise d(${bad.id}): compare a distância anterior com d(${dijkstra.current}) + peso da seta. Guarde o menor valor.`,
        );
        return;
      }
      const next = {
        ...dijkstra,
        distances: expected,
        current: null,
        history: [
          ...dijkstra.history,
          { vertex: dijkstra.current, distances: expected },
        ],
      };
      setDijkstra(next);
      setDraft({});
      if (!dijkstraCandidates(g, next).length)
        complete(
          `Tabela completa a partir de ${g.source}. ${g.nodes.map((n) => `${n.id}: ${displayDistance(expected[n.id])}`).join(" · ")}. ∞ indica ausência de caminho dirigido.`,
          { distances: expected },
        );
      else
        setFeedback({
          valid: true,
          message:
            "Relaxamento correto. Agora escolha a menor distância ainda não fixada.",
        });
      return;
    }
    if (kind === "topological") {
      if (
        isCycleTask &&
        validCycle(g, path) &&
        path.slice(0, -1).every((id) => !order.includes(id))
      )
        complete(
          `Ciclo ${path.join(" → ")}: essas dependências impedem uma ordenação topológica.`,
        );
      else
        wrong(
          isCycleTask
            ? "Desenhe um ciclo dirigido completo entre as estações restantes."
            : "Continue removendo fontes até ordenar todas as estações.",
        );
      return;
    }
    if (kind === "greedy") {
      const used = new Set(Object.values(colors)).size;
      if (order.length !== g.nodes.length)
        wrong("Escolha uma ordem que inclua todas as estações.");
      else if (used !== optimum)
        wrong(
          `O guloso usou ${used} cores, mas χ(G) = ${optimum}. Desfaça a ordem e tente agrupar estações não adjacentes.`,
        );
      else
        complete(
          `A ordem ${order.join(" → ")} permitiu ao guloso alcançar χ(G) = ${optimum}.`,
        );
      return;
    }
    if (kind === "flow" && canAugment) {
      const result = augment(g, flow, arcPath, Number(amount));
      if (!result.check.valid) {
        wrong(result.check.message);
        return;
      }
      setFlow(result.flow);
      setArcPath([]);
      setAmount("");
      setFeedback(result.check);
      return;
    }
    checked(
      validateStudy(m, {
        path,
        selected,
        colors,
        matrix,
        flow,
        cut: selected,
        degrees: Object.fromEntries(
          g.nodes.map((n) => [
            n.id,
            {
              in: counts[n.id]?.in.trim() ? Number(counts[n.id].in) : NaN,
              out: counts[n.id]?.out.trim() ? Number(counts[n.id].out) : NaN,
            },
          ]),
        ),
      }),
    );
  }
  function undo() {
    setFeedback(null);
    if (kind === "flow") {
      setArcPath(arcPath.slice(0, -1));
      return;
    }
    if (kind === "greedy") {
      const next = order.slice(0, -1);
      setOrder(next);
      setColors(greedyColors(g, next));
      return;
    }
    if (kind === "topological" && !isCycleTask) {
      setOrder(order.slice(0, -1));
      return;
    }
    setPath(
      path.slice(0, Math.max(kind === "topological" ? 0 : 1, path.length - 1)),
    );
  }
  function reset() {
    if (done) return;
    setPath(kind === "topological" ? [] : [g.source]);
    setSelected([]);
    setColors({});
    setOrder([]);
    setDijkstra(initialDijkstra(g));
    setDraft({});
    setMatrix({});
    setCounts({});
    setFlow(m.initialFlow ?? {});
    setArcPath([]);
    setAmount("");
    setFrontier([{ id: g.source, parent: null }]);
    setFeedback(null);
  }
  const selectedPathEdges = path.slice(1).flatMap((id, i) =>
    adjacent(g, path[i])
      .filter((n) => n.id === id)
      .map((n) => n.edge.id),
  );
  let boardEdges: BoardEdge[] | undefined;
  if (kind === "topological")
    boardEdges = g.edges.map((e) => ({
      ...e,
      dashed: order.includes(e.from) || order.includes(e.to),
      color:
        order.includes(e.from) || order.includes(e.to) ? "#283248" : undefined,
    }));
  if (kind === "flow")
    boardEdges = residual.map((a) => ({
      id: a.id,
      from: a.from,
      to: a.to,
      label: String(a.capacity),
      dashed: a.direction === -1,
    }));
  if (kind === "complement")
    boardEdges = g.nodes.flatMap((u, i) =>
      g.nodes.slice(i + 1).map((v) => ({
        id: `${u.id}:${v.id}`,
        from: u.id,
        to: v.id,
        dashed: true,
        highlight: g.edges.some(
          (e) => [e.from, e.to].includes(u.id) && [e.from, e.to].includes(v.id),
        ),
      })),
    );
  const badges: Record<string, string> = {};
  if (kind === "dijkstra")
    for (const n of g.nodes)
      badges[n.id] =
        `d = ${displayDistance(dijkstra.distances[n.id])}${dijkstra.settled.includes(n.id) ? " ✓" : ""}`;
  if (kind === "topological")
    for (const n of g.nodes)
      badges[n.id] = order.includes(n.id)
        ? `retirado #${order.indexOf(n.id) + 1}`
        : `d⁻ = ${g.edges.filter((e) => e.to === n.id && !order.includes(e.from)).length}`;
  if (kind === "induced")
    for (const n of g.nodes)
      badges[n.id] = m.subset!.includes(n.id) ? "∈ U" : "fora de U";
  if (
    ["hamilton-cycle", "euler", "directed-path", "reachability"].includes(kind)
  ) {
    badges[g.source] = "ORIGEM";
    if (kind === "directed-path") badges[g.target] = "DESTINO";
  }
  if (kind === "flow") {
    badges[g.source] = "FONTE";
    badges[g.target] = "DESTINO";
  }
  const pathText =
    kind === "flow"
      ? [
          g.source,
          ...arcPath.map((id) => residual.find((a) => a.id === id)!.to),
        ]
      : kind === "topological" && !isCycleTask
        ? order
        : ["greedy", "bfs", "dfs"].includes(kind)
          ? order
          : path;
  const pathMode = [
    "directed-path",
    "hamilton-cycle",
    "euler",
    "topological",
    "greedy",
    "bfs",
    "dfs",
    "flow",
  ].includes(kind);
  const showEdgeOptions =
    (kind === "flow" && canAugment) ||
    ["edge-color", "tree", "induced", "complement"].includes(kind);
  const swatches = ["vertex-color", "edge-color", "scc"].includes(kind);
  const detailTitle =
    kind === "dijkstra"
      ? "Mesa de relaxamento"
      : kind === "flow"
        ? canAugment
          ? "Rede residual"
          : "Certifique o máximo"
        : kind === "topological"
          ? isCycleTask
            ? "Encontre o ciclo"
            : "Retire as fontes"
          : "Sua estratégia";

  return (
    <section className="study-mission">
      <div className="study-mission-heading">
        <button className="study-text-button" onClick={onExit}>
          <ArrowLeft size={16} />
          {exam ? "Encerrar circuito" : "Mapa de missões"}
        </button>
        <span>
          {exam ? "CIRCUITO DA PROVA" : "TREINO LIVRE"} ·{" "}
          {m.difficulty === "beginner"
            ? "INICIANTE"
            : m.difficulty === "intermediate"
              ? "INTERMEDIÁRIO"
              : "AVANÇADO"}
        </span>
      </div>
      <div className="study-mission-intro">
        <div>
          <p className="study-eyebrow">{card.subtitle}</p>
          <h2>{card.title}</h2>
          <p>{card.objective}</p>
        </div>
        <div className="study-live-stats">
          <span>
            <b>{mistakes}</b> erros
          </span>
          <span>
            <b>{hint ? 1 : 0}</b> dica
          </span>
        </div>
      </div>
      <div className="study-play-layout">
        <div className="study-field">
          <StudyBoard
            key={m.seed}
            graph={g}
            onNode={nodeClick}
            onEdge={
              showEdgeOptions || (kind === "flow" && canAugment)
                ? edgeClick
                : undefined
            }
            disabled={done}
            edges={boardEdges}
            weighted={["dijkstra", "tree"].includes(kind)}
            focus={
              kind === "degrees"
                ? focus
                : kind === "dijkstra"
                  ? (dijkstra.current ?? undefined)
                  : undefined
            }
            badges={badges}
            selectedNodes={
              kind === "dijkstra"
                ? dijkstra.settled
                : kind === "induced"
                  ? m.subset
                  : kind === "topological"
                    ? isCycleTask
                      ? path
                      : order
                    : ["greedy", "bfs", "dfs"].includes(kind)
                      ? order
                      : kind === "flow"
                        ? selected
                        : selected.length
                          ? selected
                          : path
            }
            selectedEdges={
              kind === "flow"
                ? arcPath
                : selected.length
                  ? selected
                  : selectedPathEdges
            }
            nodeColors={
              (swatches && kind !== "edge-color") || kind === "greedy"
                ? colors
                : {}
            }
            edgeColors={kind === "edge-color" ? colors : {}}
          />
          <div className="study-node-tray" aria-label="Selecionar vértices">
            {g.nodes.map((n) => (
              <button
                key={n.id}
                disabled={done}
                onClick={() => nodeClick(n.id)}
                aria-label={`Selecionar estação ${n.id}`}
              >
                {n.id}
                {kind === "dijkstra" && (
                  <small>{displayDistance(dijkstra.distances[n.id])}</small>
                )}
              </button>
            ))}
          </div>
          {pathMode && (
            <div className="study-route">
              <small>
                {kind === "flow"
                  ? "CAMINHO RESIDUAL"
                  : kind === "topological" && isCycleTask
                    ? "CERTIFICADO DE CICLO"
                    : "SEQUÊNCIA"}
              </small>
              <strong>
                {pathText.length
                  ? pathText.join(" → ")
                  : "Escolha a primeira estação"}
              </strong>
            </div>
          )}
          {kind === "complement" && (
            <p className="study-note">
              Linhas roxas: arestas do original. Tracejados apagados: pares
              ausentes. Selecione os pares que devem existir no complemento.
            </p>
          )}
          {showEdgeOptions && (
            <div className="study-edge-tray" aria-label="Selecionar arestas">
              {(boardEdges ?? g.edges).map((e) => (
                <button
                  key={e.id}
                  disabled={done}
                  aria-pressed={(kind === "flow" ? arcPath : selected).includes(
                    e.id,
                  )}
                  onClick={() => edgeClick(e.id)}
                  style={
                    kind === "edge-color" && colors[e.id] !== undefined
                      ? {
                          borderColor: STUDY_PALETTE[colors[e.id]],
                          color: STUDY_PALETTE[colors[e.id]],
                        }
                      : undefined
                  }
                >
                  {e.from}
                  {kind === "flow" ? " → " : "–"}
                  {e.to}
                  {kind === "tree"
                    ? ` · ${g.edges.find((v) => v.id === e.id)?.weight}`
                    : kind === "flow" && "label" in e
                      ? ` · r = ${e.label}`
                      : ""}
                </button>
              ))}
            </div>
          )}
          {feedback && (
            <div
              role="status"
              className={`study-feedback ${feedback.valid ? "correct" : "incorrect"}`}
            >
              <b>{feedback.valid ? "Boa jogada." : "Ajuste a estratégia."}</b>
              <span>{feedback.message}</span>
            </div>
          )}
          {!exam && (
            <details className="study-theory">
              <summary>Por que isso funciona?</summary>
              <p>{card.principle}</p>
              <h4>Atenção na prova</h4>
              <p>{card.trap}</p>
              <small>
                Referência: {card.source.file} · páginas {card.source.pages}.
              </small>
              <small className="study-seed">Semente: {m.seed}</small>
            </details>
          )}
        </div>
        <aside className="study-inspector">
          <span className="study-eyebrow">PAINEL DE COMANDO</span>
          <h3>{detailTitle}</h3>
          {swatches && (
            <>
              <p>
                {kind === "scc"
                  ? "Mesma componente, mesma cor."
                  : "Escolha uma cor e aplique no grafo."}
              </p>
              <div className="study-palette" aria-label="Paleta de cores">
                {STUDY_PALETTE.map((color, i) => (
                  <button
                    key={color}
                    disabled={done}
                    style={{ background: color }}
                    aria-label={`Usar cor ${i + 1}`}
                    aria-pressed={brush === i}
                    onClick={() => setBrush(i)}
                  >
                    {brush === i ? <Check size={19} /> : i + 1}
                  </button>
                ))}
              </div>
              <p className="study-note">
                {new Set(Object.values(colors)).size} cores utilizadas
                {Object.keys(colors).length
                  ? ` · ${Object.keys(colors).length} elementos pintados`
                  : ""}
              </p>
            </>
          )}
          {kind === "dijkstra" && (
            <>
              <p>
                {dijkstra.current
                  ? `Atualize os vizinhos de ${dijkstra.current}. Digite a nova distância total, mantendo o menor valor.`
                  : "Selecione o vértice não fixado com menor distância finita."}
              </p>
              <div className="study-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Vértice</th>
                      <th>d</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.nodes.map((n) => (
                      <tr key={n.id}>
                        <th>{n.id}</th>
                        <td>{displayDistance(dijkstra.distances[n.id])}</td>
                        <td>
                          {dijkstra.current === n.id
                            ? "ATUAL"
                            : dijkstra.settled.includes(n.id)
                              ? "FIXADO"
                              : "provisório"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {dijkstra.current && (
                <div className="study-inputs">
                  {adjacent(g, dijkstra.current)
                    .filter((n) => !dijkstra.settled.includes(n.id))
                    .map((n) => (
                      <label key={n.id}>
                        d({n.id}) <small>peso {n.edge.weight}</small>
                        <input
                          disabled={done}
                          inputMode="numeric"
                          placeholder="∞"
                          aria-label={`Nova distância de ${n.id}`}
                          value={draft[n.id] ?? ""}
                          onChange={(e) =>
                            setDraft({ ...draft, [n.id]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                  {!adjacent(g, dijkstra.current).some(
                    (n) => !dijkstra.settled.includes(n.id),
                  ) && <p>Sem vizinhos pendentes. Confirme para avançar.</p>}
                </div>
              )}
              {dijkstra.history.length > 0 && (
                <details>
                  <summary>Histórico da tabela</summary>
                  {dijkstra.history.map((row) => (
                    <p className="study-note" key={row.vertex}>
                      {row.vertex} fixado:{" "}
                      {g.nodes
                        .map(
                          (n) =>
                            `${n.id}=${displayDistance(row.distances[n.id])}`,
                        )
                        .join(" · ")}
                    </p>
                  ))}
                </details>
              )}
            </>
          )}
          {kind === "degrees" && (
            <>
              <p>Foco em {focus}: azul entra, dourado sai.</p>
              <div className="study-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>v</th>
                      <th>d⁻ entrada</th>
                      <th>d⁺ saída</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.nodes.map((n) => (
                      <tr key={n.id}>
                        <th>
                          <button onClick={() => setFocus(n.id)}>{n.id}</button>
                        </th>
                        {(["in", "out"] as const).map((field) => (
                          <td key={field}>
                            <input
                              type="number"
                              min="0"
                              max={g.edges.length}
                              disabled={done}
                              aria-label={`Grau de ${field === "in" ? "entrada" : "saída"} de ${n.id}`}
                              value={counts[n.id]?.[field] ?? ""}
                              onChange={(e) =>
                                setCounts({
                                  ...counts,
                                  [n.id]: {
                                    ...(counts[n.id] ?? { in: "", out: "" }),
                                    [field]: e.target.value,
                                  },
                                })
                              }
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {kind === "adjacency" && (
            <>
              <p>Toque nas células para alternar 0 e 1.</p>
              <div className="study-table-scroll">
                <table className="study-matrix">
                  <thead>
                    <tr>
                      <th>↓ / →</th>
                      {g.nodes.map((n) => (
                        <th key={n.id}>{n.id}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {g.nodes.map((u) => (
                      <tr key={u.id}>
                        <th>{u.id}</th>
                        {g.nodes.map((v) => (
                          <td key={v.id}>
                            <button
                              disabled={done}
                              aria-label={`Matriz ${u.id} para ${v.id}`}
                              aria-pressed={Boolean(matrix[`${u.id}:${v.id}`])}
                              onClick={() =>
                                setMatrix({
                                  ...matrix,
                                  [`${u.id}:${v.id}`]:
                                    !matrix[`${u.id}:${v.id}`],
                                })
                              }
                            >
                              {matrix[`${u.id}:${v.id}`] ? 1 : 0}
                            </button>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {kind === "topological" && (
            <p>
              {isCycleTask
                ? "Nenhuma fonte permanece. Escolha uma estação restante, siga as setas e volte ao início para mostrar um ciclo."
                : "Remover uma fonte libera suas setas de saída. Os graus exibidos são os do grafo restante."}
            </p>
          )}
          {kind === "greedy" && (
            <>
              <p>
                A primeira cor disponível é aplicada automaticamente. Você
                decide a ordem.
              </p>
              <strong className="study-big-number">
                {new Set(Object.values(colors)).size}
                <small> cores usadas</small>
              </strong>
            </>
          )}
          {(kind === "bfs" || kind === "dfs") && (
            <>
              <p>
                {kind === "bfs"
                  ? "FILA — início à esquerda"
                  : "PILHA — topo à esquerda"}
              </p>
              <div className="study-frontier">
                {frontier.map((frame) => (
                  <span key={frame.id}>
                    {frame.id}
                    <small>
                      {frame.parent ? `via ${frame.parent}` : "raiz"}
                    </small>
                  </span>
                ))}
              </div>
              <p className="study-note">
                Vizinhos em ordem alfabética; vértices já visitados são
                ignorados.
              </p>
            </>
          )}
          {kind === "tree" && (
            <strong className="study-big-number">
              {g.edges
                .filter((e) => selected.includes(e.id))
                .reduce((sum, e) => sum + e.weight, 0)}
              <small>
                {" "}
                custo · {selected.length}/{g.nodes.length - 1} arestas
              </small>
            </strong>
          )}
          {kind === "hamilton-cycle" && !exam && (
            <details className="study-dirac">
              <summary>Laboratório de Dirac</summary>
              <p>
                n = {g.nodes.length} · δ ={" "}
                {Math.min(...g.nodes.map((n) => adjacent(g, n.id).length))}.
                Para este grafo simples, compare δ com n/2 ={" "}
                {g.nodes.length / 2}.
              </p>
              <p>
                {Math.min(...g.nodes.map((n) => adjacent(g, n.id).length)) >=
                g.nodes.length / 2
                  ? "A hipótese de Dirac é satisfeita: existe um ciclo hamiltoniano. Sua missão é construí-lo."
                  : "A hipótese de Dirac não é satisfeita. O teste é inconclusivo: um ciclo ainda pode existir."}
              </p>
            </details>
          )}
          {kind === "hamilton-cut" && (
            <>
              <p>
                Clique nas estações que deseja remover. As linhas continuam
                visíveis para você comparar.
              </p>
              <div className="study-mini-stats">
                <span>
                  |S| <b>{selected.length}</b>
                </span>
                <span>
                  c(G − S) <b>{components(g, selected).length}</b>
                </span>
              </div>
              <p className="study-note">É preciso obter c(G − S) &gt; |S|.</p>
            </>
          )}
          {kind === "induced" && (
            <p>
              Conjunto U = {"{"}
              {m.subset!.join(", ")}
              {"}"}. Selecione todas as arestas internas.
            </p>
          )}
          {kind === "reachability" && (
            <p>
              Marque todas as estações alcançáveis a partir de {g.source},
              incluindo {g.source}. Selecionadas:{" "}
              {selected.join(", ") || "nenhuma"}.
            </p>
          )}
          {kind === "flow" && (
            <>
              <strong className="study-big-number">
                {flowValue(g, flow)}
                <small> unidades de fluxo</small>
              </strong>
              <p>
                {canAugment
                  ? "Os números do desenho são capacidades residuais. Tracejados desfazem fluxo anterior."
                  : "Não há caminho residual s → t. Selecione o lado S de um corte: inclua s e deixe t fora."}
              </p>
              {canAugment ? (
                <label className="study-input-label">
                  Gargalo do caminho
                  <input
                    disabled={done}
                    type="number"
                    min="1"
                    aria-label="Gargalo do caminho"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                  />
                </label>
              ) : (
                <p className="study-note">
                  S = {"{"}
                  {selected.join(", ")}
                  {"}"} · capacidade {cutCapacity(g, selected)}
                </p>
              )}
              <details open>
                <summary>Arcos físicos: fluxo / capacidade</summary>
                <div className="study-flow-table">
                  {g.edges.map((e) => (
                    <span key={e.id}>
                      {e.from} → {e.to}
                      <b>
                        {flow[e.id] ?? 0} / {e.weight}
                      </b>
                    </span>
                  ))}
                </div>
              </details>
            </>
          )}
          {![
            "dijkstra",
            "degrees",
            "adjacency",
            "greedy",
            "bfs",
            "dfs",
            "tree",
            "hamilton-cut",
            "induced",
            "reachability",
            "flow",
            "topological",
          ].includes(kind) &&
            !swatches && (
              <p>
                {kind === "hamilton-cycle"
                  ? "Visite cada estação uma vez e volte à origem."
                  : kind === "euler"
                    ? "Cada ligação deve ser usada uma única vez."
                    : "Interaja com o grafo e confirme sua construção."}
              </p>
            )}
          <div className="study-actions">
            <button
              className="study-primary"
              disabled={done || ["bfs", "dfs"].includes(kind)}
              onClick={confirm}
            >
              <Check size={17} />
              {kind === "dijkstra"
                ? "Confirmar relaxamento"
                : kind === "flow" && canAugment
                  ? "Enviar fluxo"
                  : "Confirmar solução"}
            </button>
            {pathMode && !["bfs", "dfs"].includes(kind) && (
              <button disabled={done} onClick={undo}>
                <Undo2 size={16} />
                Desfazer passo
              </button>
            )}
            <button disabled={done} onClick={reset}>
              <RotateCcw size={15} />
              Recomeçar tentativa
            </button>
            {!exam && (
              <button
                disabled={done}
                onClick={async () => {
                  try {
                    if (!hint) await onHint?.();
                    setHint(true);
                  } catch {
                    setFeedback({
                      valid: false,
                      message:
                        "Não foi possível carregar a dica. Tente novamente.",
                    });
                  }
                }}
              >
                <Lightbulb size={16} />
                Pedir dica
              </button>
            )}
          </div>
          {hint && (
            <div className="study-hint">
              <b>INTELIGÊNCIA TÁTICA</b>
              <p>{card.hint}</p>
            </div>
          )}
          {!exam && (
            <p className="study-note">
              Treino sem limite de tempo. Erros ajudam a montar sua revisão;
              recomeçar preserva essa contagem.
            </p>
          )}
        </aside>
      </div>
    </section>
  );
}
