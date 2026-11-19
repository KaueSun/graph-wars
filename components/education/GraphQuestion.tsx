"use client";
import { useState } from "react";
import StudyBoard, { STUDY_PALETTE, type BoardEdge } from "../StudyBoard";
import type { Question, Answer } from "@/lib/education/questions";
export function blankAnswer(q: Question): Answer {
  return ["vertices", "edges", "path"].includes(q.type)
    ? q.type === "path" && ["euler", "hamilton"].includes(q.topic)
      ? [q.graph.source]
      : []
    : ["matrix", "list", "partition"].includes(q.type)
      ? Object.fromEntries(
          q.type === "matrix"
            ? q.graph.nodes.flatMap((n) =>
                (q.matrixKind === "incidence"
                  ? q.graph.edges.map((e) => e.id)
                  : q.graph.nodes.map((n) => n.id)
                ).map((c) => [`${n.id}:${c}`, 0]),
              )
            : q.type === "list"
              ? q.graph.nodes.map((n) => [n.id, ""])
              : [],
        )
      : "";
}
export default function GraphQuestion({
  q,
  value,
  onChange,
  disabled = false,
}: {
  q: Question;
  value: Answer;
  onChange: (a: Answer) => void;
  disabled?: boolean;
}) {
  const [brush, setBrush] = useState(1),
    g = q.graph,
    list = Array.isArray(value) ? value : [],
    object = typeof value === "object" && !Array.isArray(value) ? value : {},
    path = q.type === "path",
    toggle = (id: string) =>
      onChange(
        list.includes(id) ? list.filter((v) => v !== id) : [...list, id],
      );
  const edges: BoardEdge[] =
    q.topic === "complement"
      ? g.nodes.flatMap((u, i) =>
          g.nodes.slice(i + 1).map((v) => ({
            id: `${u.id}:${v.id}`,
            from: u.id,
            to: v.id,
            dashed: true,
            highlight: g.edges.some(
              (e) =>
                [e.from, e.to].includes(u.id) && [e.from, e.to].includes(v.id),
            ),
            label: `${u.id}${v.id}`,
          })),
        )
      : g.edges.map((e) => ({
          ...e,
          label: ["mst", "prim", "kruskal", "dijkstra", "spanning"].includes(
            q.topic,
          )
            ? `${e.id}: ${e.weight}`
            : e.id,
        }));
  function node(id: string) {
    if (disabled) return;
    if (q.type === "vertices") toggle(id);
    if (path) onChange([...list, id]);
    if (q.type === "partition") onChange({ ...object, [id]: brush });
  }
  return (
    <div className="edu-question">
      <p className="edu-prompt">{q.prompt}</p>
      {q.subset && (
        <p>
          U = {"{"}
          {q.subset.join(", ")}
          {"}"}
        </p>
      )}
      {q.sequence && <p className="edu-sequence">{q.sequence.join(" → ")}</p>}
      {q.givenMatrix && (
        <div className="edu-scroll">
          <table>
            <caption>
              Matriz fornecida · linhas e colunas:{" "}
              {g.nodes.map((n) => n.id).join(", ")}
            </caption>
            <tbody>
              {q.givenMatrix.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <StudyBoard
        key={q.id}
        graph={g}
        edges={edges}
        onNode={node}
        onEdge={q.type === "edges" ? toggle : undefined}
        selectedNodes={q.type === "vertices" || path ? list : (q.subset ?? [])}
        selectedEdges={q.type === "edges" ? list : []}
        nodeColors={
          q.type === "partition"
            ? Object.fromEntries(
                Object.entries(object).map(([k, v]) => [k, Number(v) - 1]),
              )
            : {}
        }
        focus={q.focus}
        disabled={disabled}
      />
      <div className="edu-buttons">
        {g.nodes.map((n) => (
          <button
            key={n.id}
            disabled={
              disabled || !["vertices", "path", "partition"].includes(q.type)
            }
            onClick={() => node(n.id)}
            aria-pressed={list.includes(n.id)}
            aria-label={`Selecionar vértice ${n.id}`}
          >
            {n.id}
          </button>
        ))}
      </div>
      {q.type === "partition" && (
        <div className="edu-buttons">
          {STUDY_PALETTE.slice(0, 6).map((c, i) => (
            <button
              key={c}
              style={{ borderColor: c, color: c }}
              disabled={disabled}
              aria-pressed={brush === i + 1}
              onClick={() => setBrush(i + 1)}
            >
              Grupo {i + 1}
            </button>
          ))}
        </div>
      )}
      {q.type === "edges" && (
        <div className="edu-buttons">
          {edges.map((e) => (
            <button
              key={e.id}
              disabled={disabled}
              aria-pressed={list.includes(e.id)}
              onClick={() => toggle(e.id)}
            >
              {e.label} · {e.from}–{e.to}
            </button>
          ))}
        </div>
      )}
      {["choice", "boolean"].includes(q.type) && (
        <fieldset className="edu-choices">
          <legend>Sua resposta</legend>
          {q.choices!.map((choice) => (
            <label key={choice}>
              <input
                type="radio"
                name={`answer-${q.id}`}
                disabled={disabled}
                checked={value === choice}
                onChange={() => onChange(choice)}
              />
              {choice}
            </label>
          ))}
        </fieldset>
      )}
      {q.type === "number" && (
        <label className="student-field">
          Resposta numérica
          <input
            value={
              typeof value === "string" || typeof value === "number"
                ? value
                : ""
            }
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            inputMode="decimal"
            autoComplete="off"
            placeholder={q.topic === "dijkstra" ? "Número ou ∞" : "Número"}
          />
        </label>
      )}
      {path && (
        <div className="edu-sequence">
          <p>{list.join(" → ") || "Escolha a primeira estação."}</p>
          <button
            disabled={disabled}
            onClick={() => onChange(list.slice(0, -1))}
          >
            Desfazer passo
          </button>
          <button disabled={disabled} onClick={() => onChange(blankAnswer(q))}>
            Limpar percurso
          </button>
        </div>
      )}
      {q.type === "list" &&
        g.nodes.map((n) => (
          <label className="student-field" key={n.id}>
            Vizinhos de {n.id}
            <input
              disabled={disabled}
              value={object[n.id] ?? ""}
              onChange={(e) => onChange({ ...object, [n.id]: e.target.value })}
              placeholder="B, C ou vazio"
            />
          </label>
        ))}
      {q.type === "matrix" && (
        <div className="edu-scroll">
          <table>
            <caption>
              {q.matrixKind === "incidence"
                ? "Incidência: linha = vértice, coluna = aresta"
                : "Adjacência: linha = origem, coluna = destino"}
            </caption>
            <thead>
              <tr>
                <th>↓ / →</th>
                {(q.matrixKind === "incidence" ? g.edges : g.nodes).map((c) => (
                  <th key={c.id}>{c.id}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {g.nodes.map((n) => (
                <tr key={n.id}>
                  <th>{n.id}</th>
                  {(q.matrixKind === "incidence" ? g.edges : g.nodes).map(
                    (c) => (
                      <td key={c.id}>
                        <input
                          aria-label={`Célula ${n.id} ${c.id}`}
                          type="number"
                          min={
                            q.matrixKind === "incidence" && g.directed ? -1 : 0
                          }
                          max={60}
                          value={object[`${n.id}:${c.id}`] ?? 0}
                          disabled={disabled}
                          onChange={(e) =>
                            onChange({
                              ...object,
                              [`${n.id}:${c.id}`]: e.target.value,
                            })
                          }
                        />
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <details>
        <summary>Convenções desta atividade</summary>
        <p>
          Grau não direcionado: laço conta 2; paralelas contam separadamente.
          Adjacência não direcionada: diagonal contém 2 por laço. Lista repete
          rótulos conforme multiplicidade. Incidência orientada: −1 na origem e
          +1 no destino; laço dirigido gera coluna zero. Seleções de conjuntos
          aceitam qualquer ordem. Uma resposta vazia pode ser correta quando não
          há elementos com a propriedade.
        </p>
      </details>
    </div>
  );
}
