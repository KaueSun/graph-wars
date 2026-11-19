"use client";
import { useEffect, useState } from "react";
import { Link2, Medal, UserPlus } from "lucide-react";
import { BADGES } from "@/lib/career";
type Friend = {
  publicId: string;
  displayName: string;
  state: "pending" | "accepted";
  incoming: number;
};
type Data = {
  publicId: string;
  badges: { badge_id: string }[];
  showcase: { badge_id: string }[];
  friends: Friend[];
};
export async function communityAction(body: unknown) {
  const r = await fetch("/api/community", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    d = (await r.json()) as Data & { error?: string };
  if (!r.ok) throw new Error(d.error);
  return d;
}
export default function CommunityPanel() {
  const [data, setData] = useState<Data | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [link, setLink] = useState(""),
    [busy, setBusy] = useState(false);
  async function load() {
    try {
      const r = await fetch("/api/community", { cache: "no-store" }),
        d = (await r.json()) as Data & { error?: string };
      if (!r.ok) throw new Error(d.error);
      setData(d);
      setSelected(d.showcase.map((b: { badge_id: string }) => b.badge_id));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  async function action(body: unknown) {
    setBusy(true);
    setNotice("");
    try {
      await communityAction(body);
      await load();
      setNotice("Conexão atualizada.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="student-card">
      <h2>
        <Medal size={23} />
        Suas conquistas e conexões
      </h2>
      {error && (
        <p className="student-error" role="alert">
          {error}
        </p>
      )}
      {data && (
        <>
          <a
            className="student-profile-link"
            href={`/players/${data.publicId}`}
          >
            Ver meu perfil público
          </a>
          <p>
            Escolha até três conquistas para exibir. Apenas o nome, o progresso
            e essas insígnias aparecem para visitantes.
          </p>
          <div className="badge-grid">
            {BADGES.filter((b) =>
              data.badges.some((v) => v.badge_id === b.id),
            ).map((b) => (
              <button
                key={b.id}
                className="badge-earned"
                aria-pressed={selected.includes(b.id)}
                disabled={busy}
                onClick={() => {
                  setNotice("");
                  if (selected.includes(b.id))
                    setSelected(selected.filter((v) => v !== b.id));
                  else if (selected.length < 3)
                    setSelected([...selected, b.id]);
                  else setError("Escolha no máximo três conquistas.");
                }}
              >
                <Medal size={24} />
                <b>{b.name}</b>
                <small>
                  {selected.includes(b.id) ? "Em exibição" : "Selecionar"}
                </small>
              </button>
            ))}
          </div>
          {!data.badges.length && (
            <p>
              Conclua uma fase da carreira para conquistar a primeira insígnia.
            </p>
          )}
          <button
            className="study-primary"
            disabled={busy}
            onClick={() =>
              void action({ action: "showcase", badges: selected })
            }
          >
            Salvar vitrine ({selected.length}/3)
          </button>
          <h3>
            <UserPlus size={21} />
            Amizades
          </h3>
          <p>
            Compartilhe seu link de perfil ou abra o link de um colega. Nomes
            iguais não confundem as contas.
          </p>
          <label className="student-field">
            Link do perfil do colega
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Cole o link /players/…"
              maxLength={300}
            />
          </label>
          <button
            disabled={busy}
            onClick={() => {
              const match = link
                .trim()
                .match(/(?:^|\/players\/)([a-f0-9]{32})(?:[?#].*)?$/);
              if (!match) {
                setError("Cole um link de perfil válido.");
                return;
              }
              void action({ action: "request", publicId: match[1] });
            }}
          >
            Enviar pedido
          </button>
          <div className="friend-list">
            {data.friends.map((f) => (
              <article key={f.publicId}>
                <Link2 size={18} />
                <div>
                  <a href={`/players/${f.publicId}`}>{f.displayName}</a>
                  <small>
                    {f.state === "accepted"
                      ? "Amigo"
                      : f.incoming
                        ? "Quer conectar-se a você"
                        : "Pedido enviado"}
                  </small>
                </div>
                {f.state === "pending" && !!f.incoming && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      void action({ action: "accept", publicId: f.publicId })
                    }
                  >
                    Aceitar
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() =>
                    void action({
                      action:
                        f.state === "accepted"
                          ? "remove"
                          : f.incoming
                            ? "decline"
                            : "cancel",
                      publicId: f.publicId,
                    })
                  }
                >
                  {f.state === "accepted"
                    ? "Desfazer amizade"
                    : f.incoming
                      ? "Recusar"
                      : "Cancelar"}
                </button>
              </article>
            ))}
          </div>
          {!data.friends.length && (
            <p>
              Nenhuma conexão ainda. Visite o ranking para conhecer outros
              jogadores.
            </p>
          )}
          <button disabled={busy} onClick={() => void load()}>
            Atualizar pedidos
          </button>
          {notice && <p role="status">{notice}</p>}
        </>
      )}
    </section>
  );
}
