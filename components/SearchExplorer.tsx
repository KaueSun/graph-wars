"use client";
import { useMemo, useState } from "react";
import { ArrowRight, Play, RotateCcw } from "lucide-react";
import type { Graph } from "@/lib/graph";
import { explorationOrder } from "@/lib/challenges";
export default function SearchExplorer({ graph }: { graph: Graph }) {
  const [algorithm, setAlgorithm] = useState<"bfs" | "dfs">("bfs");
  const [step, setStep] = useState(0);
  const order = useMemo(
    () => explorationOrder(graph, algorithm),
    [graph, algorithm],
  );
  return (
    <details className="search-explorer">
      <summary>Veja como BFS e DFS exploram estas salas</summary>
      <div className="search-explorer-body">
        <div className="search-switch">
          <button
            className={algorithm === "bfs" ? "picked" : ""}
            onClick={() => {
              setAlgorithm("bfs");
              setStep(0);
            }}
          >
            BFS · por camadas
          </button>
          <button
            className={algorithm === "dfs" ? "picked" : ""}
            onClick={() => {
              setAlgorithm("dfs");
              setStep(0);
            }}
          >
            DFS · por ramo
          </button>
        </div>
        <p>
          {algorithm === "bfs"
            ? "Uma fila guarda as próximas salas. Os vizinhos mais próximos são explorados primeiro."
            : "Uma pilha mantém o ramo atual. A busca vai até o fim antes de voltar."}{" "}
          Salas bloqueadas são ignoradas. Esta demonstração explora as salas; a
          solução também precisa controlar a chave.
        </p>
        <div className="path-chips search-chips">
          {order.slice(0, step).map((id, i) => (
            <span key={id}>
              {i > 0 && <ArrowRight size={12} />}
              <b className={i === step - 1 ? "current" : ""}>{id}</b>
            </span>
          ))}
          {!step && <small>Avance para descobrir a primeira sala.</small>}
        </div>
        <div className="search-controls">
          <span>
            {step} / {order.length} salas exploradas
          </span>
          <button aria-label="Reiniciar exploração" onClick={() => setStep(0)}>
            <RotateCcw size={14} />
          </button>
          <button
            onClick={() => setStep((s) => Math.min(order.length, s + 1))}
            disabled={step === order.length}
          >
            <Play size={13} />
            Próximo passo
          </button>
        </div>
      </div>
    </details>
  );
}
