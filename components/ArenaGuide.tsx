import { ArrowRight, ShieldCheck } from "lucide-react";
import type { Mode } from "@/lib/graph";
import { MODES } from "./modes";
export default function ArenaGuide({
  onPlay,
}: {
  onPlay: (mode: Mode) => void;
}) {
  return (
    <section className="learn-grid">
      {MODES.map((m, i) => (
        <article className="learn-card" key={m.id}>
          <span className={`mode-icon ${m.color}`}>
            <m.icon size={24} />
          </span>
          <span className="learn-index">0{i + 1}</span>
          <h2>{m.title}</h2>
          <p>{m.lesson}</p>
          <div className="learn-algorithm">
            <span>COMO PENSAR</span>
            <p>{m.algorithm}</p>
          </div>
          <button className="button white" onClick={() => onPlay(m.id)}>
            Experimentar na prática
            <ArrowRight size={16} />
          </button>
        </article>
      ))}
      <div className="coming-modes">
        <span>
          <ShieldCheck size={19} />
          Sua estratégia tem uma referência.
        </span>
        <p>
          Cada solução é verificada por um algoritmo ou pelas condições
          matemáticas do desafio.
        </p>
        <span className="soon-badge">6 MODOS DISPONÍVEIS</span>
      </div>
    </section>
  );
}
