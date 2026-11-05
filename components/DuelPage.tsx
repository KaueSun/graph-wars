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
    throw new Error(data.error || "Não foi possível conectar à sala.");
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
      room ? generateChallenge(room.seed, room.difficulty, room.mode) : null,
    [room?.seed, room?.mode, room?.difficulty],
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
    const interval = window.setInterval(
      () => setClock(Date.now() + clockOffset.current),
      250,
    );
    return () => window.clearInterval(interval);
  }, []);
  useEffect(() => {
    if (!room || !["waiting", "playing"].includes(room.status)) return;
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
        if (!cancelled) setError((e as Error).message);
      }
      if (!cancelled)
        timer = window.setTimeout(
          poll,
          document.hidden ? 10000 : room?.status === "waiting" ? 2000 : 1000,
        );
    }
    timer = window.setTimeout(
      poll,
      document.hidden ? 10000 : room?.status === "waiting" ? 2000 : 1000,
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
        create ? { mode, difficulty } : {},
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
  const locked = !active || busy;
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
      });
      receive(data.room);
      setStatus(data.message || "");
      onSound?.(data.won ? "win" : data.valid ? "select" : "error");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function leave() {
    if (room && ["waiting", "playing"].includes(room.status))
      void callRoom(`/api/rooms/${room.code}`, "DELETE").catch(() => {});
    try {
      sessionStorage.removeItem("gw-active-room");
    } catch {}
    setRoom(null);
    roomRef.current = null;
    setStatus("");
    setError(null);
    setCopied(false);
    setPath(["A"]);
    setSelected([]);
    setColors({});
    setColorHistory([]);
  }
  if (!room)
    return (
      <section className="duel-lobby">
        <div className="duel-intro">
          <span className="profile-large-avatar">
            <Swords size={35} />
          </span>
          <span className="profile-kicker">DUAS MENTES. O MESMO DESAFIO.</span>
          <h2>
            Convide alguém.
            <br />
            Conecte mais rápido.
          </h2>
          <p>
            A primeira solução correta vence. O grafo é igual para os dois e o
            resultado é validado pelo servidor.
          </p>
          <div className="duel-benefits">
            <span>
              <Users size={16} />
              Convidados são bem-vindos
            </span>
            <span>
              <ShieldCheck size={16} />
              Mesmo desafio para os dois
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
                Prefiro entrar com GitHub
              </a>
            </div>
          )}
          {account && (
            <span className="account-connected">
              <Check size={15} />
              Jogando como {account.displayName}
            </span>
          )}
        </div>
        <div className="duel-lobby-forms">
          <section className="duel-create">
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
          <section className="duel-join">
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
  if (room.status === "waiting")
    return (
      <section className="content-panel room-waiting">
        <span className="profile-large-avatar">
          <Users size={35} />
        </span>
        <span className="profile-kicker">SALA PRIVADA CRIADA</span>
        <h2>Falta uma mente para esta conexão.</h2>
        <p>Envie o convite a outro jogador. Ele pode entrar como convidado.</p>
        <div className="room-code" aria-label="Código da sala">
          {room.code}
        </div>
        <button className="button primary" onClick={() => void copyInvite()}>
          {copied ? <CheckCheck size={16} /> : <Copy size={16} />}{" "}
          {copied ? "Convite copiado" : "Copiar convite"}
        </button>
        <div className="room-preview">
          <span>{MODES.find((m) => m.id === room.mode)?.title}</span>
          <b>·</b>
          <span>{DIFFICULTY[room.difficulty]}</span>
        </div>
        <span className="room-pulse">
          <i />
          Aguardando adversário…
        </span>
        <p className="panel-note">
          Convites expiram em 10 minutos. O cronômetro começa para os dois após
          a entrada do segundo jogador.
        </p>
        {error && (
          <div className="feedback error" role="alert">
            {error}
          </div>
        )}
        {status && <p role="status">{status}</p>}
        <button className="text-button" onClick={leave}>
          Voltar ao lobby
        </button>
      </section>
    );
  if (!graph) return null;
  const copy = challengeCopy(
    room.mode,
    graph,
    solutionOptimum(graph, room.mode),
  );
  const metric =
    room.mode === "path"
      ? pathCost(graph, path)
      : room.mode === "tree"
        ? graph.edges
            .filter((e) => selected.includes(e.id))
            .reduce((s, e) => s + e.weight, 0)
        : room.mode === "color"
          ? new Set(Object.values(colors)).size
          : room.mode === "hamilton"
            ? new Set(path).size
            : path.length - 1;
  const seconds = room.startsAt
    ? Math.max(
        0,
        Math.floor(((room.finishedAt || clock) - room.startsAt) / 1000),
      )
    : 0;
  const finished = room.status === "finished",
    won = room.winner === room.seat;
  return (
    <section className="duel-active">
      <div className="duel-scoreboard">
        <div>
          <span className="avatar">
            {room.hostName.slice(0, 2).toUpperCase()}
          </span>
          <span>
            {room.hostName}
            <small>{room.seat === "host" ? "Você" : "Adversário"}</small>
          </span>
          {room.winner === "host" && <Trophy size={18} />}
        </div>
        <span className="versus">VS</span>
        <div>
          <span className="avatar">
            {room.guestName?.slice(0, 2).toUpperCase()}
          </span>
          <span>
            {room.guestName}
            <small>{room.seat === "guest" ? "Você" : "Adversário"}</small>
          </span>
          {room.winner === "guest" && <Trophy size={18} />}
        </div>
        <span className="duel-room-tag">SALA {room.code}</span>
      </div>
      {finished && (
        <div className={`duel-outcome ${won ? "won" : ""}`} role="status">
          <Trophy size={28} />
          <div>
            <h2>
              {won
                ? "Sua estratégia chegou primeiro."
                : "Uma boa disputa. A próxima pode ser sua."}
            </h2>
            <p>
              {won
                ? `Vitória! +${room.winnerScore} pontos.`
                : `${room.winner === "host" ? room.hostName : room.guestName} venceu com ${room.winnerScore} pontos.`}{" "}
              Resultado confirmado pelo servidor.
            </p>
          </div>
          <button className="button white" onClick={leave}>
            Novo duelo
            <ArrowRight size={16} />
          </button>
        </div>
      )}
      {["expired", "cancelled"].includes(room.status) && (
        <div className="feedback info">
          <Clock3 size={17} />
          <span>A partida foi encerrada. Crie uma nova conexão.</span>
          <button onClick={leave}>Voltar ao lobby</button>
        </div>
      )}
      <div className="arena-grid">
        <div className="graph-card">
          <div className="graph-card-header">
            <Swords size={17} />
            <h3>{MODES.find((m) => m.id === room.mode)?.title}</h3>
            <span className="algorithm-label">DUELO 1V1</span>
            <span className="duel-sync">Atualiza a cada segundo</span>
          </div>
          <GraphBoard
            key={room.code}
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
              PRIMEIRO A ACERTAR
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
          <p className="mission-description">{copy.description}</p>
          <div className="metrics">
            <div>
              <span>
                <Clock3 size={13} />
                Tempo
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
          <p className="duel-fairness">
            <ShieldCheck size={12} />
            Tempo e pontos calculados pelo servidor.
          </p>
        </aside>
      </div>
      {room.startsAt && clock < room.startsAt && (
        <div className="duel-countdown" role="status">
          <span>O duelo começa em</span>
          <strong>{Math.ceil((room.startsAt - clock) / 1000)}</strong>
        </div>
      )}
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
      <div className="arena-footer">
        <span>Sem dicas no duelo. Mesma semente e condições para os dois.</span>
        <button className="text-button" onClick={leave}>
          Sair da sala
        </button>
      </div>
    </section>
  );
}
