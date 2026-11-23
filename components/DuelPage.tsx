"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  Clock3,
  Copy,
  Flag,
  Link2,
  Loader2,
  LogIn,
  Palette,
  Plus,
  ShieldCheck,
  Swords,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import type { AccountProfile, GuestProfile } from "@/lib/profile";
import type { Difficulty } from "@/lib/graph";
import { edgeBetween, pathCost } from "@/lib/graph";
import {
  challengeCopy,
  generateChallenge,
  isRouteMode,
  solutionOptimum,
} from "@/lib/challenges";
import type { RoomState } from "@/lib/duel";
import GraphBoard, { PALETTE } from "./GraphBoard";
import { MODES } from "./modes";
import RoomPanel from "./RoomPanel";
import type { GameSound } from "./useGameSound";

type Props = {
  account: AccountProfile | null;
  guest: GuestProfile | null;
  loading: boolean;
  startGuest: (name?: string) => Promise<GuestProfile>;
  signInPath: string;
  onSound?: (sound: GameSound) => void;
};
type RoomPayload = {
  room: RoomState;
  error?: string;
  valid?: boolean;
  won?: boolean;
  message?: string;
};
const DIFFICULTY = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};
class RoomHttpError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function callRoom(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<RoomPayload> {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
    ...(method !== "GET"
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body || {}),
        }
      : {}),
  });
  let data: RoomPayload;
  try {
    data = (await response.json()) as RoomPayload;
  } catch {
    throw new Error("A arena não respondeu como esperado. Tente novamente.");
  }
  if (!response.ok)
    throw new RoomHttpError(
      data.error || "Não foi possível conectar à sala.",
      response.status,
    );
  return data;
}
export default function DuelPage({
  account,
  guest,
  loading,
  startGuest,
  signInPath,
  onSound,
}: Props) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [mode, setMode] = useState("path");
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [roundSeconds, setRoundSeconds] = useState(180);
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [code, setCode] = useState("");
  const [name, setName] = useState(guest?.displayName || "Convidado");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState("");
  const [clock, setClock] = useState(Date.now());
  const clockOffset = useRef(0);
  const roomRef = useRef<RoomState | null>(null);
  const [path, setPath] = useState(["A"]);
  const [selected, setSelected] = useState<string[]>([]);
  const [colors, setColors] = useState<Record<string, number>>({});
  const [brush, setBrush] = useState(0);
  const [colorHistory, setColorHistory] = useState<Record<string, number>[]>(
    [],
  );
  const graph = useMemo(
    () =>
      room?.roundId
        ? generateChallenge(room.seed, room.difficulty, room.mode)
        : null,
    [room?.seed, room?.mode, room?.difficulty],
  );
  const optimum = useMemo(
    () => (graph && room ? solutionOptimum(graph, room.mode) : 0),
    [graph, room?.mode],
  );
  useEffect(() => {
    const query = new URLSearchParams(window.location.search).get("room");
    if (query)
      setCode(
        query
          .toUpperCase()
          .replace(/[^A-Z2-9]/g, "")
          .slice(0, 8),
      );
  }, []);
  useEffect(() => {
    if (guest) setName(guest.displayName);
  }, [guest?.displayName]);
  function receive(next: RoomState) {
    if (
      roomRef.current?.code === next.code &&
      (next.roundNumber < roomRef.current.roundNumber ||
        next.revision < roomRef.current.revision ||
        (next.roundId === roomRef.current.roundId &&
          roomRef.current.status === "finished" &&
          next.status === "playing"))
    )
      return;
    if (
      roomRef.current?.code === next.code &&
      roomRef.current.serverTime > next.serverTime
    )
      return;
    if (next.roundId !== roomRef.current?.roundId) {
      setPath(["A"]);
      setSelected([]);
      setColors({});
      setColorHistory([]);
      setStatus("");
      if (next.roundId) onSound?.("start");
    }
    if (
      next.status === "finished" &&
      roomRef.current?.status === "playing" &&
      next.winnerId === next.ownId
    )
      onSound?.("win");
    if (next.status === "finished" && roomRef.current?.status === "playing")
      setStatus("");
    clockOffset.current = next.serverTime - Date.now();
    roomRef.current = next;
    setRoom(next);
    setClock(next.serverTime);
    try {
      sessionStorage.setItem("gw-active-room", next.code);
    } catch {
      /* Private browsing may disable storage. */
    }
  }
  useEffect(() => {
    if (loading) return;
    let cancelled = false;
    try {
      const code = sessionStorage.getItem("gw-active-room");
      const invite = new URLSearchParams(window.location.search).get("room");
      if (code && (!invite || invite === code))
        void callRoom(`/api/rooms/${code}`)
          .then((data) => {
            if (!cancelled) receive(data.room);
          })
          .catch(() => {
            try {
              sessionStorage.removeItem("gw-active-room");
            } catch {}
          });
    } catch {}
    return () => {
      cancelled = true;
    };
  }, [loading]);
  useEffect(() => {
    if (room?.status !== "playing") return;
    const interval = window.setInterval(
      () => setClock(Date.now() + clockOffset.current),
      1000,
    );
    return () => window.clearInterval(interval);
  }, [room?.status]);
  useEffect(() => {
    if (!room) return;
    let cancelled = false;
    let timer: number;
    async function poll() {
      try {
        const data = await callRoom(`/api/rooms/${room!.code}`);
        if (!cancelled && roomRef.current?.code === data.room.code) {
          receive(data.room);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          if (
            e instanceof RoomHttpError &&
            [401, 403, 404, 410].includes(e.status)
          ) {
            roomRef.current = null;
            setRoom(null);
            try {
              sessionStorage.removeItem("gw-active-room");
            } catch {}
          }
        }
      }
      if (!cancelled)
        timer = window.setTimeout(
          poll,
          document.hidden ? 10000 : room?.status === "playing" ? 1000 : 2000,
        );
    }
    timer = window.setTimeout(
      poll,
      document.hidden ? 10000 : room?.status === "playing" ? 1000 : 2000,
    );
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [room?.code, room?.status]);
  async function identify() {
    if (!account && (!guest || name.trim() !== guest.displayName))
      await startGuest(name);
  }
  async function enter(create: boolean) {
    setBusy(true);
    setError(null);
    setStatus("");
    try {
      await identify();
      const data = await callRoom(
        create ? "/api/rooms" : `/api/rooms/${code.trim().toUpperCase()}`,
        "POST",
        create ? { mode, difficulty, maxPlayers, roundSeconds } : {},
      );
      setPath(["A"]);
      setSelected([]);
      setColors({});
      setColorHistory([]);
      receive(data.room);
      onSound?.("start");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copyInvite() {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/?view=duel&room=${room.code}`,
      );
      setCopied(true);
    } catch {
      setStatus(`Código da sala: ${room.code}`);
    }
  }
  const active =
    !!room &&
    room.status === "playing" &&
    !!room.startsAt &&
    clock >= room.startsAt;
  const locked =
    !active ||
    busy ||
    clock >= (room?.deadline ?? 0) ||
    room?.entries.find((e) => e.playerId === room.ownId)?.status !== "pending";
  function onNode(id: string) {
    if (locked || !room || !graph) return;
    setStatus("");
    if (room.mode === "color") {
      setColorHistory((old) => [...old, { ...colors }]);
      setColors((old) => ({ ...old, [id]: brush }));
      return;
    }
    if (room.mode === "tree") {
      setStatus("Selecione as arestas para construir a árvore.");
      return;
    }
    if (id === path.at(-1)) {
      if (path.length > 1) setPath(path.slice(0, -1));
      return;
    }
    if (path.includes(id) && room.mode !== "euler" && room.mode !== "maze") {
      setStatus("Esse vértice já foi visitado. Use Desfazer para voltar.");
      return;
    }
    const edge = edgeBetween(graph, path.at(-1)!, id);
    if (!edge) {
      setStatus("Escolha um vértice conectado à sua posição atual.");
      return;
    }
    if (
      room.mode === "maze" &&
      (graph.blocked?.includes(id) ||
        (id === graph.end && !path.includes(graph.checkpoint!)))
    ) {
      setStatus(
        graph.blocked?.includes(id)
          ? "Sala bloqueada."
          : `Pegue a chave na sala ${graph.checkpoint} primeiro.`,
      );
      return;
    }
    if (
      room.mode === "euler" &&
      path
        .slice(1)
        .some((n, i) => edgeBetween(graph, path[i], n)?.id === edge.id)
    ) {
      setStatus("Cada aresta só pode ser percorrida uma vez.");
      return;
    }
    onSound?.("select");
    setPath((old) => [...old, id]);
  }
  function onEdge(id: string) {
    if (locked || !graph || !room) return;
    if (room.mode === "tree") {
      setSelected((old) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      );
      return;
    }
    if (room.mode === "color") return;
    const e = graph.edges.find((e) => e.id === id)!;
    if (
      room.mode !== "maze" &&
      path.length > 1 &&
      edgeBetween(graph, path.at(-2)!, path.at(-1)!)?.id === id
    ) {
      setPath(path.slice(0, -1));
      return;
    }
    if (e.a === path.at(-1)) onNode(e.b);
    else if (e.b === path.at(-1)) onNode(e.a);
    else setStatus(`Continue a partir de ${path.at(-1)}.`);
  }
  function undo() {
    if (locked || !room) return;
    if (isRouteMode(room.mode))
      setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
    else if (room.mode === "tree") setSelected((p) => p.slice(0, -1));
    else if (colorHistory.length) {
      setColors(colorHistory.at(-1)!);
      setColorHistory((p) => p.slice(0, -1));
    }
  }
  async function submit() {
    if (locked || !room) return;
    setBusy(true);
    setError(null);
    try {
      const data = await callRoom(`/api/rooms/${room.code}`, "PUT", {
        path,
        selected,
        colors,
        roundId: room.roundId,
      });
      receive(data.room);
      setStatus(
        data.room.status === "finished"
          ? "Rodada encerrada. Resultado confirmado."
          : data.message || "",
      );
      onSound?.(data.won ? "win" : data.valid ? "select" : "error");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function action(input: Record<string, unknown>) {
    if (!room) return;
    setBusy(true);
    setError(null);
    try {
      const data = await callRoom(`/api/rooms/${room.code}`, "PATCH", input);
      receive(data.room);
    } catch (e) {
      setError((e as Error).message);
      throw e;
    } finally {
      setBusy(false);
    }
  }
  async function giveUp() {
    if (!room || locked) return;
    setBusy(true);
    setError(null);
    try {
      const data = await callRoom(`/api/rooms/${room.code}`, "PUT", {
        roundId: room.roundId,
        giveUp: true,
      });
      receive(data.room);
      setStatus(
        data.room.status === "finished"
          ? "Rodada encerrada. Resultado confirmado."
          : data.message || "",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function leave() {
    if (!room || busy) return;
    setBusy(true);
    setError(null);
    try {
      await callRoom(`/api/rooms/${room.code}`, "DELETE");
      try {
        sessionStorage.removeItem("gw-active-room");
      } catch {}
      roomRef.current = null;
      setRoom(null);
      setStatus("");
      setCopied(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!room)
    return (
      <section className="duel-lobby">
        <div className="duel-intro">
          <span className="profile-large-avatar">
            <Swords size={35} />
          </span>
          <span className="profile-kicker">
            ATÉ OITO MENTES. O MESMO DESAFIO.
          </span>
          <h2>
            Convide alguém.
            <br />
            Conecte mais rápido.
          </h2>
          <p>
            Mesmo grafo para todos. O resultado sai quando todos terminam ou o
            tempo acaba. Caminho mínimo: menor custo vence. Nos outros modos:
            maior pontuação.
          </p>
          <div className="duel-benefits">
            <span>
              <Users size={16} />
              Convidados são bem-vindos
            </span>
            <span>
              <ShieldCheck size={16} />
              Mesmo desafio para todos
            </span>
            <span>
              <Zap size={16} />
              Bônus por eficiência
            </span>
          </div>
          {!account && (
            <div className="duel-guest-identity">
              <label>
                Como quer aparecer?
                <input
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Convidado"
                  disabled={busy}
                />
              </label>
              <small>
                Sem cadastro. Seu nome pode ser igual ao de outro jogador.
              </small>
              <a href={signInPath} target="_top">
                <LogIn size={13} />
                Prefiro entrar na minha conta
              </a>
            </div>
          )}
          {account && (
            <span className="account-connected">
              <Check size={15} />
              Jogando como {account.displayName}
            </span>
          )}
          <nav className="duel-shortcuts" aria-label="Acesso rápido às salas">
            <a href="#create-room">
              <Plus size={16} />
              Criar sala
            </a>
            <a href="#join-room">
              <Link2 size={16} />
              Usar código
            </a>
          </nav>
        </div>
        <div className="duel-lobby-forms">
          <section id="create-room" className="duel-create" tabIndex={-1}>
            <span className="mission-label">
              <Plus size={16} />
              CRIAR UMA SALA
            </span>
            <h3>Sua arena, suas regras.</h3>
            <label className="profile-field">
              <span>Modo de jogo</span>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                disabled={busy}
              >
                {MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="profile-field">
              <span>Dificuldade</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                disabled={busy}
              >
                {Object.entries(DIFFICULTY).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label className="profile-field">
              <span>Limite de jogadores</span>
              <select
                value={maxPlayers}
                onChange={(e) => setMaxPlayers(Number(e.target.value))}
                disabled={busy}
              >
                {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} jogadores
                  </option>
                ))}
              </select>
            </label>
            <label className="profile-field">
              <span>Tempo máximo (segundos)</span>
              <input
                type="number"
                min={30}
                max={900}
                step={1}
                value={roundSeconds}
                onChange={(e) => setRoundSeconds(Number(e.target.value))}
                disabled={busy}
              />
            </label>
            <button
              className="button primary"
              onClick={() => void enter(true)}
              disabled={busy || loading}
            >
              {busy ? (
                <Loader2 className="spin" size={16} />
              ) : (
                <Plus size={16} />
              )}
              Criar sala privada
              <ArrowRight size={16} />
            </button>
          </section>
          <section id="join-room" className="duel-join" tabIndex={-1}>
            <span className="mission-label">
              <Link2 size={16} />
              RECEBEU UM CONVITE?
            </span>
            <h3>Entre na conexão.</h3>
            <label className="profile-field">
              <span>Código da sala</span>
              <input
                value={code}
                onChange={(e) =>
                  setCode(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z2-9]/g, "")
                      .slice(0, 8),
                  )
                }
                placeholder="Ex.: ABCD2345"
                maxLength={8}
                autoCapitalize="characters"
                disabled={busy}
              />
            </label>
            <button
              className="button white"
              onClick={() => void enter(false)}
              disabled={busy || loading || code.length !== 8}
            >
              Entrar na sala
              <ArrowRight size={16} />
            </button>
          </section>
          {error && (
            <div className="feedback error" role="alert">
              <X size={16} />
              {error}
            </div>
          )}
        </div>
      </section>
    );
  const copy = graph ? challengeCopy(room.mode, graph, optimum) : null;
  const metric = !graph
    ? 0
    : room.mode === "path"
      ? pathCost(graph, path)
      : room.mode === "tree"
        ? graph.edges
            .filter((e) => selected.includes(e.id))
            .reduce((sum, e) => sum + e.weight, 0)
        : room.mode === "color"
          ? new Set(Object.values(colors)).size
          : room.mode === "hamilton"
            ? new Set(path).size
            : path.length - 1;
  const seconds = room.deadline
    ? Math.min(
        Math.ceil((room.deadline - (room.startsAt ?? room.deadline)) / 1000),
        Math.max(0, Math.ceil((room.deadline - clock) / 1000)),
      )
    : 0;
  const own = room.entries.find((e) => e.playerId === room.ownId);
  return (
    <section className="duel-active">
      {error && (
        <div className="feedback error" role="alert">
          {error}
        </div>
      )}
      {status && (
        <div className="feedback info" role="status">
          {status}
        </div>
      )}
      <RoomPanel
        room={room}
        busy={busy}
        onAction={action}
        onLeave={() => void leave()}
        onCopy={() => void copyInvite()}
      />
      {copied && (
        <p role="status" className="room-invite-copied">
          Convite copiado. O mesmo link vale para todas as rodadas.
        </p>
      )}
      {room.status === "waiting" && (
        <div className="room-ready-note">
          <Users size={22} />
          <p>
            {room.members.length < 2
              ? "Compartilhe o convite. Você precisa de pelo menos mais um jogador."
              : "Todos na sala. O anfitrião pode iniciar a rodada."}
          </p>
        </div>
      )}
      {room.status === "playing" && graph && copy && (
        <>
          <div className="round-progress">
            <span>
              RODADA {room.roundNumber} ·{" "}
              {MODES.find((mode) => mode.id === room.mode)?.title}
            </span>
            <strong>
              {room.entries.filter((e) => e.status !== "pending").length}/
              {room.entries.length} encerraram
            </strong>
            <span>
              <Clock3 size={15} />
              {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}{" "}
              restantes
            </span>
          </div>
          {!own && (
            <p className="feedback info">
              Você entrou durante a rodada e está assistindo. A próxima terá sua
              participação.
            </p>
          )}
          {own && own.status !== "pending" && (
            <p className="feedback success" role="status">
              {own.status === "solved"
                ? room.mode === "path"
                  ? "Trajeto registrado."
                  : "Solução correta registrada."
                : "Sua participação foi encerrada."}{" "}
              Aguarde os demais ou o fim do tempo. O vencedor ainda não foi
              decidido.
            </p>
          )}
          <div className="arena-grid">
            <div className="graph-card">
              <div className="graph-card-header">
                <Swords size={17} />
                <h3>{MODES.find((m) => m.id === room.mode)?.title}</h3>
                <span className="algorithm-label">
                  RODADA {room.roundNumber}
                </span>
                <span className="duel-sync">Atualiza a cada segundo</span>
              </div>
              <GraphBoard
                key={room.roundId!}
                graph={graph}
                mode={room.mode}
                path={path}
                selected={selected}
                colors={colors}
                solved={locked}
                onNode={onNode}
                onEdge={onEdge}
                onUndo={undo}
                onReset={() => {
                  if (!locked) {
                    setPath(["A"]);
                    setSelected([]);
                    setColors({});
                    setColorHistory([]);
                  }
                }}
              />
            </div>
            <aside className="mission-card">
              <div className="mission-top">
                <span className="mission-label">
                  <Flag size={15} />
                  CONCLUA ANTES DO PRAZO
                </span>
                <span className="difficulty-badge">
                  {DIFFICULTY[room.difficulty]}
                </span>
              </div>
              <h3>
                {copy.heading.split("|").map((line, i) => (
                  <span className="mission-heading-line" key={line}>
                    {line}
                    {i === 0 && <br />}
                  </span>
                ))}
              </h3>
              <p className="mission-description">
                {room.mode === "path"
                  ? "Qualquer trajeto válido até o destino é aceito. Menor custo vence; o tempo só desempata custos iguais. Ao enviar, sua rota fica definitiva."
                  : copy.description}
              </p>
              <div className="metrics">
                <div>
                  <span>
                    <Clock3 size={13} />
                    Tempo restante
                  </span>
                  <strong>
                    {String(Math.floor(seconds / 60)).padStart(2, "0")}:
                    {String(seconds % 60).padStart(2, "0")}
                  </strong>
                </div>
                <div>
                  <span>{copy.metric}</span>
                  <strong className="cost-value">
                    {metric}
                    <small>{copy.unit}</small>
                  </strong>
                </div>
              </div>
              <div className="solution-status">
                <span>
                  {room.mode === "color" ? "ESCOLHA SUA COR" : "SUA ESTRATÉGIA"}
                </span>
                {room.mode === "color" ? (
                  <div className="palette">
                    {PALETTE.map((c, i) => (
                      <button
                        key={c}
                        style={{ background: c }}
                        aria-label={`Usar cor ${i + 1}`}
                        aria-pressed={brush === i}
                        className={brush === i ? "picked" : ""}
                        onClick={() => setBrush(i)}
                      >
                        {brush === i && <Check size={16} />}
                      </button>
                    ))}
                  </div>
                ) : isRouteMode(room.mode) ? (
                  <div className="path-chips">
                    {path.map((id, i) => (
                      <span key={`${id}-${i}`}>
                        {i > 0 && <ArrowRight size={11} />}
                        <b className={i === path.length - 1 ? "current" : ""}>
                          {id}
                        </b>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="tree-status">
                    {selected.length} de {graph.nodes.length - 1} arestas
                    selecionadas
                  </p>
                )}
              </div>
              <button
                className="button primary validate-button"
                disabled={locked}
                onClick={() => void submit()}
              >
                {busy ? (
                  <Loader2 className="spin" size={16} />
                ) : (
                  <CheckCheck size={17} />
                )}
                Enviar solução
                <ArrowRight size={16} />
              </button>
              <button
                className="text-button"
                disabled={locked}
                onClick={() => void giveUp()}
              >
                Encerrar minha participação
              </button>
              <p className="duel-fairness">
                <ShieldCheck size={12} />
                Tempo e pontos calculados pelo servidor.
              </p>
            </aside>
          </div>

          {room.startsAt && clock < room.startsAt && (
            <div className="duel-countdown" role="status">
              <span>A rodada começa em</span>
              <strong>{Math.ceil((room.startsAt - clock) / 1000)}</strong>
            </div>
          )}
        </>
      )}
    </section>
  );
}
