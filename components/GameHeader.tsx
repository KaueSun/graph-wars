import {
  BookOpen,
  Flame,
  History,
  Medal,
  Network,
  Swords,
  UserRound,
  Volume2,
  VolumeX,
  Zap,
} from "lucide-react";
type Props = {
  page: string;
  name: string;
  level: number;
  xp: number;
  sound: boolean;
  onSound: () => void;
  onNavigate: (
    page:
      | "arena"
      | "duel"
      | "daily"
      | "ranking"
      | "history"
      | "learn"
      | "profile",
  ) => void;
};
export default function GameHeader({
  page,
  name,
  level,
  xp,
  sound,
  onSound,
  onNavigate,
}: Props) {
  return (
    <header className="game-header">
      <div className="game-header-inner">
        <button
          className="game-brand"
          onClick={() => onNavigate("arena")}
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
            className={page === "arena" ? "selected" : ""}
            onClick={() => onNavigate("arena")}
          >
            JOGAR
          </button>
          <button
            className={page === "duel" ? "selected" : ""}
            onClick={() => onNavigate("duel")}
          >
            <Swords size={15} />
            DUELO
          </button>
          <button
            className={page === "daily" ? "selected" : ""}
            onClick={() => onNavigate("daily")}
          >
            <Flame size={15} />
            MISSÃO DIÁRIA
          </button>
          <button
            className={page === "ranking" ? "selected" : ""}
            onClick={() => onNavigate("ranking")}
          >
            <Medal size={15} />
            RANKING
          </button>
        </nav>
        <div className="game-header-tools">
          <button
            className="game-icon-button"
            aria-label="Abrir manual"
            title="Manual"
            onClick={() => onNavigate("learn")}
          >
            <BookOpen size={17} />
          </button>
          <button
            className="game-icon-button history-access"
            aria-label="Abrir histórico"
            title="Histórico"
            onClick={() => onNavigate("history")}
          >
            <History size={17} />
          </button>
          <button
            className={`game-icon-button ${sound ? "enabled" : ""}`}
            onClick={onSound}
            aria-label={sound ? "Desativar som" : "Ativar som"}
            aria-pressed={sound}
            title={sound ? "Desativar som" : "Ativar som"}
          >
            {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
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
