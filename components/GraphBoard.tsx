"use client";
import { useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw, Undo2 } from "lucide-react";
import { edgeBetween, type Graph, type Mode, type Vertex } from "@/lib/graph";
import { hasWeights, isRouteMode } from "@/lib/challenges";
import { MODES } from "./modes";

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
  const [fit, setFit] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const group = useRef<SVGGElement>(null);
  const drag = useRef<{
    id: string;
    x: number;
    y: number;
    moved: boolean;
  } | null>(null);
  const selectedIds = isRouteMode(mode)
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
    <div
      className={`graph-board ${solved ? "is-solved" : ""} ${expanded ? "is-expanded" : ""}`}
    >
      <div className="board-top">
        <span>
          <i className="live-dot" /> CAMPO DE BATALHA
        </span>
        <span>
          {graph.nodes.length} vértices <b>·</b> {graph.edges.length} arestas
        </span>
      </div>
      <div
        className="board-viewport"
        tabIndex={0}
        aria-label="Campo de batalha, role para explorar quando ampliado"
      >
        <svg
          className="graph-svg"
          style={{
            width: fit ? "100%" : `${zoom * 100}%`,
            height: fit && expanded ? "100%" : undefined,
            minWidth: fit ? 0 : 660 * zoom,
          }}
          viewBox="0 0 860 440"
          aria-label={`Grafo interativo para ${MODES.find((m) => m.id === mode)?.title}`}
        >
          <defs>
            <pattern
              id="dots"
              width="22"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r="1" fill="#46506d" fillOpacity=".4" />
            </pattern>
            <filter
              id="nodeShadow"
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="5"
                floodColor="#8a5cf5"
                floodOpacity=".4"
              />
            </filter>
          </defs>
          <rect width="860" height="440" fill="url(#dots)" />
          <g ref={group}>
            {graph.edges.map((edge) => {
              const a = node(edge.a),
                b = node(edge.b);
              const active = selectedIds.includes(edge.id);
              const blocked =
                mode === "maze" &&
                (graph.blocked?.includes(edge.a) ||
                  graph.blocked?.includes(edge.b));
              const conflict =
                mode === "color" &&
                colors[edge.a] !== undefined &&
                colors[edge.a] === colors[edge.b];
              const mx = (a.x + b.x) / 2,
                my = (a.y + b.y) / 2;
              return (
                <g
                  key={edge.id}
                  className={`graph-edge ${active ? "selected" : ""} ${conflict ? "conflict" : ""} ${blocked ? "blocked" : ""}`}
                  tabIndex={mode === "color" ? -1 : 0}
                  role={mode === "color" ? undefined : "button"}
                  aria-label={`Aresta ${edge.a}–${edge.b}${hasWeights(mode) ? `, peso ${edge.weight}` : ""}${active ? ", selecionada" : ""}`}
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
                  {hasWeights(mode) && (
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
              const start = isRouteMode(mode) && n.id === graph.start,
                end = isRouteMode(mode) && n.id === graph.end;
              const blocked = mode === "maze" && graph.blocked?.includes(n.id);
              const checkpoint = mode === "maze" && n.id === graph.checkpoint;
              const active = isRouteMode(mode)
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
                  className={`graph-node ${active ? "active" : ""} ${start ? "start" : ""} ${end ? "end" : ""} ${blocked ? "blocked" : ""} ${isRouteMode(mode) && path.at(-1) === n.id ? "current-position" : ""}`}
                  style={{ "--node-color": fill } as React.CSSProperties}
                  role="button"
                  tabIndex={0}
                  aria-label={`Vértice ${n.id}${start ? ", início" : end ? ", destino" : ""}${blocked ? ", bloqueado" : ""}${checkpoint ? ", chave" : ""}${mode === "color" && colors[n.id] !== undefined ? `, cor ${colors[n.id] + 1}` : ""}`}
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
                  <circle cx={n.x} cy={n.y} r="36" fill="transparent" />
                  <ellipse
                    className="node-ground-shadow"
                    cx={n.x}
                    cy={n.y + 31}
                    rx="34"
                    ry="13"
                  />
                  <path
                    className="node-plinth"
                    d={`M${n.x - 28} ${n.y + 21}L${n.x} ${n.y + 5}L${n.x + 28} ${n.y + 21}V${n.y + 29}L${n.x} ${n.y + 45}L${n.x - 28} ${n.y + 29}Z`}
                  />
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
                  {checkpoint && (
                    <>
                      <circle
                        cx={n.x + 20}
                        cy={n.y - 20}
                        r="10"
                        fill={path.includes(n.id) ? "#c7f58a" : "#ffc86a"}
                      />
                      <text x={n.x} y={n.y + 48} className="node-caption">
                        {path.includes(n.id) ? "COLETADA" : "CHAVE"}
                      </text>
                    </>
                  )}
                  {blocked && (
                    <text x={n.x} y={n.y + 45} className="node-caption">
                      BLOQUEADA
                    </text>
                  )}
                  {mode === "maze" && path.at(-1) === n.id && (
                    <circle
                      cx={n.x - 20}
                      cy={n.y - 20}
                      r="8"
                      fill="#e5b56a"
                      stroke="white"
                      strokeWidth="3"
                    />
                  )}
                  {(start || end) && (
                    <text x={n.x} y={n.y + 57} className="node-caption">
                      {start && end
                        ? "INÍCIO / FIM"
                        : start
                          ? "INÍCIO"
                          : "DESTINO"}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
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
            aria-label={expanded ? "Encolher campo" : "Ampliar campo"}
            title={expanded ? "Encolher campo" : "Ampliar campo"}
            aria-pressed={expanded}
            onClick={() => setExpanded(!expanded)}
          >
            <Maximize2 size={16} />
          </button>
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
            onClick={() => {
              setFit(false);
              setZoom((z) => Math.max(0.65, z - 0.15));
            }}
          >
            <Minus size={16} />
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            title="Aumentar zoom"
            aria-label="Aumentar zoom"
            onClick={() => {
              setFit(false);
              setZoom((z) => Math.min(1.5, z + 0.15));
            }}
          >
            <Plus size={16} />
          </button>
          <button
            title="Ajustar grafo"
            aria-label="Ajustar grafo"
            onClick={() => {
              setZoom(1);
              setFit(true);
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
