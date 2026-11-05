"use client";
import { useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw, Undo2 } from "lucide-react";
import { edgeBetween, type Graph, type Mode, type Vertex } from "@/lib/graph";

export const PALETTE = ["#8b5cf6", "#f59e0b", "#25b5a1", "#ec668e", "#3d8fe8"];
type Props = {
  graph: Graph;
  mode: Mode;
  path: string[];
  selected: string[];
  colors: Record<string, number>;
  solved: boolean;
  onNode: (id: string) => void;
  onEdge: (id: string) => void;
  onUndo: () => void;
  onReset: () => void;
};
export default function GraphBoard({
  graph,
  mode,
  path,
  selected,
  colors,
  solved,
  onNode,
  onEdge,
  onUndo,
  onReset,
}: Props) {
  const [positions, setPositions] = useState<Vertex[]>(graph.nodes);
  const [zoom, setZoom] = useState(1);
  const group = useRef<SVGGElement>(null);
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const selectedIds =
    mode === "path"
      ? path.slice(1).map((id, i) => edgeBetween(graph, path[i], id)?.id)
      : selected;
  const node = (id: string) => positions.find((n) => n.id === id)!;
  function move(event: React.PointerEvent<SVGGElement>) {
    if (!drag.current) return;
    if (
      Math.hypot(
        event.clientX - drag.current.x,
        event.clientY - drag.current.y,
      ) > 5
    )
      drag.current.moved = true;
    if (!drag.current.moved) return;
    const matrix = group.current?.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    setPositions((old) =>
      old.map((n) =>
        n.id === drag.current?.id
          ? {
              ...n,
              x: Math.max(40, Math.min(820, point.x)),
              y: Math.max(45, Math.min(395, point.y)),
            }
          : n,
      ),
    );
  }
  return (
    <div className={`graph-board ${solved ? "is-solved" : ""}`}>
      <div className="board-top">
        <span>
          <i className="live-dot" /> GRAFO INTERATIVO
        </span>
        <span>
          {graph.nodes.length} vértices <b>·</b> {graph.edges.length} arestas
        </span>
      </div>
      <svg
        className="graph-svg"
        viewBox="0 0 860 440"
        aria-label={`Grafo interativo para ${mode === "path" ? "caminho mínimo" : mode === "tree" ? "árvore mínima" : "coloração"}`}
      >
        <defs>
          <pattern
            id="dots"
            width="22"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r="1" fill="#d7d9e1" />
          </pattern>
          <filter id="nodeShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow
              dx="0"
              dy="3"
              stdDeviation="5"
              floodColor="#29223d"
              floodOpacity=".09"
            />
          </filter>
        </defs>
        <rect width="860" height="440" fill="url(#dots)" />
        <g
          ref={group}
          transform={`translate(${430 * (1 - zoom)} ${220 * (1 - zoom)}) scale(${zoom})`}
        >
          {graph.edges.map((edge) => {
            const a = node(edge.a),
              b = node(edge.b);
            const active = selectedIds.includes(edge.id);
            const conflict =
              mode === "color" &&
              colors[edge.a] !== undefined &&
              colors[edge.a] === colors[edge.b];
            const mx = (a.x + b.x) / 2,
              my = (a.y + b.y) / 2;
            return (
              <g
                key={edge.id}
                className={`graph-edge ${active ? "selected" : ""} ${conflict ? "conflict" : ""}`}
                tabIndex={mode === "color" ? -1 : 0}
                role={mode === "color" ? undefined : "button"}
                aria-label={`Aresta ${edge.a}–${edge.b}, peso ${edge.weight}${active ? ", selecionada" : ""}`}
                aria-pressed={active}
                onClick={() => !solved && onEdge(edge.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!solved) onEdge(edge.id);
                  }
                }}
              >
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className="edge-hit"
                />
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  className="edge-line"
                />
                {mode !== "color" && (
                  <g>
                    <rect
                      x={mx - 13}
                      y={my - 13}
                      width="26"
                      height="26"
                      rx="8"
                      className="weight-bg"
                    />
                    <text x={mx} y={my + 5} className="edge-weight">
                      {edge.weight}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {positions.map((n) => {
            const start = mode === "path" && n.id === graph.start,
              end = mode === "path" && n.id === graph.end;
            const active =
              mode === "path"
                ? path.includes(n.id)
                : mode === "tree"
                  ? graph.edges.some(
                      (e) =>
                        selected.includes(e.id) &&
                        (e.a === n.id || e.b === n.id),
                    )
                  : colors[n.id] !== undefined;
            const fill =
              mode === "color" && colors[n.id] !== undefined
                ? PALETTE[colors[n.id]]
                : undefined;
            return (
              <g
                key={n.id}
                className={`graph-node ${active ? "active" : ""} ${start ? "start" : ""} ${end ? "end" : ""}`}
                style={{ "--node-color": fill } as React.CSSProperties}
                role="button"
                tabIndex={0}
                aria-label={`Vértice ${n.id}${start ? ", início" : end ? ", destino" : ""}${mode === "color" && colors[n.id] !== undefined ? `, cor ${colors[n.id] + 1}` : ""}`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  drag.current = {
                    id: n.id,
                    x: e.clientX,
                    y: e.clientY,
                    moved: false,
                  };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }}
                onPointerMove={move}
                onPointerUp={() => {
                  if (drag.current && !drag.current.moved && !solved)
                    onNode(n.id);
                  drag.current = null;
                }}
                onPointerCancel={() => {
                  drag.current = null;
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (!solved) onNode(n.id);
                  }
                }}
              >
                <circle cx={n.x} cy={n.y} r="54" fill="transparent" />
                {(start || end) && (
                  <circle cx={n.x} cy={n.y} r="36" className="node-halo" />
                )}
                <circle
                  cx={n.x}
                  cy={n.y}
                  r="26"
                  className="node-circle"
                  filter="url(#nodeShadow)"
                />
                <text x={n.x} y={n.y + 6} className="node-letter">
                  {n.id}
                </text>
                {(start || end) && (
                  <text x={n.x} y={n.y + 57} className="node-caption">
                    {start ? "INÍCIO" : "DESTINO"}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="board-bottom">
        <div className="legend">
          <span>
            <i className="legend-point purple" />
            {mode === "color"
              ? "Colorido"
              : mode === "tree"
                ? "Selecionado"
                : "Seu caminho"}
          </span>
          <span>
            <i className="legend-point" />
            {mode === "color" ? "Sem cor" : "Disponível"}
          </span>
        </div>
        <div className="board-tools">
          <button
            title="Desfazer última ação"
            aria-label="Desfazer última ação"
            onClick={onUndo}
            disabled={solved}
          >
            <Undo2 size={16} />
          </button>
          <button
            title="Limpar solução"
            aria-label="Limpar solução"
            onClick={onReset}
            disabled={solved}
          >
            <RotateCcw size={16} />
          </button>
          <i />
          <button
            title="Diminuir zoom"
            aria-label="Diminuir zoom"
            onClick={() => setZoom((z) => Math.max(0.65, z - 0.15))}
          >
            <Minus size={16} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            onClick={() => setZoom((z) => Math.min(1.5, z + 0.15))}
          >
            <Plus size={16} />
          </button>
          <button
            title="Ajustar grafo"
            aria-label="Ajustar grafo"
            onClick={() => {
              setZoom(1);
              setPositions(graph.nodes);
            }}
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
