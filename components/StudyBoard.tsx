"use client";
import { useId, useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw, Scan } from "lucide-react";
import type { StudyGraph, StudyNode } from "@/lib/study/types";
export const STUDY_PALETTE = [
  "#b38aff",
  "#f5b95c",
  "#47d8b5",
  "#f08bae",
  "#69b7ff",
  "#e1e780",
  "#ee8a63",
  "#bdc7d9",
];
export type BoardEdge = {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  highlight?: boolean;
  color?: string;
};
type Props = {
  graph: StudyGraph;
  onNode: (id: string) => void;
  onEdge?: (id: string) => void;
  selectedNodes?: string[];
  selectedEdges?: string[];
  nodeColors?: Record<string, number>;
  edgeColors?: Record<string, number>;
  badges?: Record<string, string>;
  edges?: BoardEdge[];
  weighted?: boolean;
  disabled?: boolean;
  focus?: string;
  label?: string;
};
export default function StudyBoard({
  graph,
  onNode,
  onEdge,
  selectedNodes = [],
  selectedEdges = [],
  nodeColors = {},
  edgeColors = {},
  badges = {},
  edges,
  weighted = false,
  disabled = false,
  focus,
  label = "Grafo da missão",
}: Props) {
  const [positions, setPositions] = useState<StudyNode[]>(graph.nodes),
    [expanded, setExpanded] = useState(false),
    [zoom, setZoom] = useState(1),
    [fit, setFit] = useState(false);
  const svg = useRef<SVGSVGElement>(null),
    drag = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(
      null,
    );
  const marker = useId().replaceAll(":", "");
  const display: BoardEdge[] =
    edges ??
    graph.edges.map((e) => ({
      id: e.id,
      from: e.from,
      to: e.to,
      label: weighted ? String(e.weight) : undefined,
    }));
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
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      matrix.inverse(),
    );
    setPositions((old) =>
      old.map((n) =>
        n.id === drag.current?.id
          ? {
              ...n,
              x: Math.max(38, Math.min(582, p.x)),
              y: Math.max(45, Math.min(338, p.y)),
            }
          : n,
      ),
    );
  }
  return (
    <div className={`study-board ${expanded ? "expanded" : ""}`}>
      <div className="study-board-title">
        <span>
          <i />
          CAMPO DE ESTUDO
        </span>
        <small>
          {graph.nodes.length} vértices · {graph.edges.length}{" "}
          {graph.directed ? "arcos" : "arestas"}
        </small>
      </div>
      <div
        className="study-viewport"
        tabIndex={0}
        aria-label="Grafo: deslize a área livre para explorar ou use Ajustar visualização"
      >
        <svg
          ref={svg}
          viewBox="0 0 620 390"
          role="img"
          aria-label={label}
          style={{
            width: fit ? "100%" : `${zoom * 100}%`,
            height: fit && expanded ? "100%" : undefined,
            minWidth: fit ? 0 : 560 * zoom,
          }}
        >
          <defs>
            <marker
              id={marker}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
              markerUnits="strokeWidth"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke" />
            </marker>
            <pattern
              id={`${marker}-grid`}
              width="22"
              height="22"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="1" cy="1" r=".8" fill="#3b4966" />
            </pattern>
          </defs>
          <rect
            width="620"
            height="390"
            fill={`url(#${marker}-grid)`}
            opacity=".35"
          />
          {display.map((e) => {
            const a = node(e.from),
              b = node(e.to);
            if (!a || !b) return null;
            const dx = b.x - a.x,
              dy = b.y - a.y,
              d = Math.max(1, Math.hypot(dx, dy)),
              reverse = display.some(
                (other) => other.from === e.to && other.to === e.from,
              ),
              peers = display.filter(
                (other) => other.from === e.from && other.to === e.to,
              ),
              parallel = peers.findIndex((other) => other.id === e.id),
              bend =
                (reverse ? 24 : 0) + (parallel - (peers.length - 1) / 2) * 55,
              mx = (a.x + b.x) / 2 - (dy / d) * bend,
              my =
                e.from === e.to
                  ? a.y - 70 - parallel * 20
                  : (a.y + b.y) / 2 + (dx / d) * bend;
            const start = { x: a.x + (dx / d) * 27, y: a.y + (dy / d) * 27 },
              end = { x: b.x - (dx / d) * 29, y: b.y - (dy / d) * 29 };
            const shape =
              e.from === e.to
                ? `M ${a.x - 15} ${a.y - 17} C ${a.x - 70 - parallel * 20} ${a.y - 90 - parallel * 20}, ${a.x + 70 + parallel * 20} ${a.y - 90 - parallel * 20}, ${a.x + 15} ${a.y - 17}`
                : `M ${start.x} ${start.y} Q ${mx} ${my} ${end.x} ${end.y}`;
            const selected = selectedEdges.includes(e.id),
              color =
                e.color ??
                STUDY_PALETTE[edgeColors[e.id]] ??
                (selected
                  ? "#c3ef8a"
                  : focus
                    ? e.to === focus
                      ? "#6cbcf4"
                      : e.from === focus
                        ? "#e8b56d"
                        : "#33445f"
                    : e.highlight
                      ? "#ae8ae3"
                      : "#59708e");
            return (
              <g
                key={e.id}
                className={`study-edge ${selected ? "is-selected" : ""} ${e.dashed ? "residual-reverse" : ""}`}
                role={onEdge ? "button" : undefined}
                aria-label={`${graph.directed ? "Arco" : "Aresta"} ${e.from}${graph.directed ? " → " : "–"}${e.to}${e.label ? `, ${e.label}` : ""}`}
                tabIndex={onEdge && !disabled ? 0 : undefined}
                aria-pressed={onEdge ? selected : undefined}
                onClick={() => {
                  if (!disabled) onEdge?.(e.id);
                }}
                onKeyDown={(event) => {
                  if (
                    !disabled &&
                    onEdge &&
                    ["Enter", " "].includes(event.key)
                  ) {
                    event.preventDefault();
                    onEdge(e.id);
                  }
                }}
              >
                <path
                  d={shape}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="22"
                />
                <path
                  d={shape}
                  fill="none"
                  stroke={color}
                  strokeWidth={
                    selected || edgeColors[e.id] !== undefined ? 3.5 : 2
                  }
                  strokeDasharray={e.dashed ? "6 5" : undefined}
                  markerEnd={graph.directed ? `url(#${marker})` : undefined}
                  pointerEvents="none"
                />
                {e.label && (
                  <g pointerEvents="none">
                    <rect
                      x={mx - 24}
                      y={my - 12}
                      width="48"
                      height="24"
                      rx="6"
                      fill="#111c30"
                      stroke={color}
                      strokeWidth=".8"
                    />
                    <text
                      x={mx}
                      y={my + 5}
                      textAnchor="middle"
                      fill="#e1e9f6"
                      fontSize="14"
                    >
                      {e.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
          {positions.map((n) => {
            const picked = selectedNodes.includes(n.id),
              color =
                STUDY_PALETTE[nodeColors[n.id]] ??
                (n.id === focus ? "#d6b77b" : picked ? "#bded88" : "#b596e2");
            return (
              <g
                key={n.id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-label={`Vértice ${n.id}${badges[n.id] ? `, ${badges[n.id]}` : ""}`}
                aria-pressed={picked}
                className={`study-node ${picked ? "is-selected" : ""}`}
                onPointerDown={(event) => {
                  drag.current = {
                    id: n.id,
                    x: event.clientX,
                    y: event.clientY,
                    moved: false,
                  };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={move}
                onPointerCancel={() => {
                  drag.current = null;
                }}
                onPointerUp={() => {
                  if (drag.current && !drag.current.moved && !disabled)
                    onNode(n.id);
                  drag.current = null;
                }}
                onKeyDown={(event) => {
                  if (["Enter", " "].includes(event.key)) {
                    event.preventDefault();
                    if (!disabled) onNode(n.id);
                  } else if (event.key.startsWith("Arrow")) {
                    event.preventDefault();
                    setPositions((old) =>
                      old.map((v) =>
                        v.id !== n.id
                          ? v
                          : {
                              ...v,
                              x: Math.max(
                                38,
                                Math.min(
                                  582,
                                  v.x +
                                    (event.key === "ArrowRight"
                                      ? 10
                                      : event.key === "ArrowLeft"
                                        ? -10
                                        : 0),
                                ),
                              ),
                              y: Math.max(
                                45,
                                Math.min(
                                  338,
                                  v.y +
                                    (event.key === "ArrowDown"
                                      ? 10
                                      : event.key === "ArrowUp"
                                        ? -10
                                        : 0),
                                ),
                              ),
                            },
                      ),
                    );
                  }
                }}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r="33"
                  fill="transparent"
                  style={{ touchAction: "none" }}
                />
                <path
                  d={`M ${n.x - 23} ${n.y + 17} L ${n.x} ${n.y + 6} L ${n.x + 23} ${n.y + 17} L ${n.x} ${n.y + 31} Z`}
                  fill="#24233d"
                  stroke={color}
                  opacity=".7"
                  pointerEvents="none"
                />
                <circle
                  cx={n.x}
                  cy={n.y}
                  r="23"
                  fill={
                    nodeColors[n.id] !== undefined
                      ? color
                      : picked
                        ? "#30402d"
                        : "#18223a"
                  }
                  stroke={color}
                  strokeWidth={picked ? 3 : 1.7}
                  pointerEvents="none"
                />
                <text
                  x={n.x}
                  y={n.y + 6}
                  textAnchor="middle"
                  fontSize="18"
                  fill={nodeColors[n.id] !== undefined ? "#101627" : "#edf0fb"}
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {n.id}
                </text>
                {badges[n.id] && (
                  <text
                    x={n.x}
                    y={n.y + 48}
                    textAnchor="middle"
                    fontSize="13"
                    fill="#c8d6ec"
                    pointerEvents="none"
                  >
                    {badges[n.id]}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="study-board-bottom">
        <small>
          {graph.directed
            ? "Siga a ponta das setas."
            : "Deslize a área livre para explorar; arraste os vértices para reorganizar."}
        </small>
        <button
          aria-label="Diminuir zoom do grafo"
          disabled={!fit && zoom <= 0.65}
          onClick={() => {
            setFit(false);
            setZoom((z) => Math.max(0.65, z - 0.15));
          }}
        >
          <Minus size={16} />
        </button>
        <button
          aria-label="Aumentar zoom do grafo"
          disabled={!fit && zoom >= 1.6}
          onClick={() => {
            setFit(false);
            setZoom((z) => Math.min(1.6, z + 0.15));
          }}
        >
          <Plus size={16} />
        </button>
        <button
          aria-label="Ajustar visualização do grafo"
          aria-pressed={fit}
          onClick={() => {
            setFit(!fit);
            setZoom(1);
          }}
        >
          <Scan size={16} />
        </button>
        <button
          aria-label={expanded ? "Reduzir grafo" : "Ampliar grafo"}
          onClick={() => setExpanded(!expanded)}
        >
          <Maximize2 size={15} />
        </button>
        <button
          aria-label="Reorganizar vértices"
          onClick={() => setPositions(graph.nodes)}
        >
          <RotateCcw size={15} />
        </button>
      </div>
    </div>
  );
}
