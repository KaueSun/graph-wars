"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCheck,
  ChevronRight,
  CircleHelp,
  Clock3,
  Crown,
  Flag,
  Flame,
  GitBranch,
  History,
  LayoutGrid,
  Lightbulb,
  LockKeyhole,
  Medal,
  Network,
  Palette,
  Play,
  Plus,
  Route,
  Shuffle,
  Sparkles,
  Swords,
  Target,
  Trophy,
  X,
  Zap,
  UserRound,
} from "lucide-react";
import GameHeader from "./GameHeader";
import GameLobby from "./GameLobby";
import EducationHome from "./EducationHome";
import type { Page } from "@/lib/navigation";
import GameHUD from "./GameHUD";
import { useGameSound } from "./useGameSound";
import dynamic from "next/dynamic";
const CareerRanking = dynamic(() => import("./CareerRanking"));
const ProfilePage = dynamic(() => import("./ProfilePage"));
import { useAccount } from "./useAccount";
const LearnPage = dynamic(() => import("./LearnPage"));
import SearchExplorer from "./SearchExplorer";
const DuelPage = dynamic(() => import("./DuelPage"));
const OnlineRanking = dynamic(() => import("./OnlineRanking"));
import { MODES } from "./modes";
import {
  generateChallenge,
  isRouteMode,
  validateSolution,
  solutionOptimum,
  challengeCopy,
} from "@/lib/challenges";
import GraphBoard, { PALETTE } from "./GraphBoard";
import {
  calculateScore,
  chromaticSolution,
  dailySeed,
  edgeBetween,
  generateGraph,
  hasCycle,
  minimumSpanningTree,
  pathCost,
  shortestPath,
  validateColoring,
  validatePath,
  validateTree,
  weeklyKey,
  type Difficulty,
  type Mode,
} from "@/lib/graph";

