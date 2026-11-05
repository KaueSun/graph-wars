"use client";
import { useEffect, useRef, useState } from "react";
import {
  Clock3,
  Copy,
  Crown,
  MessageSquare,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { RoomState } from "@/lib/duel";
import { compareEntries, type RoomSettings } from "@/lib/room-rules";
import { MODES } from "./modes";
type Props = {
  room: RoomState;
  busy: boolean;
  onAction: (input: Record<string, unknown>) => Promise<void>;
  onLeave: () => void;
  onCopy: () => void;
};
const labels = {
  pending: "Em jogo",
  solved: "Concluiu",
  timeout: "Tempo esgotado",
  left: "Saiu",
  banned: "Banido",
  gave_up: "Encerrou",
};
const time = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`;
export default function RoomPanel({
  room,
  busy,
  onAction,
  onLeave,
  onCopy,
}: Props) {
  const [settings, setSettings] = useState<RoomSettings>(room.nextSettings);
  const [ban, setBan] = useState<string | null>(null);
  useEffect(() => {
    setSettings(room.nextSettings);
    setBan(null);
  }, [room.code, room.revision]);
  const host = room.seat === "host",
    playing = room.status === "playing",
    finished = room.status === "finished";
  const dirty =
    settings.mode !== room.nextSettings.mode ||
    settings.difficulty !== room.nextSettings.difficulty ||
    settings.maxPlayers !== room.nextSettings.maxPlayers ||
    settings.roundSeconds !== room.nextSettings.roundSeconds;
  const act = (input: Record<string, unknown>) => {
    void onAction(input).catch(() => {});
  };
  return (
    <div className="persistent-room">
      <div className="room-toolbar">
        <div>
          <span className="eyebrow">
            CONEXÃO ATIVA · RODADA {room.roundNumber || "—"}
          </span>
          <h2>
            SALA <span>{room.code}</span>
          </h2>
          <p>
            Mesmo convite. Novas estratégias. A sala permanece aberta por até 24
            horas.
          </p>
        </div>
        <div>
          <button className="button white" onClick={onCopy}>
            <Copy size={15} />
            Copiar convite
          </button>
          <button className="text-button" disabled={busy} onClick={onLeave}>
            Sair da sala
          </button>
        </div>
      </div>
      {finished && (
        <section
          className={`room-result ${room.winnerId === room.ownId ? "is-winner" : ""}`}
          aria-label="Resultado da rodada"
        >
          <span className="eyebrow">RESULTADO CONFIRMADO</span>
          <h2>
            {room.winnerId
              ? `${room.winnerName} venceu!`
              : room.entries.some((e) => e.status === "solved")
                ? "Empate na rodada."
                : "Rodada encerrada sem vencedor."}
          </h2>
          <p>
            Todos concluíram ou o prazo terminou.{" "}
            {room.mode === "path"
              ? "Menor custo vence; o tempo só desempata custos iguais. Os pontos refletem a eficiência da rota."
              : "Maior pontuação vence; menor tempo desempata."}{" "}
            Igualdade completa resulta em empate.
          </p>
          <ol>
            {[...room.entries]
              .sort(
                (a, b) =>
                  Number(b.status === "solved") -
                    Number(a.status === "solved") ||
                  compareEntries(a, b, room.mode),
              )
              .map((entry) => (
                <li key={entry.playerId}>
                  <span>
                    {entry.displayName}
                    {entry.playerId === room.ownId ? " (você)" : ""}
                  </span>
                  <b>{entry.score} pts</b>
                  <small>
                    {labels[entry.status]}
                    {entry.routeCost != null
                      ? ` · Custo ${entry.routeCost}`
                      : ""}
                    {entry.elapsedMs !== null
                      ? ` · ${time(entry.elapsedMs)} · ${entry.elapsedMs} ms`
                      : ""}
                  </small>
                </li>
              ))}
          </ol>
          <p>
            Você continua nesta sala.{" "}
            {host
              ? "Inicie a revanche abaixo quando todos estiverem prontos."
              : "Aguarde o anfitrião iniciar a próxima rodada."}
          </p>
        </section>
      )}
      <details className="room-options" open={!playing}>
        <summary>
          Jogadores, configurações e chat{" "}
          <span>
            {room.members.length}/{room.maxPlayers} jogadores ·{" "}
            {room.messages.length} mensagens
          </span>
        </summary>
        <div className="room-management-grid">
          <section className="room-members">
            <h3>
              <Users size={17} />
              Jogadores{" "}
              <b>
                {room.members.length}/{room.maxPlayers}
              </b>
            </h3>
            <ul>
              {room.members.map((member) => {
                const entry = room.entries.find(
                  (e) => e.playerId === member.id,
                );
                return (
                  <li key={member.id}>
                    <span className="room-member-avatar">
                      {member.name.slice(0, 2).toUpperCase()}
                    </span>
                    <div>
                      <strong>
                        {member.name}
                        {member.id === room.ownId ? " (você)" : ""}
                      </strong>
                      <small>
                        {member.host ? "Anfitrião · " : ""}
                        {playing
                          ? entry
                            ? labels[entry.status]
                            : "Assistindo · próxima rodada"
                          : finished
                            ? "Na sala"
                            : "Aguardando início"}
                      </small>
                    </div>
                    {member.host ? (
                      <Crown size={16} />
                    ) : (
                      host && (
                        <button
                          className={ban === member.id ? "ban-confirm" : ""}
                          disabled={busy}
                          onClick={() =>
                            ban === member.id
                              ? act({ action: "ban", playerId: member.id })
                              : setBan(member.id)
                          }
                        >
                          {ban === member.id ? "Confirmar banimento" : "Banir"}
                        </button>
                      )
                    )}
                  </li>
                );
              })}
            </ul>
            <p>
              Quem entra durante uma rodada acompanha como espectador e
              participa da próxima. Ao sair, o anfitrião transfere a sala para
              quem entrou primeiro.
            </p>
          </section>
          <section className="room-settings">
            <h3>
              <ShieldCheck size={17} />
              {host ? "Controle do anfitrião" : "Próxima rodada"}
            </h3>
            <p>
              {playing
                ? "Alterações valem para a próxima rodada. O grafo e o prazo atuais permanecem fixos."
                : "Configure a partida sem remover ninguém da sala."}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act({
                  action: "settings",
                  revision: room.revision,
                  ...settings,
                });
              }}
            >
              <fieldset disabled={!host || busy}>
                <label>
                  Modo
                  <select
                    value={settings.mode}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        mode: e.target.value as RoomSettings["mode"],
                      })
                    }
                  >
                    {MODES.map((mode) => (
                      <option key={mode.id} value={mode.id}>
                        {mode.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Dificuldade
                  <select
                    value={settings.difficulty}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        difficulty: e.target
                          .value as RoomSettings["difficulty"],
                      })
                    }
                  >
                    <option value="beginner">Iniciante</option>
                    <option value="intermediate">Intermediário</option>
                    <option value="advanced">Avançado</option>
                  </select>
                </label>
                <label>
                  Limite de jogadores
                  <select
                    value={settings.maxPlayers}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        maxPlayers: Number(e.target.value),
                      })
                    }
                  >
                    {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                      <option key={n} value={n}>
                        {n} jogadores
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Tempo máximo (segundos)
                  <input
                    type="number"
                    min={30}
                    max={900}
                    step={1}
                    value={settings.roundSeconds}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        roundSeconds: Number(e.target.value),
                      })
                    }
                  />
                </label>
              </fieldset>
              {host && (
                <button
                  className="button white"
                  disabled={busy || !dirty}
                  type="submit"
                >
                  Salvar configurações
                </button>
              )}
            </form>
            {host && (
              <button
                className="button primary"
                disabled={busy || playing || dirty || room.members.length < 2}
                onClick={() =>
                  act({ action: "start", roundNumber: room.roundNumber })
                }
              >
                {room.roundNumber ? (
                  <RefreshCw size={16} />
                ) : (
                  <Play size={16} />
                )}
                {room.roundNumber ? "Iniciar revanche" : "Iniciar rodada"}
              </button>
            )}
            {!host && (
              <p className="room-host-note">
                O anfitrião inicia as rodadas e administra a sala.
              </p>
            )}
            {host && dirty && (
              <p className="room-host-note">
                Salve as alterações antes de iniciar a próxima rodada.
              </p>
            )}
            <small>
              <Clock3 size={12} />
              De 30 segundos a 15 minutos por rodada.
            </small>
          </section>
          <RoomChat room={room} busy={busy} onAction={onAction} />
        </div>
      </details>
    </div>
  );
}
function RoomChat({
  room,
  busy,
  onAction,
}: Pick<Props, "room" | "busy" | "onAction">) {
  const [text, setText] = useState(""),
    [sending, setSending] = useState(false);
  const log = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  useEffect(() => {
    if (follow.current && log.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [room.messages.at(-1)?.id]);
  async function send() {
    if (sending || busy || !text.trim()) return;
    setSending(true);
    try {
      await onAction({ action: "chat", text });
      setText("");
      follow.current = true;
    } catch {
      /* The parent displays the error; preserve the draft. */
    } finally {
      setSending(false);
    }
  }
  return (
    <section className="room-chat">
      <h3>
        <MessageSquare size={17} />
        Chat da sala <span>TEMPORÁRIO</span>
      </h3>
      <div
        className="room-chat-log"
        ref={log}
        role="log"
        aria-label="Mensagens da sala"
        aria-live="polite"
        aria-relevant="additions"
        onScroll={() => {
          if (log.current)
            follow.current =
              log.current.scrollHeight -
                log.current.scrollTop -
                log.current.clientHeight <
              45;
        }}
      >
        {room.messages.length ? (
          room.messages.map((message) => (
            <div
              className={message.playerId === room.ownId ? "own-message" : ""}
              key={message.id}
            >
              <span>
                <strong>
                  {message.name}
                  {message.playerId === room.ownId ? " (você)" : ""}
                </strong>
                <time dateTime={new Date(message.createdAt).toISOString()}>
                  {new Date(message.createdAt).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </span>
              <p>{message.text}</p>
            </div>
          ))
        ) : (
          <p className="chat-empty">Combine a próxima rodada por aqui.</p>
        )}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        <label className="sr-only" htmlFor="room-message">
          Mensagem
        </label>
        <input
          id="room-message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={280}
          autoComplete="off"
          placeholder="Sua mensagem…"
          disabled={sending}
        />
        <button
          aria-label="Enviar mensagem"
          disabled={busy || sending || !text.trim()}
        >
          <Send size={17} />
        </button>
      </form>
      <small>
        Até 280 caracteres. Mensagens expiram em 2 horas; só as últimas 50
        aparecem. Visíveis apenas nesta sala.
      </small>
    </section>
  );
}
