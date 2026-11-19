"use client";
import { useEffect, useMemo, useState } from "react";
import type { StudyGraph } from "@/lib/study/types";
import { traceAlgorithm, type Algorithm } from "@/lib/education/trace";
import { validateGraph } from "@/lib/education/math";
import StudyBoard from "../StudyBoard";
export const exampleGraph: StudyGraph = {
  source: "A",
  target: "E",
  directed: false,
  nodes: ["A", "B", "C", "D", "E"].map((id, i) => ({
    id,
    x: 310 + 225 * Math.cos((i * 2 * Math.PI) / 5),
    y: 190 + 130 * Math.sin((i * 2 * Math.PI) / 5),
  })),
  edges: [
    ["A", "B", 2],
    ["A", "C", 5],
    ["B", "C", 1],
    ["B", "D", 4],
    ["C", "D", 2],
    ["D", "E", 3],
  ].map(([from, to, weight], i) => ({
    id: `e${i}`,
    from: String(from),
    to: String(to),
    weight: Number(weight),
  })),
};
export default function Simulator({
  initialGraph = exampleGraph,
  initialAlgorithm = "bfs",
}: {
  initialGraph?: StudyGraph;
  initialAlgorithm?: Algorithm;
}) {
  const [graph, setGraph] = useState(initialGraph),
    [algorithm, setAlgorithm] = useState<Algorithm>(initialAlgorithm),
    [index, setIndex] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(900),
    [editError, setEditError] = useState("");
  const trace = useMemo(() => {
    try {
      return {
        steps: traceAlgorithm(graph, algorithm, graph.source, true),
        error: "",
      };
    } catch (e) {
      return { steps: [], error: (e as Error).message };
    }
  }, [graph, algorithm]);
  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [trace]);
  useEffect(() => {
    if (!playing) return;
    if (index >= trace.steps.length - 1) {
      setPlaying(false);
      return;
    }
    const id = setTimeout(
      () => setIndex((i) => Math.min(i + 1, trace.steps.length - 1)),
      speed,
    );
    return () => clearTimeout(id);
  }, [playing, index, speed, trace]);
  const step = trace.steps[Math.min(index, trace.steps.length - 1)];
  function update(g: StudyGraph) {
    try {
      validateGraph(g);
      setGraph(g);
      setEditError("");
    } catch (e) {
      setEditError((e as Error).message);
    }
  }
  return (
    <section className="edu-simulator">
      <div className="edu-controls">
        <label>
          Algoritmo
          <select
            value={algorithm}
            onChange={(e) => setAlgorithm(e.target.value as Algorithm)}
          >
            {["bfs", "dfs", "dijkstra", "prim", "kruskal"].map((a) => (
              <option key={a} value={a}>
                {a.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <label>
          Origem
          <select
            value={graph.source}
            onChange={(e) => update({ ...graph, source: e.target.value })}
          >
            {graph.nodes.map((n) => (
              <option key={n.id}>{n.id}</option>
            ))}
          </select>
        </label>
        {algorithm === "dijkstra" && (
          <label>
            Destino
            <select
              value={graph.target}
              onChange={(e) => update({ ...graph, target: e.target.value })}
            >
              {graph.nodes.map((n) => (
                <option key={n.id}>{n.id}</option>
              ))}
            </select>
          </label>
        )}
        <label>
          Intervalo entre etapas
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            {[350, 900, 1800, 3000].map((n) => (
              <option key={n} value={n}>
                {n / 1000}s
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="edu-buttons">
        <button
          disabled={!step}
          onClick={() => {
            if (index === trace.steps.length - 1) setIndex(0);
            setPlaying(true);
          }}
        >
          Iniciar
        </button>
        <button disabled={!playing} onClick={() => setPlaying(false)}>
          Pausar
        </button>
        <button
          disabled={index === 0}
          onClick={() => {
            setPlaying(false);
            setIndex((i) => Math.max(0, i - 1));
          }}
        >
          Voltar etapa
        </button>
        <button
          disabled={!step || index === trace.steps.length - 1}
          onClick={() => {
            setPlaying(false);
            setIndex((i) => i + 1);
          }}
        >
          Avançar etapa
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            setIndex(0);
          }}
        >
          Reiniciar
        </button>
      </div>
      {(trace.error || editError) && (
        <p className="student-error" role="alert">
          {trace.error || editError}
        </p>
      )}
      {step && (
        <>
          <div className="edu-feedback" aria-live="polite">
            <b>
              Etapa {index + 1}/{trace.steps.length}
            </b>
            <p className="algorithm-step-message" key={`${algorithm}:${index}`}>
              {step.message}
            </p>
          </div>
          <StudyBoard
            key={JSON.stringify(graph)}
            graph={graph}
            onNode={() => {}}
            weighted
            badges={
              algorithm === "dijkstra"
                ? Object.fromEntries(
                    graph.nodes.map((n) => [
                      n.id,
                      `d=${Number.isFinite(step.distances[n.id]) ? step.distances[n.id] : "∞"}`,
                    ]),
                  )
                : {}
            }
            nodeColors={Object.fromEntries(
              graph.nodes.map((n) => [
                n.id,
                step.processed.includes(n.id)
                  ? 2
                  : step.discovered.includes(n.id)
                    ? 1
                    : 7,
              ]),
            )}
            edges={graph.edges.map((e) => ({
              ...e,
              label: `${e.id}: ${e.weight}`,
              color: step.result?.includes(e.id)
                ? "#c1ee85"
                : step.selected.includes(e.id)
                  ? "#47d8b5"
                  : step.examined.includes(e.id)
                    ? "#f5b95c"
                    : "#66778f",
            }))}
            focus={step.current}
          />
          <div className="edu-legend">
            <span>○ Cinza: não explorado</span>
            <span>● Dourado: descoberto/analisado</span>
            <span>● Verde: processado/selecionado</span>
            <span>● Lima: resultado final</span>
          </div>
          <div className="edu-trace-data">
            <p>
              {algorithm === "dfs"
                ? "Pilha (topo à direita)"
                : algorithm === "bfs"
                  ? "Fila (início à esquerda)"
                  : "Pendentes"}
              : <b>{step.frontier.join(", ") || "vazia"}</b>
            </p>
            <p>Ordem: {step.order.join(" → ") || "ainda não iniciada"}</p>
            <p>
              Arestas selecionadas: {step.selected.join(", ") || "nenhuma"} ·
              {["prim", "kruskal"].includes(algorithm)
                ? `Custo: ${step.cost}`
                : ""}
            </p>
            {algorithm === "kruskal" && (
              <p>
                Representantes das componentes:{" "}
                {Object.entries(step.components)
                  .map(([k, v]) => `${k}→${v}`)
                  .join(" · ")}
              </p>
            )}
            {Object.keys(step.distances).length > 0 && (
              <table>
                <caption>Distâncias provisórias</caption>
                <tbody>
                  {Object.entries(step.distances).map(([id, d]) => (
                    <tr key={id}>
                      <th>{id}</th>
                      <td>{Number.isFinite(d) ? d : "∞"}</td>
                      <td>via {step.parents[id] ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
      <details>
        <summary>Editar a rede</summary>
        <p>
          As alterações reiniciam a execução. Prim/Kruskal só aceitam redes não
          direcionadas. Pesos negativos são válidos para árvores mínimas, mas
          não para Dijkstra.
        </p>
        <label>
          <input
            type="checkbox"
            checked={graph.directed}
            onChange={(e) => update({ ...graph, directed: e.target.checked })}
          />{" "}
          Rede direcionada
        </label>
        <div className="edu-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Origem</th>
                <th>Destino</th>
                <th>Peso</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {graph.edges.map((edge, i) => (
                <tr key={edge.id}>
                  <th>{edge.id}</th>
                  {(["from", "to"] as const).map((key) => (
                    <td key={key}>
                      <select
                        aria-label={`${key === "from" ? "Origem" : "Destino"} de ${edge.id}`}
                        value={edge[key]}
                        onChange={(e) =>
                          update({
                            ...graph,
                            edges: graph.edges.map((v, j) =>
                              i === j ? { ...v, [key]: e.target.value } : v,
                            ),
                          })
                        }
                      >
                        {graph.nodes.map((n) => (
                          <option key={n.id}>{n.id}</option>
                        ))}
                      </select>
                    </td>
                  ))}
                  <td>
                    <input
                      aria-label={`Peso de ${edge.id}`}
                      type="number"
                      value={edge.weight}
                      onChange={(e) =>
                        update({
                          ...graph,
                          edges: graph.edges.map((v, j) =>
                            i === j
                              ? { ...v, weight: Number(e.target.value) }
                              : v,
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <button
                      onClick={() =>
                        update({
                          ...graph,
                          edges: graph.edges.filter((e) => e.id !== edge.id),
                        })
                      }
                    >
                      Remover {edge.id}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="edu-buttons">
          <button
            onClick={() =>
              update({
                ...graph,
                edges: [
                  ...graph.edges,
                  {
                    id: `e${Math.max(-1, ...graph.edges.map((e) => Number(e.id.slice(1)))) + 1}`,
                    from: graph.nodes[0].id,
                    to: graph.nodes.at(-1)!.id,
                    weight: 1,
                  },
                ],
              })
            }
          >
            Adicionar aresta
          </button>
          <button
            disabled={graph.nodes.length >= 12}
            onClick={() => {
              const id = String.fromCharCode(65 + graph.nodes.length),
                i = graph.nodes.length;
              update({
                ...graph,
                nodes: [
                  ...graph.nodes,
                  {
                    id,
                    x: 80 + (i % 4) * 140,
                    y: 80 + Math.floor(i / 4) * 110,
                  },
                ],
              });
            }}
          >
            Adicionar vértice
          </button>
          <button onClick={() => update(exampleGraph)}>
            Restaurar exemplo
          </button>
        </div>
      </details>
    </section>
  );
}
