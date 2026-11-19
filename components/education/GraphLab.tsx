"use client";
import { useState } from "react";
import StudyBoard from "../StudyBoard";
import type { StudyGraph } from "@/lib/study/types";
import type { Topic } from "@/lib/education/content";
import {
  adjacencyList,
  adjacencyMatrix,
  incidenceMatrix,
  degrees,
  parts,
  bridges,
  articulations,
  simple,
  bipartition,
  isTree,
  walkType,
} from "@/lib/education/math";
import { traceAlgorithm } from "@/lib/education/trace";

export default function GraphLab({ topic }: { topic: Topic }) {
  const [focus, setFocus] = useState("B"),
    [ab, setAb] = useState(true),
    [bc, setBc] = useState(true),
    [loop, setLoop] = useState(false),
    [parallel, setParallel] = useState(false),
    [extra, setExtra] = useState(false),
    [directed, setDirected] = useState(false),
    [walk, setWalk] = useState<string[]>(["A"]);
  const graph: StudyGraph = {
    source: "A",
    target: "C",
    directed,
    nodes: [
      { id: "A", x: 95, y: 260 },
      { id: "B", x: 310, y: 90 },
      { id: "C", x: 525, y: 260 },
    ],
    edges: [
      ...(ab ? [{ id: "e0", from: "A", to: "B", weight: 1 }] : []),
      ...(bc ? [{ id: "e1", from: "B", to: "C", weight: 1 }] : []),
      ...(extra ? [{ id: "e2", from: "A", to: "C", weight: 1 }] : []),
      ...(loop ? [{ id: "laço", from: "A", to: "A", weight: 1 }] : []),
      ...(parallel ? [{ id: "paralela", from: "A", to: "B", weight: 1 }] : []),
    ],
  };
  const d = degrees(graph, focus),
    groups = parts(graph),
    matrix = adjacencyMatrix(graph),
    lists = adjacencyList(graph),
    odd = graph.nodes
      .filter((n) => degrees(graph, n.id).total % 2)
      .map((n) => n.id),
    trace =
      !directed && ["tree", "spanning", "mst"].includes(topic)
        ? traceAlgorithm(graph, "kruskal").at(-1)
        : null;
  const traversal = ["walk", "euler", "hamilton"].includes(topic);
  const controls = [
    { label: "Ligação A–B", value: ab, set: setAb },
    { label: "Ligação B–C", value: bc, set: setBc },
    { label: "Ligação A–C", value: extra, set: setExtra },
    { label: "Laço A–A", value: loop, set: setLoop },
    { label: "Paralela A–B", value: parallel, set: setParallel },
    { label: "Direcionado", value: directed, set: setDirected },
  ];
  const inspect = (id: string) => {
    setFocus(id);
    if (traversal) setWalk((p) => [...p, id]);
  };
  const complement = graph.nodes.flatMap((u, i) =>
    graph.nodes
      .slice(i + 1)
      .filter(
        (v) =>
          !graph.edges.some(
            (e) =>
              [e.from, e.to].includes(u.id) && [e.from, e.to].includes(v.id),
          ),
      )
      .map((v) => `${u.id}–${v.id}`),
  );
  return (
    <section className="edu-lab">
      <h4>Experimente e observe</h4>
      <div className="edu-buttons">
        {controls.map((c) => (
          <label key={c.label}>
            <input
              type="checkbox"
              checked={c.value}
              onChange={(e) => c.set(e.target.checked)}
            />
            {c.label}
          </label>
        ))}
      </div>
      <StudyBoard
        key={JSON.stringify(graph)}
        graph={graph}
        onNode={inspect}
        focus={focus}
        selectedNodes={traversal ? walk : []}
        selectedEdges={trace?.selected}
        edges={graph.edges.map((e) => ({ ...e, label: e.id }))}
      />
      <div className="edu-buttons">
        {graph.nodes.map((n) => (
          <button key={n.id} onClick={() => inspect(n.id)}>
            {traversal ? "Visitar" : "Inspecionar"} {n.id}
          </button>
        ))}
        {traversal && (
          <>
            <button onClick={() => setWalk((p) => p.slice(0, -1))}>
              Desfazer visita
            </button>
            <button onClick={() => setWalk(["A"])}>
              Reiniciar percurso em A
            </button>
          </>
        )}
      </div>
      <div className="edu-feedback">
        <b>Exemplo resolvido · {focus}</b>
        <p>
          {directed
            ? `Entram ${d.incoming} e saem ${d.outgoing} arcos.`
            : `Grau = ${d.total}. Cada ligação comum acrescenta 1 e cada laço acrescenta 2.`}{" "}
          Ordem = {graph.nodes.length}; tamanho = {graph.edges.length}.
        </p>
        {topic === "handshake" && (
          <p>
            Graus:{" "}
            {graph.nodes
              .map((n) => `${n.id}=${degrees(graph, n.id).total}`)
              .join(" · ")}
            . Soma ={" "}
            {graph.nodes.reduce((s, n) => s + degrees(graph, n.id).total, 0)} =
            2 × {graph.edges.length}.
          </p>
        )}
        {[
          "simple",
          "multiple",
          "directed",
          "complete",
          "regular",
          "bipartite",
        ].includes(topic) && (
          <>
            <p>
              Classificação:{" "}
              {simple(graph)
                ? "sem laços ou paralelas"
                : loop
                  ? "pseudografo com laço"
                  : "multigrafo sem laços"}
              . Orientação: {directed ? "sim" : "não"}.
            </p>
            <p>
              Graus totais:{" "}
              {graph.nodes
                .map((n) => `${n.id}=${degrees(graph, n.id).total}`)
                .join(" · ")}
              .{" "}
              {new Set(graph.nodes.map((n) => degrees(graph, n.id).total))
                .size === 1
                ? "Todos são iguais."
                : "Não são todos iguais."}
            </p>
            {!directed && (
              <p>
                Completo simples:{" "}
                {simple(graph) && graph.edges.length === 3
                  ? "sim, todos os três pares estão ligados"
                  : "não"}
                . Bipartido:{" "}
                {bipartition(graph)
                  ? "sim, admite dois grupos sem ligação interna"
                  : "não; um laço ou o triângulo impede a separação em dois grupos"}
                .
              </p>
            )}
          </>
        )}
        {topic === "subgraph" && (
          <p>
            Para U = {"{A, B}"}, o subgrafo induzido mantém exatamente:{" "}
            {graph.edges
              .filter(
                (e) => ["A", "B"].includes(e.from) && ["A", "B"].includes(e.to),
              )
              .map((e) => e.id)
              .join(", ") || "nenhuma aresta"}
            . Nenhuma ligação com C pode entrar.
          </p>
        )}
        {topic === "complement" && (
          <p>
            {!directed && simple(graph)
              ? `Complemento no mesmo conjunto de vértices: ${complement.join(", ") || "nenhuma aresta"}. São exatamente os pares ausentes.`
              : "Nesta aula, o complemento é definido para grafos simples não direcionados. Retire laços/paralelas e desligue a orientação para experimentar."}
          </p>
        )}
        {[
          "components",
          "bridges",
          "articulation",
          "tree",
          "spanning",
          "mst",
        ].includes(topic) && (
          <>
            <p>
              {directed ? "No grafo subjacente sem orientação" : "Nesta rede"}:{" "}
              {groups.length} componente(s):{" "}
              {groups.map((p) => `{${p.join(", ")}}`).join(" · ")}. Experimente
              desligar uma ligação.
            </p>
            {!directed && (
              <p>
                Pontes: {bridges(graph).join(", ") || "nenhuma"}. Vértices de
                articulação: {articulations(graph).join(", ") || "nenhum"}. A
                remoção de cada item aumenta o número de componentes.
              </p>
            )}
            {!directed && ["tree", "spanning", "mst"].includes(topic) && (
              <p>
                É árvore: {isTree(graph) ? "sim" : "não"}. Exemplo de{" "}
                {groups.length === 1 ? "árvore" : "floresta"} geradora mínima
                (arestas verdes):{" "}
                {trace?.selected.join(", ") || "nenhuma aresta"}. Custo ={" "}
                {trace?.cost}; n−c = {graph.nodes.length - groups.length}{" "}
                arestas. Laços são descartados.
              </p>
            )}
          </>
        )}
        <p>
          Lista de {focus}: {lists[focus].join(", ") || "vazia"}. Linha da
          matriz de {focus}:{" "}
          {matrix[graph.nodes.findIndex((n) => n.id === focus)].join(", ")}.{" "}
          {directed
            ? "A linha enumera destinos."
            : "A diagonal usa duas incidências por laço."}
        </p>
        {traversal && (
          <>
            <p>
              Seu percurso: {walk.join(" → ") || "vazio"}. Classificação:{" "}
              {walkType(graph, walk)}. Escolha os próximos vértices para testar
              a sequência; respeite as setas quando houver.
            </p>
            {topic === "euler" && !directed && (
              <p>
                Graus ímpares: {odd.join(", ") || "nenhum"}. Considerando
                somente vértices com grau positivo, deve haver uma única
                componente. Com 0 ímpares há circuito; com 2 há caminho aberto
                que começa e termina neles. Repetir vértices é permitido;
                repetir arestas, não.
              </p>
            )}
            {topic === "hamilton" && (
              <p>
                Vértices distintos visitados: {new Set(walk).size}/
                {graph.nodes.length}. Um caminho hamiltoniano exige sequência
                válida e nenhuma repetição; no ciclo, repete-se apenas o
                primeiro vértice para fechar.
              </p>
            )}
          </>
        )}
      </div>
      {["adjacency", "incidence", "list", "conversion"].includes(topic) && (
        <div className="edu-scroll">
          <table>
            <caption>
              {topic === "incidence"
                ? "Matriz de incidência · linhas: vértices; colunas: arestas"
                : "Matriz de adjacência e lista equivalente"}
            </caption>
            <thead>
              <tr>
                <th>Vértice</th>
                {(topic === "incidence"
                  ? graph.edges.map((e) => e.id)
                  : graph.nodes.map((n) => n.id)
                ).map((id) => (
                  <th key={id}>{id}</th>
                ))}
                {topic !== "incidence" && <th>Lista</th>}
              </tr>
            </thead>
            <tbody>
              {(topic === "incidence" ? incidenceMatrix(graph) : matrix).map(
                (row, i) => (
                  <tr key={i}>
                    <th>{graph.nodes[i].id}</th>
                    {row.map((v, j) => (
                      <td key={j}>{v}</td>
                    ))}
                    {topic !== "incidence" && (
                      <td>{lists[graph.nodes[i].id].join(", ") || "vazia"}</td>
                    )}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
