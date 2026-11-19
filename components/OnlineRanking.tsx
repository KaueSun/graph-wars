"use client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Crown,
  Loader2,
  RefreshCw,
  Swords,
  Trophy,
} from "lucide-react";
type Ranking = {
  scope: "weekly" | "season";
  start: string;
  season: string;
  players: {
    publicId?: string;
    displayName: string;
    score: number;
    wins: number;
  }[];
};
export default function OnlineRanking({ onPlay }: { onPlay: () => void }) {
  const [scope, setScope] = useState<"weekly" | "season">("weekly");
  const [data, setData] = useState<Ranking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError(null);
    fetch(`/api/leaderboard?scope=${scope}`, {
      signal: abort.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        const result = (await r.json()) as Ranking & { error?: string };
        if (!r.ok) throw new Error(result.error || "Ranking indisponível.");
        return result;
      })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [scope, refresh]);
  return (
    <section className="content-panel online-ranking">
      <div className="panel-heading">
        <div>
          <h2>
            <Trophy size={21} />
            Ranking de duelos
          </h2>
          <p>
            Resultados confirmados pelo servidor. Contas e convidados jogam
            juntos.
          </p>
        </div>
        <div className="ranking-tabs">
          <button
            className={scope === "weekly" ? "picked" : ""}
            onClick={() => setScope("weekly")}
          >
            Semana
          </button>
          <button
            className={scope === "season" ? "picked" : ""}
            onClick={() => setScope("season")}
          >
            Temporada
          </button>
          <button
            aria-label="Atualizar ranking"
            onClick={() => setRefresh((x) => x + 1)}
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>
      {loading ? (
        <div className="ranking-loading">
          <Loader2 className="spin" size={23} />
          <span>Conectando os resultados…</span>
        </div>
      ) : error ? (
        <div className="feedback error" role="alert">
          {error}
        </div>
      ) : (
        data && (
          <>
            <div className="ranking-period">
              <span>
                <Swords size={13} />
                {scope === "weekly"
                  ? `Semana de ${new Date(`${data.start}T12:00:00`).toLocaleDateString("pt-BR")}`
                  : `Temporada ${new Date(`${data.season}-01T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}`}
              </span>
              <span>TOP 20</span>
            </div>
            {data.players.length ? (
              <div className="records-table">
                {data.players.map((player, i) => (
                  <div className="ranking-row" key={i}>
                    <span className="rank-number">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="avatar">
                      {player.displayName.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong>
                        {player.publicId ? (
                          <a href={`/players/${player.publicId}`}>
                            {player.displayName}
                          </a>
                        ) : (
                          player.displayName
                        )}
                      </strong>
                      <small>
                        {player.wins}{" "}
                        {player.wins === 1 ? "vitória" : "vitórias"}
                      </small>
                    </div>
                    {i === 0 && <Crown className="ranking-crown" size={17} />}
                    <span className="ranking-score">
                      {player.score.toLocaleString("pt-BR")} pts
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Trophy size={35} />
                <h3>A primeira conexão pode ser sua.</h3>
                <p>Vença um duelo para entrar neste ranking.</p>
                <button className="button primary" onClick={onPlay}>
                  Disputar um duelo
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
            <p className="panel-note">
              O nome não precisa ser único. Pontos de contas diferentes
              continuam separados. A temporada reinicia a cada mês.
            </p>
          </>
        )
      )}
    </section>
  );
}
