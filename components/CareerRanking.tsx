"use client";
import { useEffect, useState } from "react";
export default function CareerRanking() {
  const [data, setData] = useState<{
      players: {
        publicId: string;
        displayName: string;
        xp: number;
        stages: number;
      }[];
      start: string;
    } | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/community?ranking=weekly", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        const d = (await r.json()) as {
          error?: string;
          players: {
            publicId: string;
            displayName: string;
            xp: number;
            stages: number;
          }[];
          start: string;
        };
        if (!r.ok) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, []);
  return (
    <section className="student-card">
      <h2>Redes em destaque · semana</h2>
      <p>
        Fases da carreira concluídas pela primeira vez nesta semana. Visite os
        perfis e faça novas conexões.
      </p>
      {error && <p role="alert">{error}</p>}
      {data?.players.map((p, i) => (
        <a
          className="career-ranking-row"
          href={`/players/${p.publicId}`}
          key={p.publicId}
        >
          <span>{i + 1}</span>
          <b>{p.displayName}</b>
          <span>
            {p.stages} fases · {p.xp} XP
          </span>
        </a>
      ))}
      {data && !data.players.length && (
        <p>A próxima conexão em destaque pode ser a sua.</p>
      )}
    </section>
  );
}