const DIFFICULTIES: Record<Difficulty, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};
type RecordItem = {
  id: string;
  mode: Mode;
  difficulty: Difficulty;
  score: number;
  seconds: number;
  date: string;
  seed: string;
  hints: number;
  mistakes: number;
};
type Modal = "help" | "result" | "circuit" | null;
const STORAGE = "graph-wars-v1";
const formatTime = (n: number) =>
  `${Math.floor(n / 60)
    .toString()
    .padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;

export default function Arena({
  authPaths,
  initialView = "home",
}: {
  initialView?: Page;
  authPaths: { signIn: string; signOut: string };
}) {
  const auth = useAccount();
  const sound = useGameSound();
  const [inMatch, setInMatch] = useState(false);
  const storageKey = auth.account
    ? `${STORAGE}:${auth.account.userId}`
    : STORAGE;
  const [loadedStorageKey, setLoadedStorageKey] = useState<string | null>(null);
  const [page, setPage] = useState<Page>(initialView);
  const [mode, setMode] = useState<Mode>("path");
  const [difficulty, setDifficulty] = useState<Difficulty>(
    initialView === "daily" ? "intermediate" : "beginner",
  );
  const [seed, setSeed] = useState(() =>
    initialView === "daily" ? dailySeed() : "first-contact",
  );
  const graph = useMemo(
    () => generateChallenge(seed, difficulty, mode),
    [seed, difficulty, mode],
  );
  const [path, setPath] = useState<string[]>(["A"]);
  const [selected, setSelected] = useState<string[]>([]);
  const [colors, setColors] = useState<Record<string, number>>({});
  const [brush, setBrush] = useState(0);
  const [colorHistory, setColorHistory] = useState<Record<string, number>[]>(
    [],
  );
  const [elapsed, setElapsed] = useState(0);
  const started = useRef(Date.now());
  const [running, setRunning] = useState(false);
  const [hints, setHints] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [solved, setSolved] = useState(false);
  const [resultScore, setResultScore] = useState(0);
  const [recorded, setRecorded] = useState(true);
  const [feedback, setFeedback] = useState<{
    kind: "error" | "success" | "info";
    text: string;
  } | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("Explorador");
  const [circuit, setCircuit] = useState<{
    round: number;
    score: number;
    seed: string;
  } | null>(null);
  const [day, setDay] = useState("");
  const completion = useRef(false);
  const [circuitDifficulty, setCircuitDifficulty] =
    useState<Difficulty>("beginner");

  useEffect(() => {
    if (auth.account) setName(auth.account.displayName);
    else if (auth.guest) setName(auth.guest.displayName);
  }, [auth.account?.displayName, auth.guest?.displayName]);
  useEffect(() => {
    if (auth.loading) return;
    setDay(dailySeed());
    if (auth.account) setName(auth.account.displayName);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (auth.account) setName(auth.account.displayName);
      else if (auth.guest) setName(auth.guest.displayName);
      else if (saved && typeof saved.name === "string")
        setName(saved.name.slice(0, 24));
      else setName("Explorador");
      if (saved && Array.isArray(saved.records))
        setRecords(
          saved.records.filter(
            (r: RecordItem) =>
              r &&
              typeof r.score === "number" &&
              Number.isFinite(r.score) &&
              typeof r.seconds === "number" &&
              typeof r.date === "string" &&
              Number.isFinite(Date.parse(r.date)) &&
              MODES.some((m) => m.id === r.mode) &&
              Object.hasOwn(DIFFICULTIES, r.difficulty) &&
              typeof r.seed === "string" &&
              typeof r.id === "string",
          ),
        );
      else setRecords([]);
    } catch {
      setRecords([]);
      if (!auth.account) setName("Explorador");
      /* Local storage is optional; play continues in memory. */
    }
    setReady(true);
    setLoadedStorageKey(storageKey);
  }, [auth.loading, auth.account?.userId, auth.guest?.id]);
  useEffect(() => {
    if (ready && loadedStorageKey === storageKey)
      try {
        localStorage.setItem(storageKey, JSON.stringify({ name, records }));
      } catch {
        /* A private browser can deny persistence. */
      }
  }, [name, records, ready, loadedStorageKey, storageKey]);
  useEffect(() => {
    if (!running || solved) return;
    const tick = () =>
      setElapsed(Math.floor((Date.now() - started.current) / 1000));
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [running, solved]);
  useEffect(() => {
    const id = window.setInterval(() => setDay(dailySeed()), 30000);
    return () => window.clearInterval(id);
  }, []);
  const totalXP = records.reduce((s, r) => s + r.score, 0);
  const level = Math.floor(totalXP / 3000) + 1;
  const xpPercent = ((totalXP % 3000) / 3000) * 100;
  const modeInfo = MODES.find((m) => m.id === mode)!;
  const cost =
    mode === "path"
      ? pathCost(graph, path)
      : mode === "tree"
        ? graph.edges
            .filter((e) => selected.includes(e.id))
            .reduce((s, e) => s + e.weight, 0)
        : mode === "color"
          ? new Set(Object.values(colors)).size
          : mode === "hamilton"
            ? new Set(path).size
            : path.length - 1;
  const cycle = mode === "tree" && hasCycle(graph, selected);
  const conflicts =
    mode === "color"
      ? graph.edges.filter(
          (e) => colors[e.a] !== undefined && colors[e.a] === colors[e.b],
        ).length
      : 0;
  const optimal = useMemo(() => solutionOptimum(graph, mode), [graph, mode]);
  const copy = challengeCopy(mode, graph, optimal);
  const activePage = page === "arena" || page === "daily";
  const weekly = records.filter(
    (r) =>
      new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/Sao_Paulo",
      }).format(new Date(r.date)) >= weeklyKey(),
  );
  const dailyDone = records.some((r) => r.seed === day);
  function clear() {
    setPath(["A"]);
    setSelected([]);
    setColors({});
    setColorHistory([]);
    setFeedback(null);
  }
  function resetRound() {
    clear();
    setElapsed(0);
    setRunning(false);
    setSolved(false);
    setHints(0);
    setHintOpen(false);
    setMistakes(0);
    completion.current = false;
  }
  function begin() {
    if (!running && !solved) {
      started.current = Date.now();
      setRunning(true);
    }
  }
  function newRound(
    nextMode = mode,
    nextDifficulty = difficulty,
    nextSeed?: string,
  ) {
    setMode(nextMode);
    setDifficulty(nextDifficulty);
    setSeed(
      nextSeed ??
        `arena-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    );
    resetRound();
    setModal(null);
  }
  function changeMode(value: Mode) {
    sound.play("select");
    if (circuit) setCircuit(null);
    newRound(value, difficulty, page === "daily" ? day : undefined);
  }
  function navigate(next: Page) {
    if (next === "arena") {
      setInMatch(false);
      setRunning(false);
    }
    sound.play("select");
    window.scrollTo({ top: 0, behavior: "instant" });
    setPage(next);
    const url = new URL(window.location.href);
    if (next === "home") url.searchParams.delete("view");
    else url.searchParams.set("view", next);
    if (next !== "learn") url.searchParams.delete("tool");
    if (next !== "duel") url.searchParams.delete("room");
    url.hash = "";
    window.history.replaceState(null, "", url);
    setCircuit(null);
    if (next === "daily") {
      newRound("path", "intermediate", day || dailySeed());
    } else if (next === "arena" && page === "daily")
      newRound("path", "beginner");
  }
  function onNode(id: string) {
    if (solved) return;
    begin();
    setFeedback(null);
    if (mode === "color") {
      setColorHistory((old) => [...old, { ...colors }]);
      sound.play("select");
      setColors((old) => ({ ...old, [id]: brush }));
      return;
    }
    if (mode === "tree") {
      setFeedback({
        kind: "info",
        text: "Clique nas arestas para construir sua rede. Você também pode arrastar os vértices.",
      });
      return;
    }
    if (id === path.at(-1)) {
      if (path.length > 1) setPath(path.slice(0, -1));
      return;
    }
    if (path.includes(id) && mode !== "euler" && mode !== "maze") {
      setFeedback({
        kind: "info",
        text: "Este vértice já está no caminho. Use Desfazer para voltar.",
      });
      return;
    }
    if (mode === "maze" && graph.blocked?.includes(id)) {
      setFeedback({
        kind: "error",
        text: "Esta sala está bloqueada. Escolha outro caminho.",
      });
      return;
    }
    if (
      mode === "maze" &&
      id === graph.end &&
      !path.includes(graph.checkpoint!)
    ) {
      setFeedback({
        kind: "error",
        text: `Pegue a chave em ${graph.checkpoint} antes de abrir a saída.`,
      });
      return;
    }
    const nextEdge = edgeBetween(graph, path.at(-1)!, id);
    if (
      mode === "euler" &&
      nextEdge &&
      path
        .slice(1)
        .some((n, i) => edgeBetween(graph, path[i], n)?.id === nextEdge.id)
    ) {
      setFeedback({
        kind: "error",
        text: "Esta aresta já foi percorrida. Desfaça uma jogada para mudar sua estratégia.",
      });
      return;
    }
    if (!nextEdge) {
      setFeedback({
        kind: "error",
        text: `Não existe uma aresta entre ${path.at(-1)} e ${id}. Escolha um vizinho conectado.`,
      });
      return;
    }
    sound.play("select");
    setPath((old) => [...old, id]);
  }
  function onEdge(id: string) {
    if (solved) return;
    begin();
    setFeedback(null);
    if (mode === "tree") {
      setSelected((old) =>
        old.includes(id) ? old.filter((x) => x !== id) : [...old, id],
      );
      return;
    }
    if (mode === "color") return;
    const e = graph.edges.find((e) => e.id === id)!;
    const current = path.at(-1)!;
    if (
      mode !== "maze" &&
      path.length > 1 &&
      edgeBetween(graph, path.at(-2)!, current)?.id === id
    ) {
      setPath(path.slice(0, -1));
      return;
    }
    if (e.a === current) onNode(e.b);
    else if (e.b === current) onNode(e.a);
    else
      setFeedback({
        kind: "info",
        text: `Continue a partir do vértice ${current}.`,
      });
  }
  function undo() {
    if (solved) return;
    setFeedback(null);
    if (isRouteMode(mode)) setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
    else if (mode === "tree") setSelected((p) => p.slice(0, -1));
    else if (colorHistory.length) {
      setColors(colorHistory.at(-1)!);
      setColorHistory((p) => p.slice(0, -1));
    }
  }
  function submit() {
    if (solved) {
      setModal("result");
      return;
    }
    begin();
    const result = validateSolution(graph, mode, path, selected, colors);
    if (!result.valid) {
      sound.play("error");
      setMistakes((x) => x + 1);
      setFeedback({ kind: "error", text: result.message });
      return;
    }
    if (completion.current) return;
    completion.current = true;
    sound.play("win");
    const seconds = running
      ? Math.floor((Date.now() - started.current) / 1000)
      : 0;
    const score = calculateScore(seconds, hints, mistakes, difficulty);
    const id = `${seed}:${difficulty}:${mode}`;
    const duplicate = records.some((r) => r.id === id);
    setElapsed(seconds);
    setResultScore(score);
    setRecorded(!duplicate);
    setSolved(true);
    setRunning(false);
    setFeedback({ kind: "success", text: result.message });
    if (!duplicate)
      setRecords((old) => [
        {
          id,
          mode,
          difficulty,
          score,
          seconds,
          date: new Date().toISOString(),
          seed,
          hints,
          mistakes,
        },
        ...old,
      ]);
    if (circuit) setCircuit({ ...circuit, score: circuit.score + score });
    setModal("result");
  }
  function getHint() {
    if (solved) return;
    begin();
    if (!hintOpen && hints === 0) setHints(1);
    setHintOpen(!hintOpen);
  }
  const hint = copy.hint;
  function nextAfterResult() {
    setInMatch(true);
    if (circuit && circuit.round < 2) {
      const round = circuit.round + 1;
      setCircuit({ ...circuit, round });
      newRound(MODES[round].id, difficulty, `${circuit.seed}-${round}`);
    } else {
      setCircuit(null);
      if (page === "daily") setPage("arena");
      newRound();
    }
  }
  function startCircuit() {
    setInMatch(true);
    sound.play("start");
    const seed = `circuit-${Date.now()}`;
    setPage("arena");
    setCircuit({ round: 0, score: 0, seed });
    newRound("path", circuitDifficulty, `${seed}-0`);
  }

  function launchGame() {
    newRound(mode, difficulty);
    setInMatch(true);
    started.current = Date.now();
    setRunning(true);
    sound.play("start");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const pageCopy = {
    home: ["INÍCIO", "Aprenda uma conexão de cada vez."],
    arena: ["ARENA SOLO", "Sua estratégia entra em campo."],
    daily: ["MISSÃO DIÁRIA", "Um dia. Uma semente. Uma nova conquista."],
    ranking: ["HALL DA FAMA", "Faça sua estratégia entrar para a história."],
    history: ["REGISTRO DE BATALHAS", "Cada conexão conta uma história."],
    learn: [
      "ACADEMIA DE GRAFOS",
      "Aprenda conceitos, pratique e acompanhe sua evolução.",
    ],
    profile: ["CARD DO JOGADOR", "Sua identidade dentro e fora da arena."],
    duel: [
      "SALAS MULTIPLAYER",
      "Mesmo desafio. Até oito mentes. Uma nova rodada.",
    ],
  } as const;
  return (
    <div
      aria-busy={!ready}
      className={`app-shell game-shell ${page === "arena" && !inMatch ? "is-lobby" : ""} ${activePage && (inMatch || page === "daily") ? "is-battle" : ""}`}
    >
      <GameHeader
        page={page}
        name={name}
        level={level}
        xp={totalXP}
        audio={sound}
        onNavigate={navigate}
      />
      <div className="main-shell">
        <main>
          {page !== "arena" && page !== "home" && (
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span />
                  GRAPH WARS //{" "}
                  {page === "duel" ? "MULTIPLAYER" : "PLAYER ZONE"}
                </div>
                <h1>{pageCopy[page][0]}</h1>
                <p>{pageCopy[page][1]}</p>
              </div>
              <button
                className="button white heading-button"
                onClick={() => setModal("help")}
              >
                <CircleHelp size={16} />
                COMO JOGAR
              </button>
            </div>
          )}
          {page === "home" ? (
            <EducationHome
              onStudy={(tool) => {
                const url = new URL(window.location.href);
                url.searchParams.set("tool", tool);
                window.history.replaceState(null, "", url);
                navigate("learn");
              }}
              onBattles={() => navigate("arena")}
            />
          ) : page === "duel" ? (
            <DuelPage
              account={auth.account}
              guest={auth.guest}
              loading={auth.loading}
              startGuest={auth.startGuest}
              signInPath={authPaths.signIn}
              onSound={sound.play}
            />
          ) : page === "profile" ? (
            <ProfilePage
              account={auth.account}
              guest={auth.guest}
              startGuest={auth.startGuest}
              onGuestPlay={() => navigate("arena")}
              loading={auth.loading}
              error={auth.error}
              saveName={auth.saveName}
              reload={auth.reload}
              signInPath={authPaths.signIn}
              signOutPath={authPaths.signOut}
              totalXP={totalXP}
              wins={records.length}
              onSaved={setName}
            />
          ) : page === "arena" && !inMatch ? (
            <GameLobby
              mode={mode}
              difficulty={difficulty}
              level={level}
              xp={totalXP}
              dailyDone={dailyDone}
              onMode={changeMode}
              onDifficulty={(value) => {
                sound.play("select");
                newRound(mode, value);
              }}
              onPlay={launchGame}
              onDuel={() => navigate("duel")}
              onDaily={() => navigate("daily")}
              onCircuit={() => setModal("circuit")}
              onLearn={() => navigate("learn")}
            />
          ) : activePage ? (
            <>
              <div className="battle-header">
                <button
                  className="battle-back"
                  onClick={() => navigate("arena")}
                >
                  <ArrowLeft size={15} />
                  LOBBY
                </button>
                <div className="battle-mission">
                  <span>
                    {circuit
                      ? `CIRCUITO // RODADA ${circuit.round + 1} DE 3`
                      : page === "daily"
                        ? "OPERAÇÃO // MISSÃO DIÁRIA"
                        : "OPERAÇÃO // SOLO"}{" "}
                  </span>
                  <h1>{modeInfo.title}</h1>
                </div>
                <div className="battle-mode-switch" aria-label="Trocar missão">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      aria-label={m.title}
                      title={m.title}
                      aria-pressed={mode === m.id}
                      className={mode === m.id ? "selected" : ""}
                      disabled={!!circuit}
                      onClick={() => changeMode(m.id)}
                    >
                      <m.icon size={17} />
                    </button>
                  ))}
                </div>
              </div>
              <section className="arena-section" id="battle-arena">
                <div className="section-heading arena-heading">
                  <h2>
                    {circuit
                      ? "DESAFIO EM CIRCUITO"
                      : page === "daily"
                        ? "DESAFIO DO DIA"
                        : "DESAFIO EM ANDAMENTO"}
                    <span className="solo-label">SOLO</span>
                  </h2>
                  <div className="difficulty-control">
                    <span>NÍVEL DE AMEAÇA</span>
                    <select
                      aria-label="Dificuldade"
                      value={difficulty}
                      disabled={!!circuit || page === "daily"}
                      onChange={(e) =>
                        newRound(mode, e.target.value as Difficulty)
                      }
                    >
                      {Object.entries(DIFFICULTIES).map(([key, value]) => (
                        <option key={key} value={key}>
                          {value}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <GameHUD
                  seconds={elapsed}
                  cost={cost}
                  label={copy.metric}
                  unit={copy.unit}
                />
                <div className="arena-grid">
                  <div className="graph-card">
                    <div className="graph-card-header">
                      <div className={`tiny-icon ${modeInfo.color}`}>
                        <modeInfo.icon size={16} />
                      </div>
                      <h3>{modeInfo.title}</h3>
                      <span className="algorithm-label">{modeInfo.tag}</span>
                      <button
                        className="icon-button new-graph"
                        title="Gerar novo grafo"
                        aria-label="Gerar novo grafo"
                        disabled={page === "daily" || !!circuit}
                        onClick={() => newRound()}
                      >
                        <Shuffle size={16} />
                      </button>
                    </div>
                    <GraphBoard
                      key={`${seed}-${difficulty}-${mode}`}
                      graph={graph}
                      mode={mode}
                      path={path}
                      selected={selected}
                      colors={colors}
                      solved={solved}
                      onNode={onNode}
                      onEdge={onEdge}
                      onUndo={undo}
                      onReset={clear}
                    />
                    <div className="graph-instruction">
                      <span className="mouse-icon">↖</span>
                      {isRouteMode(mode)
                        ? "Clique nos vértices ou arestas para traçar seu caminho."
                        : mode === "tree"
                          ? "Clique nas arestas para conectar todos os vértices."
                          : "Escolha uma cor e clique nos vértices para pintar."}
                      <span>Arraste para reorganizar</span>
                    </div>
                  </div>
                  <aside className="mission-card">
                    <div className="mission-top">
                      <span className="mission-label">
                        <Target size={15} />
                        OBJETIVO DA MISSÃO
                      </span>
                      <span className="difficulty-badge">
                        {DIFFICULTIES[difficulty]}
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
                        <strong>{formatTime(elapsed)}</strong>
                      </div>
                      <div>
                        <span>
                          {mode === "color" ? (
                            <Palette size={13} />
                          ) : (
                            <Zap size={13} />
                          )}{" "}
                          {copy.metric}
                        </span>
                        <strong className="cost-value">
                          {cost.toString().padStart(2, "0")}
                          <small>{copy.unit}</small>
                        </strong>
                      </div>
                    </div>
                    <div className="solution-status">
                      <span>
                        {isRouteMode(mode)
                          ? "SEU CAMINHO"
                          : mode === "tree"
                            ? "SUA REDE"
                            : "SUA PALETA"}
                      </span>
                      {isRouteMode(mode) ? (
                        <div className="path-chips">
                          {path.map((n, i) => (
                            <span key={`${n}-${i}`}>
                              {i > 0 && <ArrowRight size={12} />}
                              <b
                                className={
                                  i === path.length - 1 ? "current" : ""
                                }
                              >
                                {n}
                              </b>
                            </span>
                          ))}
                          {path.length === 1 && (
                            <small>Selecione o próximo vértice</small>
                          )}
                        </div>
                      ) : mode === "tree" ? (
                        <div className={`tree-status ${cycle ? "error" : ""}`}>
                          <GitBranch size={16} />
                          {selected.length} de {graph.nodes.length - 1} arestas{" "}
                          <span>
                            {cycle ? "Ciclo detectado" : "Sem ciclos"}
                          </span>
                        </div>
                      ) : (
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
                              {brush === i && <Check size={17} />}
                            </button>
                          ))}
                          <small>
                            {Object.keys(colors).length}/{graph.nodes.length}
                          </small>
                        </div>
                      )}
                    </div>
                    {mode === "maze" && (
                      <span className="maze-key-status">
                        {path.includes(graph.checkpoint!)
                          ? "Chave coletada ✓"
                          : `Chave na sala ${graph.checkpoint}`}{" "}
                        · Sala atual: {path.at(-1)}
                      </span>
                    )}
                    {mode === "color" && conflicts > 0 && (
                      <div className="inline-conflict">
                        {conflicts} {conflicts === 1 ? "conflito" : "conflitos"}{" "}
                        entre vizinhos
                      </div>
                    )}
                    <button
                      className="button primary validate-button"
                      onClick={submit}
                    >
                      {solved ? (
                        <>
                          <Trophy size={17} />
                          VER VITÓRIA
                        </>
                      ) : (
                        <>
                          <CheckCheck size={18} />
                          CONFIRMAR JOGADA
                        </>
                      )}
                      <ArrowRight size={16} />
                    </button>
                    <button
                      className="hint-button"
                      onClick={getHint}
                      disabled={solved}
                    >
                      <Lightbulb size={15} />
                      {hintOpen ? "Ocultar dica" : "Uma ajudinha?"}
                      <span>{hints ? "Dica já utilizada" : "−100 pontos"}</span>
                    </button>
                  </aside>
                </div>
                {mode === "maze" && (
                  <SearchExplorer key={`${seed}-${difficulty}`} graph={graph} />
                )}
                <div className="live-feedback" aria-live="polite">
                  {feedback && (
                    <div className={`feedback ${feedback.kind}`}>
                      {feedback.kind === "success" ? (
                        <CheckCheck size={18} />
                      ) : feedback.kind === "error" ? (
                        <CircleHelp size={18} />
                      ) : (
                        <Lightbulb size={18} />
                      )}
                      <span>{feedback.text}</span>
                      <button
                        aria-label="Fechar mensagem"
                        onClick={() => setFeedback(null)}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  {hintOpen && (
                    <div className="hint-box">
                      <Lightbulb size={19} />
                      <div>
                        <strong>Pense como um algoritmo</strong>
                        <p>{hint}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="arena-footer">
                  <span>
                    <LockKeyhole size={12} />
                    Sua solução é verificada automaticamente.
                  </span>
                  <span>
                    {page === "daily"
                      ? `Semente: ${seed}`
                      : "Não existe sorte. Existe estratégia."}
                  </span>
                </div>
              </section>
            </>
          ) : page === "ranking" ? (
            <>
              <CareerRanking />
              <OnlineRanking onPlay={() => navigate("duel")} />
              <section className="content-panel">
                <div className="panel-heading">
                  <div>
                    <h2>
                      <Trophy size={21} />
                      Seus recordes solo
                    </h2>
                    <p>
                      Semana de{" "}
                      {new Date(`${weeklyKey()}T12:00:00`).toLocaleDateString(
                        "pt-BR",
                      )}{" "}
                      · resultados locais
                    </p>
                  </div>
                  <span className="local-tag">NESTE NAVEGADOR</span>
                </div>
                <div className="stat-grid">
                  <Stat
                    label="Pontos na semana"
                    value={weekly
                      .reduce((s, r) => s + r.score, 0)
                      .toLocaleString("pt-BR")}
                    icon={<Zap size={20} />}
                  />
                  <Stat
                    label="Desafios concluídos"
                    value={String(weekly.length)}
                    icon={<Flag size={20} />}
                  />
                  <Stat
                    label="Melhor pontuação"
                    value={
                      weekly.length
                        ? String(Math.max(...weekly.map((r) => r.score)))
                        : "—"
                    }
                    icon={<Crown size={20} />}
                  />
                </div>
                <h3 className="table-title">Seus recordes por modo</h3>
                <div className="records-table">
                  {MODES.map((m, i) => {
                    const best = weekly
                      .filter((r) => r.mode === m.id)
                      .sort((a, b) => b.score - a.score)[0];
                    return (
                      <div className="ranking-row" key={m.id}>
                        <span className="rank-number">0{i + 1}</span>
                        <span className={`mode-icon ${m.color}`}>
                          <m.icon size={20} />
                        </span>
                        <div>
                          <strong>{m.title}</strong>
                          <small>
                            {best
                              ? DIFFICULTIES[best.difficulty]
                              : "Pronto para o primeiro desafio?"}
                          </small>
                        </div>
                        <span className="ranking-score">
                          {best ? `${best.score} pts` : "—"}
                        </span>
                        <span className="ranking-time">
                          {best ? formatTime(best.seconds) : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="panel-note">
                  Seu histórico é salvo neste navegador. O ranking global e as
                  temporadas chegarão com o multiplayer.
                </p>
                <button
                  className="button primary"
                  onClick={() => navigate("arena")}
                >
                  Melhorar meus recordes
                  <ArrowRight size={16} />
                </button>
              </section>
            </>
          ) : page === "history" ? (
            <section className="content-panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    <History size={21} />
                    Histórico de partidas
                  </h2>
                  <p>
                    {records.length} desafios concluídos ·{" "}
                    {totalXP.toLocaleString("pt-BR")} XP conquistados
                  </p>
                </div>
              </div>
              {records.length ? (
                <div className="history-list">
                  {records.slice(0, 100).map((r) => {
                    const m = MODES.find((m) => m.id === r.mode)!;
                    return (
                      <div className="history-row" key={r.id}>
                        <span className={`mode-icon ${m.color}`}>
                          <m.icon size={20} />
                        </span>
                        <div>
                          <strong>{m.title}</strong>
                          <small>
                            {DIFFICULTIES[r.difficulty]} ·{" "}
                            {new Date(r.date).toLocaleDateString("pt-BR")}
                          </small>
                        </div>
                        <span>{formatTime(r.seconds)}</span>
                        <strong className="text-purple">+{r.score} XP</strong>
                        <button
                          className="button white compact"
                          onClick={() => {
                            setPage("arena");
                            newRound(r.mode, r.difficulty, r.seed);
                          }}
                        >
                          Rejogar
                          <Play size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state">
                  <History size={40} />
                  <h3>Sua jornada começa com uma conexão.</h3>
                  <p>Conclua seu primeiro desafio para vê-lo aqui.</p>
                  <button
                    className="button primary"
                    onClick={() => navigate("arena")}
                  >
                    Entrar na arena
                    <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </section>
          ) : (
            <LearnPage
              storageKey={`${storageKey}:academy-v1`}
              onPlay={(nextMode) => {
                setPage("arena");
                setInMatch(true);
                sound.play("start");
                setCircuit(null);
                newRound(nextMode, "beginner");
              }}
            />
          )}
          <footer className="page-footer">
            <span>
              <Network size={13} />
              GRAPH WARS <b>ESTRATÉGIA É PODER.</b>
            </span>
            <span>SEM SORTE. SÓ CONEXÕES.</span>
            <button onClick={() => setModal("help")}>
              MANUAL DO JOGADOR
              <ArrowRight size={12} />
            </button>
          </footer>
        </main>
      </div>
      {modal && (
        <div
          className="modal-backdrop"
          onClick={() => setModal(null)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setModal(null);
          }}
        >
          <div
            className={`modal ${modal === "result" ? "result-modal" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={
              modal === "result"
                ? "Resultado da partida"
                : "Informações do jogo"
            }
            onClick={(e) => e.stopPropagation()}
          >
            <ModalFocus />
            <button
              className="modal-close"
              aria-label="Fechar janela"
              autoFocus
              onClick={() => setModal(null)}
            >
              <X size={20} />
            </button>
            {modal === "result" ? (
              <>
                <div className="victory-particles" aria-hidden="true">
                  {Array.from({ length: 16 }, (_, i) => (
                    <i key={i} style={{ "--i": i } as React.CSSProperties} />
                  ))}
                </div>
                <span className="result-trophy">
                  <Trophy size={38} />
                </span>
                <div className="eyebrow justify-center">CONEXÃO PERFEITA</div>
                <h2>
                  {circuit && circuit.round === 2
                    ? "Circuito conquistado!"
                    : "MISSÃO CUMPRIDA"}
                </h2>
                <p>{copy.result}</p>
                <div className="result-score">
                  {resultScore.toLocaleString("pt-BR")}
                  <span>
                    pontos{recorded ? " · XP conquistado" : " · treino"}
                  </span>
                </div>
                {!recorded && (
                  <p className="replay-note">
                    Você já concluiu esta semente. Rejogar não adiciona XP.
                  </p>
                )}
                <div className="result-details">
                  <div>
                    <span>Tempo</span>
                    <strong>{formatTime(elapsed)}</strong>
                  </div>
                  <div>
                    <span>{copy.resultMetric}</span>
                    <strong>{optimal}</strong>
                  </div>
                  <div>
                    <span>Dicas / tentativas</span>
                    <strong>
                      {hints} / {mistakes + 1}
                    </strong>
                  </div>
                </div>
                {circuit && (
                  <p className="circuit-total">
                    Circuito: {circuit.score.toLocaleString("pt-BR")} pontos ·{" "}
                    {circuit.round + 1}/3 concluídos
                  </p>
                )}
                <button className="button primary" onClick={nextAfterResult}>
                  {circuit && circuit.round < 2
                    ? "Próxima rodada"
                    : "Próximo desafio"}
                  <ArrowRight size={17} />
                </button>
                <button className="text-button" onClick={() => setModal(null)}>
                  Ver minha solução no grafo
                </button>
              </>
            ) : modal === "help" ? (
              <>
                <span className="modal-icon">
                  <BookOpen size={28} />
                </span>
                <h2>Uma boa ideia conecta tudo.</h2>
                <p>
                  Escolha um modo, manipule o grafo e valide sua estratégia.
                </p>
                <ol className="help-steps">
                  <li>
                    <b>1</b>
                    <div>
                      <strong>Construa a sua solução</strong>
                      <p>
                        No caminho mínimo, siga de A até G. Na árvore mínima,
                        selecione arestas. Na coloração, escolha uma cor e pinte
                        os vértices.
                      </p>
                    </div>
                  </li>
                  <li>
                    <b>2</b>
                    <div>
                      <strong>Teste, ajuste, aprenda</strong>
                      <p>
                        Use Desfazer ou Limpar para ajustar a solução. Arraste
                        os vértices para enxergar melhor. Você também pode usar
                        Tab e Enter.
                      </p>
                    </div>
                  </li>
                  <li>
                    <b>3</b>
                    <div>
                      <strong>Conquiste seus pontos</strong>
                      <p>
                        Uma solução ótima vale 1.000 pontos. Intermediário:
                        +250. Avançado: +500. Velocidade: até +300 (−2 por
                        segundo). Cada dica custa 100; cada validação incorreta,
                        50. Mínimo: 100.
                      </p>
                    </div>
                  </li>
                </ol>
                <button
                  className="button primary"
                  onClick={() => setModal(null)}
                >
                  Entendi. Vamos jogar.
                  <ArrowRight size={16} />
                </button>
              </>
            ) : (
              <>
                <span className="modal-icon">
                  <Trophy size={30} />
                </span>
                <h2>
                  Três desafios.
                  <br />
                  Uma mente estratégica.
                </h2>
                <p>
                  Um circuito solo com caminho mínimo, árvore mínima e
                  coloração. Seus pontos se somam a cada rodada.
                </p>
                <div className="circuit-modes">
                  {MODES.slice(0, 3).map((m, i) => (
                    <span key={m.id}>
                      <b>0{i + 1}</b>
                      <m.icon size={20} />
                      {m.title}
                    </span>
                  ))}
                </div>
                <label className="form-label">
                  Dificuldade
                  <select
                    value={circuitDifficulty}
                    onChange={(e) =>
                      setCircuitDifficulty(e.target.value as Difficulty)
                    }
                  >
                    {Object.entries(DIFFICULTIES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="button primary" onClick={startCircuit}>
                  Iniciar circuito
                  <Play size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function Stat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="stat-card">
      <span>{icon}</span>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}
function ModalFocus() {
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const dialog = document.querySelector('[role="dialog"]') as HTMLElement;
    const handler = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const elements = dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input,select,[tabindex="0"]',
      );
      const first = elements[0],
        last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return null;
}
