import {
  BookOpen,
  Flame,
  Gamepad2,
  History,
  House,
  Medal,
  Network,
  MoreHorizontal,
  Swords,
  UserRound,
  Zap,
} from "lucide-react";
import AudioControls from "./AudioControls";
import type { GameAudio } from "./useGameSound";
import type { Page } from "@/lib/navigation";
type Props = {
  page: string;
  name: string;
  level: number;
  xp: number;
  audio: GameAudio;
  onNavigate: (page: Page) => void;
};
export default function GameHeader({
  page,
  name,
  level,
  xp,
  audio,
  onNavigate,
}: Props) {
  return (
    <header className="game-header">
      <div className="game-header-inner">
        <button
          className="game-brand"
          onClick={() => onNavigate("home")}
          aria-label="Graph Wars, início"
        >
          <span className="game-brand-emblem">
            <Network size={25} />
          </span>
          <span>
            GRAPH<span>WARS</span>
            <small>THE MIND IS YOUR WEAPON</small>
          </span>
        </button>
        <nav className="game-nav" aria-label="Menu do jogo">
          <button
            className={page === "home" ? "selected" : ""}
            aria-current={page === "home" ? "page" : undefined}
            onClick={() => onNavigate("home")}
          >
            <House size={15} />
            INÍCIO
          </button>
          <button
            className={page === "learn" ? "selected" : ""}
            aria-current={page === "learn" ? "page" : undefined}
            onClick={() => onNavigate("learn")}
          >
            <BookOpen size={15} />
            ACADEMIA
          </button>
          <button
            className={page === "arena" ? "selected" : ""}
            aria-current={page === "arena" ? "page" : undefined}
            onClick={() => onNavigate("arena")}
          >
            <Gamepad2 size={15} /> JOGAR
          </button>
          <button
            className={page === "duel" ? "selected" : ""}
            aria-current={page === "duel" ? "page" : undefined}
            onClick={() => onNavigate("duel")}
          >
            <Swords size={15} />
            SALAS
          </button>
          <button
            className={page === "daily" ? "selected" : ""}
            aria-current={page === "daily" ? "page" : undefined}
            aria-label="Missão diária"
            onClick={() => onNavigate("daily")}
          >
            <Flame size={15} />
            <span className="nav-label-long">MISSÃO DIÁRIA</span>
            <span className="nav-label-short" aria-hidden="true">
              DIÁRIA
            </span>
          </button>
          <button
            className={page === "ranking" ? "selected" : ""}
            aria-current={page === "ranking" ? "page" : undefined}
            onClick={() => onNavigate("ranking")}
          >
            <Medal size={15} />
            RANKING
          </button>
        </nav>
        <div className="game-header-tools">
          <button
            className="game-icon-button history-access"
            aria-label="Abrir histórico"
            title="Histórico"
            onClick={() => onNavigate("history")}
          >
            <History size={17} />
          </button>
          <details
            className="header-activity"
            onBlur={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              )
                event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary
              className="game-icon-button"
              aria-label="Histórico e progresso"
            >
              <MoreHorizontal size={20} />
            </summary>
            <div className="header-activity-panel">
              <p>
                <Zap size={16} />
                <strong>{xp.toLocaleString("pt-BR")} XP</strong> · Nível {level}
              </p>
              <button
                onClick={(event) => {
                  event.currentTarget
                    .closest("details")
                    ?.removeAttribute("open");
                  onNavigate("history");
                }}
              >
                <History size={18} /> Ver histórico
              </button>
            </div>
          </details>
          <AudioControls audio={audio} />
          <span className="game-xp">
            <Zap size={13} />
            {xp.toLocaleString("pt-BR")}
            <small>XP</small>
          </span>
          <button
            className="game-player"
            aria-label="Abrir meu perfil"
            onClick={() => onNavigate("profile")}
          >
            <span className="game-player-avatar">
              <UserRound size={21} />
              <i>{level}</i>
            </span>
            <span>
              {name}
              <small>VER PERFIL</small>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
