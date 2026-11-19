"use client";
import { useEffect, useState } from "react";
import { BADGES } from "@/lib/career";
import { communityAction } from "./CommunityPanel";
type Data = {
  profile: {
    publicId: string;
    displayName: string;
    xp: number;
    stages: number;
    streak: number;
    badges: { badge_id: string }[];
  };
  self: boolean;
  canRequest: boolean;
  relationship: { state: string; incoming: boolean } | null;
};
export default function PublicProfile({ publicId }: { publicId: string }) {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      const r = await fetch(
          `/api/community?profile=${encodeURIComponent(publicId)}`,
          { cache: "no-store" },
        ),
        d = (await r.json()) as Data & { error?: string };
      if (!r.ok) throw new Error(d.error);
      setData(d);
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, [publicId]);
  async function action(action: string) {
    setBusy(true);
    try {
      await communityAction({ action, publicId });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="student-public">
      <a href="/?view=ranking">Voltar ao Graph Wars</a>
      {error && (
        <p role="alert" className="student-error">
          {error}
        </p>
      )}
      {data && (
        <section className="student-card">
          <span className="profile-large-avatar">
            {data.profile.displayName.slice(0, 2).toUpperCase()}
          </span>
          <p className="study-eyebrow">PERFIL DO JOGADOR</p>
          <h1>{data.profile.displayName}</h1>
          <div className="career-stats">
            <span>
              <b>{Math.floor(data.profile.xp / 1000) + 1}</b> nível
            </span>
            <span>
              <b>{data.profile.stages}</b> fases
            </span>
            <span>
              <b>{data.profile.streak}</b> elos
            </span>
          </div>
          <h2>Conquistas em exibição</h2>
          <div className="badge-grid">
            {data.profile.badges.map((b) => (
              <article className="badge-earned" key={b.badge_id}>
                <b>{BADGES.find((v) => v.id === b.badge_id)?.name}</b>
                <p>{BADGES.find((v) => v.id === b.badge_id)?.description}</p>
              </article>
            ))}
          </div>
          {!data.profile.badges.length && (
            <p>Este jogador ainda não colocou conquistas na vitrine.</p>
          )}
          {data.self ? (
            <a className="study-primary" href="/?view=profile">
              Editar meu perfil
            </a>
          ) : !data.canRequest ? (
            <a
              className="study-primary"
              href={`/login?callbackUrl=${encodeURIComponent(`/players/${publicId}`)}`}
            >
              Entrar para adicionar como amigo
            </a>
          ) : !data.relationship ? (
            <button
              disabled={busy}
              className="study-primary"
              onClick={() => void action("request")}
            >
              Adicionar como amigo
            </button>
          ) : data.relationship.state === "accepted" ? (
            <>
              <p>Vocês estão conectados.</p>
              <button disabled={busy} onClick={() => void action("remove")}>
                Desfazer amizade
              </button>
            </>
          ) : data.relationship.incoming ? (
            <div className="career-buttons">
              <button
                disabled={busy}
                className="study-primary"
                onClick={() => void action("accept")}
              >
                Aceitar pedido
              </button>
              <button disabled={busy} onClick={() => void action("decline")}>
                Recusar
              </button>
            </div>
          ) : (
            <button disabled={busy} onClick={() => void action("cancel")}>
              Cancelar pedido enviado
            </button>
          )}
        </section>
      )}
    </main>
  );
}
