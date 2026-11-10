import {
  ArrowRight,
  Flame,
  Play,
  Sparkles,
  Star,
  Swords,
  Trophy,
  Zap,
} from "lucide-react";
import type { Difficulty, Mode } from "@/lib/graph";
import { MODES } from "./modes";
import NexusScene from "./NexusScene";
const BRIEFS: Record<Mode, string> = {
  path: "ENCONTRE A ROTA",
  tree: "CONECTE OS SETORES",
  color: "DOMINE AS CORES",
  maze: "ENCONTRE A SAÍDA",
  euler: "NÃO DEIXE RASTROS",
  hamilton: "VISITE. NÃO REPITA.",
};
function ModeGlyph({ mode }: { mode: Mode }) {
  const nodes = [
    [18, 60],
    [58, 25],
    [62, 95],
    [115, 60],
    [160, 22],
    [165, 98],
    [205, 60],
  ];
  const pairs =
    mode === "tree"
      ? [
          [0, 1],
          [0, 2],
          [1, 3],
          [3, 4],
          [3, 5],
          [5, 6],
        ]
      : [
          [0, 1],
          [0, 2],
          [1, 3],
          [2, 3],
          [3, 4],
          [3, 5],
          [4, 6],
          [5, 6],
        ];
  return (
    <svg className="mode-glyph" viewBox="0 0 225 120" aria-hidden="true">
      {pairs.map(([a, b], i) => (
        <line
          key={i}
          x1={nodes[a][0]}
          y1={nodes[a][1]}
          x2={nodes[b][0]}
          y2={nodes[b][1]}
          className={i % 3 === 0 ? "highlight" : ""}
        />
      ))}
      {nodes.map(([cx, cy], i) => (
        <g key={i}>
          <circle
            cx={cx}
            cy={cy}
            r={mode === "color" ? 8 : 6}
            className={
              mode === "color"
                ? `color-${i % 3}`
                : i % 3 === 0
                  ? "highlight"
                  : ""
            }
          />
          {mode === "path" && i % 3 === 0 && (
            <circle cx={cx} cy={cy} r="12" className="glyph-halo" />
          )}
        </g>
      ))}
    </svg>
  );
}
type Props = {
  mode: Mode;
  difficulty: Difficulty;
  level: number;
  xp: number;
  dailyDone: boolean;
  onMode: (mode: Mode) => void;
  onDifficulty: (difficulty: Difficulty) => void;
  onPlay: () => void;
  onDuel: () => void;
  onDaily: () => void;
  onCircuit: () => void;
  onLearn: () => void;
};
export default function GameLobby({
  mode,
  difficulty,
  level,
  xp,
  dailyDone,
  onMode,
  onDifficulty,
  onPlay,
  onDuel,
  onDaily,
  onCircuit,
  onLearn,
}: Props) {
  return (
    <div className="game-lobby">
      <section className="lobby-hero">
        <div className="lobby-copy">
          <div className="lobby-eyebrow">
            <span />
            ESTRATÉGIA EM ESTADO PURO
          </div>
          <h1>
            GRAPH
            <span>
              WARS<span className="title-dot">.</span>
            </span>
          </h1>
          <p>
            Cada conexão muda o jogo.
            <br />
            Encontre a rota. Domine a arena.
          </p>
          <div className="lobby-hero-actions">
            <button className="button play-button" onClick={onPlay}>
              <Play size={17} fill="currentColor" />
              JOGAR AGORA
              <ArrowRight size={19} />
            </button>
            <button className="button duel-button" onClick={onDuel}>
              <Swords size={19} />
              DESAFIAR AMIGO
            </button>
          </div>
          <span className="lobby-free">
            <i />6 MODOS <b>/</b> SOLO & MULTIPLAYER <b>/</b> SEM CADASTRO
          </span>
        </div>
        <div className="lobby-art">
          <NexusScene />
          <span className="arena-coordinate top">SETOR 07 / NEXUS</span>
          <span className="arena-coordinate bottom">
            <i />
            SEU PRÓXIMO CAMPO DE BATALHA
          </span>
          <div className="art-crosshair one" />
          <div className="art-crosshair two" />
        </div>
        <div className="hero-rail">
          <span>01 / CONECTAR</span>
          <span>02 / SUPERAR</span>
          <span>03 / CONQUISTAR</span>
        </div>
      </section>
      <button className="study-lobby-invite" onClick={onLearn}>
        <span>
          <Sparkles size={21} />
          <span>
            <small>NOVO · ACADEMIA DE GRAFOS</small>
            <strong>Sua prova também pode virar um jogo.</strong>
            <span>
              Dijkstra, coloração, digrafos, topologia, fluxo e Hamilton.
            </span>
          </span>
        </span>
        <b>
          ESTUDAR E JOGAR
          <ArrowRight size={18} />
        </b>
      </button>
      <section className="mission-selection" aria-label="Modos de jogo">
        <div className="selection-heading">
          <div>
            <span className="section-index">// SELEÇÃO DE MISSÃO</span>
            <h2>Escolha seu campo de batalha.</h2>
          </div>
          <div className="difficulty-picker" aria-label="Dificuldade">
            {(
              [
                ["beginner", "Iniciante"],
                ["intermediate", "Intermediário"],
                ["advanced", "Avançado"],
              ] as const
            ).map(([value, label], i) => (
              <button
                key={value}
                className={difficulty === value ? "selected" : ""}
                onClick={() => onDifficulty(value)}
                aria-pressed={difficulty === value}
              >
                <span>
                  {Array.from({ length: i + 1 }, (_, j) => (
                    <Star key={j} size={9} fill="currentColor" />
                  ))}
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mission-grid">
          {MODES.map((m, i) => (
            <button
              key={m.id}
              className={`mission-tile ${m.color} ${mode === m.id ? "selected" : ""}`}
              onClick={() => onMode(m.id)}
              aria-pressed={mode === m.id}
              aria-label={m.title}
            >
              <span className="tile-number">0{i + 1}</span>
              <span className="tile-icon">
                <m.icon size={22} />
              </span>
              <span className="tile-copy">
                <span>{BRIEFS[m.id]}</span>
                <strong>{m.title}</strong>
                <small>{m.description}</small>
              </span>
              <ModeGlyph mode={m.id} />
              <span className="tile-corner">
                {mode === m.id ? (
                  <Sparkles size={14} />
                ) : (
                  <ArrowRight size={15} />
                )}
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="lobby-bottom">
        <button className="lobby-event daily-event" onClick={onDaily}>
          <span className="event-icon">
            <Flame size={26} />
          </span>
          <div>
            <span>MISSÃO DIÁRIA</span>
            <h3>
              {dailyDone
                ? "Missão cumprida. Respeito."
                : "Um novo dia. Uma nova conquista."}
            </h3>
            <p>
              {dailyDone
                ? "Volte amanhã para a próxima conexão."
                : "O desafio muda. Sua estratégia evolui."}
            </p>
          </div>
          <ArrowRight size={20} />
        </button>
        <button className="lobby-event circuit-event" onClick={onCircuit}>
          <span className="event-icon">
            <Trophy size={24} />
          </span>
          <div>
            <span>CIRCUITO SOLO</span>
            <h3>Três rodadas. Mostre do que é capaz.</h3>
            <p>Caminho mínimo, árvore mínima e coloração.</p>
          </div>
          <ArrowRight size={20} />
        </button>
        <div className="lobby-player-level">
          <span className="level-hex">
            <Zap size={17} />
          </span>
          <div>
            <span>SEU NÍVEL</span>
            <strong>{String(level).padStart(2, "0")}</strong>
          </div>
          <div className="lobby-xp-track">
            <span>
              <b>{(xp % 3000).toLocaleString("pt-BR")} XP</b>
              <small>3.000</small>
            </span>
            <div>
              <i style={{ width: `${((xp % 3000) / 3000) * 100}%` }} />
            </div>
            <button onClick={onLearn}>
              Aprimorar minha estratégia
              <ArrowRight size={11} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
