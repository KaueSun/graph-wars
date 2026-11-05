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
} from "lucide-react";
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

const MODES = [
  {
    id: "path" as Mode,
    title: "Caminho mínimo",
    description: "Encontre a melhor rota.",
    icon: Route,
    tag: "DIJKSTRA",
    color: "purple",
  },
  {
    id: "tree" as Mode,
    title: "Árvore mínima",
    description: "Conecte. Economize. Vença.",
    icon: GitBranch,
    tag: "KRUSKAL",
    color: "orange",
  },
  {
    id: "color" as Mode,
    title: "Coloração",
    description: "Cores certas, zero conflitos.",
    icon: Palette,
    tag: "COLORAÇÃO",
    color: "teal",
  },
];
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
type Page = "arena" | "daily" | "ranking" | "history" | "learn";
type Modal = "help" | "online" | "profile" | "result" | "circuit" | null;
const STORAGE = "graph-wars-v1";
const formatTime = (n: number) =>
  `${Math.floor(n / 60)
    .toString()
    .padStart(2, "0")}:${(n % 60).toString().padStart(2, "0")}`;

export default function Arena() {
  const [page, setPage] = useState<Page>("arena");
  const [mode, setMode] = useState<Mode>("path");
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner");
  const [seed, setSeed] = useState("first-contact");
  const graph = useMemo(
    () => generateGraph(seed, difficulty),
    [seed, difficulty],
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
  const [draftName, setDraftName] = useState("Explorador");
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
    setDay(dailySeed());
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE) || "null");
      if (saved && typeof saved.name === "string")
        setName(saved.name.slice(0, 24));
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
              ["path", "tree", "color"].includes(r.mode) &&
              Object.hasOwn(DIFFICULTIES, r.difficulty) &&
              typeof r.seed === "string" &&
              typeof r.id === "string",
          ),
        );
    } catch {
      /* Local storage is optional; play continues in memory. */
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(STORAGE, JSON.stringify({ name, records }));
      } catch {
        /* A private browser can deny persistence. */
      }
  }, [name, records, ready]);
  useEffect(() => {
    if (!running || solved) return;
    const tick = () =>
      setElapsed(Math.floor((Date.now() - started.current) / 1000));
    const id = window.setInterval(tick, 250);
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
        : new Set(Object.values(colors)).size;
  const cycle = mode === "tree" && hasCycle(graph, selected);
  const conflicts =
    mode === "color"
      ? graph.edges.filter(
          (e) => colors[e.a] !== undefined && colors[e.a] === colors[e.b],
        ).length
      : 0;
  const optimal = useMemo(
    () =>
      mode === "path"
        ? shortestPath(graph).cost
        : mode === "tree"
          ? minimumSpanningTree(graph).cost
          : chromaticSolution(graph).count,
    [graph, mode],
  );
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
    if (circuit) setCircuit(null);
    newRound(value, difficulty, page === "daily" ? day : undefined);
  }
  function navigate(next: Page) {
    setPage(next);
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
    if (path.includes(id)) {
      setFeedback({
        kind: "info",
        text: "Este vértice já está no caminho. Use Desfazer para voltar.",
      });
      return;
    }
    if (!edgeBetween(graph, path.at(-1)!, id)) {
      setFeedback({
        kind: "error",
        text: `Não existe uma aresta entre ${path.at(-1)} e ${id}. Escolha um vizinho conectado.`,
      });
      return;
    }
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
    if (mode === "path") setPath((p) => (p.length > 1 ? p.slice(0, -1) : p));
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
    const result =
      mode === "path"
        ? validatePath(graph, path)
        : mode === "tree"
          ? validateTree(graph, selected)
          : validateColoring(graph, colors);
    if (!result.valid) {
      setMistakes((x) => x + 1);
      setFeedback({ kind: "error", text: result.message });
      return;
    }
    if (completion.current) return;
    completion.current = true;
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
  const hint =
    mode === "path"
      ? `O menor caminho nem sempre usa menos arestas. Some os pesos de cada rota. Comece comparando as saídas de ${graph.start} e mantenha o menor custo conhecido até cada vértice.`
      : mode === "tree"
        ? `Você precisa de ${graph.nodes.length - 1} arestas. Considere as de menor peso primeiro e pule qualquer ligação que feche um ciclo.`
        : `Este grafo pode ser colorido com ${optimal} cores. Comece pelos vértices com mais vizinhos e reserve cores diferentes para os vértices de cada triângulo.`;
  function nextAfterResult() {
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
    const seed = `circuit-${Date.now()}`;
    setPage("arena");
    setCircuit({ round: 0, score: 0, seed });
    newRound("path", circuitDifficulty, `${seed}-0`);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => navigate("arena")}
          aria-label="Graph Wars, início"
        >
          <span className="brand-mark">
            <Network size={24} />
          </span>
          <span>
            graph<span className="brand-light">wars</span>
            <small>CONNECT YOUR MIND</small>
          </span>
        </button>
        <div className="sidebar-label">PLAYGROUND</div>
        <nav aria-label="Navegação principal">
          <button
            className={page === "arena" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("arena")}
          >
            <LayoutGrid size={18} />
            Arena
            <span className="nav-dot" />
          </button>
          <button
            className={page === "daily" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("daily")}
          >
            <Flame size={18} />
            Desafio diário<span className="small-badge">1</span>
          </button>
          <button className="nav-item" onClick={() => setModal("online")}>
            <Swords size={18} />
            Duelo 1v1
            <LockKeyhole size={12} className="nav-lock" />
          </button>
          <button className="nav-item" onClick={() => setModal("circuit")}>
            <Trophy size={18} />
            Circuito
          </button>
        </nav>
        <div className="sidebar-label second">SUA JORNADA</div>
        <nav aria-label="Sua jornada">
          <button
            className={page === "ranking" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("ranking")}
          >
            <Medal size={18} />
            Ranking semanal
          </button>
          <button
            className={page === "history" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("history")}
          >
            <History size={18} />
            Histórico
          </button>
          <button
            className={page === "learn" ? "nav-item active" : "nav-item"}
            onClick={() => navigate("learn")}
          >
            <BookOpen size={18} />
            Aprender
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="level-card">
            <div className="level-top">
              <span className="level-icon">
                <Zap size={17} />
              </span>
              <div>
                <strong>Mente em evolução</strong>
                <span>
                  Nível {level} · {level < 4 ? "Explorador" : "Estrategista"}
                </span>
              </div>
            </div>
            <div className="level-track">
              <i style={{ width: `${xpPercent}%` }} />
            </div>
            <div className="level-caption">
              <span>{(totalXP % 3000).toLocaleString("pt-BR")} XP</span>
              <span>3.000 XP</span>
            </div>
          </div>
          <button className="help-nav" onClick={() => setModal("help")}>
            <CircleHelp size={17} />
            Como jogar
            <ChevronRight size={14} />
          </button>
          <span className="sidebar-version">
            GRAPH WARS <b>·</b> EARLY ACCESS
          </span>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            Playground
            <ChevronRight size={13} />
            <strong>
              {page === "arena"
                ? "Arena"
                : page === "daily"
                  ? "Desafio diário"
                  : page === "ranking"
                    ? "Ranking semanal"
                    : page === "history"
                      ? "Histórico"
                      : "Aprender"}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="xp-pill">
              <Zap size={14} />
              {totalXP.toLocaleString("pt-BR")} XP
            </span>
            <span className="topbar-divider" />
            <button
              className="profile-button"
              onClick={() => {
                setDraftName(name);
                setModal("profile");
              }}
            >
              <span className="avatar">{name.slice(0, 2).toUpperCase()}</span>
              <span>
                {name}
                <small>Nível {level}</small>
              </span>
              <ChevronRight size={14} />
            </button>
          </div>
        </header>
        <main>
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span /> PENSE. CONECTE. CONQUISTE.
              </div>
              <h1>
                {page === "daily"
                  ? "Um novo dia. Um novo desafio."
                  : page === "ranking"
                    ? "Sua melhor versão, toda semana."
                    : page === "history"
                      ? "Cada conexão conta."
                      : page === "learn"
                        ? "Grandes ideias. Conexões simples."
                        : "Sua próxima jogada começa aqui."}
              </h1>
              <p>
                {page === "arena"
                  ? "Transforme estratégia em conexões. Escolha um desafio e entre na arena."
                  : page === "daily"
                    ? "A mesma semente para todos. Uma solução para você encontrar."
                    : page === "ranking"
                      ? "Acompanhe seus melhores resultados desta semana neste navegador."
                      : page === "history"
                        ? "Revisite suas conquistas e acompanhe sua evolução."
                        : "Aprenda os conceitos enquanto coloca sua estratégia em prática."}
              </p>
            </div>
            {activePage && (
              <button
                className="button white heading-button"
                onClick={() => setModal("help")}
              >
                <BookOpen size={16} />
                Guia rápido
                <ArrowRight size={15} />
              </button>
            )}
          </div>
          {activePage ? (
            <>
              <section className="hero-banner">
                <div className="hero-content">
                  <span className="hero-tag">
                    <Sparkles size={12} />
                    {circuit
                      ? `CIRCUITO · RODADA ${circuit.round + 1} DE 3`
                      : page === "daily"
                        ? "DESAFIO DO DIA"
                        : "SUA MENTE É A MELHOR ESTRATÉGIA"}
                  </span>
                  <h2>
                    {page === "daily" ? (
                      "Uma semente. Muitas estratégias."
                    ) : (
                      <>
                        Nem toda guerra
                        <br />
                        se vence pela força.
                      </>
                    )}
                  </h2>
                  <p>
                    {page === "daily"
                      ? "Resolva o desafio e registre sua conquista de hoje."
                      : "Encontre caminhos. Construa conexões. Pense além do óbvio."}
                  </p>
                  <div className="hero-bottom">
                    <span>
                      <i />3 modos para dominar
                    </span>
                    <span>
                      Infinitas conexões para explorar
                      <ArrowRight size={14} />
                    </span>
                  </div>
                </div>
                <div className="hero-art" aria-hidden="true">
                  <svg viewBox="0 0 460 240">
                    <defs>
                      <radialGradient id="heroGlow">
                        <stop stopColor="#a891ff" stopOpacity=".45" />
                        <stop offset="1" stopColor="#a891ff" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <circle cx="225" cy="122" r="170" fill="url(#heroGlow)" />
                    {[
                      [75, 150, 155, 65],
                      [75, 150, 195, 185],
                      [155, 65, 245, 110],
                      [155, 65, 300, 35],
                      [195, 185, 245, 110],
                      [195, 185, 340, 180],
                      [245, 110, 300, 35],
                      [245, 110, 340, 180],
                      [245, 110, 395, 100],
                      [300, 35, 395, 100],
                      [340, 180, 395, 100],
                    ].map(([x1, y1, x2, y2], i) => (
                      <line
                        key={i}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={
                          i === 0 || i === 2 || i === 8 ? "#c4b5fd" : "#a996ef"
                        }
                        strokeWidth={i === 0 || i === 2 || i === 8 ? "3" : "1"}
                        opacity={i === 0 || i === 2 || i === 8 ? "1" : ".35"}
                      />
                    ))}
                    {[
                      [75, 150],
                      [155, 65],
                      [195, 185],
                      [245, 110],
                      [300, 35],
                      [340, 180],
                      [395, 100],
                    ].map(([cx, cy], i) => (
                      <g key={i}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={i === 3 ? 30 : 21}
                          fill={i === 3 ? "#d4c7ff" : "#6d50bf"}
                          stroke="#b39af9"
                          strokeWidth="1.5"
                        />
                        <text
                          x={cx}
                          y={cy + 5}
                          textAnchor="middle"
                          fill={i === 3 ? "#553797" : "#e5dcff"}
                          fontSize="14"
                          fontWeight="600"
                        >
                          {String.fromCharCode(65 + i)}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <span className="art-label one">think connected.</span>
                  <span className="art-label two">∞ possibilidades</span>
                </div>
              </section>
              <section className="modes-section" aria-label="Modos de jogo">
                <div className="section-heading">
                  <h2>
                    Escolha seu desafio <span>01 — 03</span>
                  </h2>
                  <span className="section-note">
                    <span className="status-dot" /> Aprenda jogando
                  </span>
                </div>
                <div className="mode-grid">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      className={`mode-card ${m.color} ${mode === m.id ? "chosen" : ""}`}
                      onClick={() => changeMode(m.id)}
                      disabled={!!circuit}
                    >
                      <span className="mode-icon">
                        <m.icon size={21} />
                      </span>
                      <span className="mode-copy">
                        <strong>{m.title}</strong>
                        <small>{m.description}</small>
                      </span>
                      <span className="mode-radio">
                        {mode === m.id && <span />}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
              <section className="arena-section">
                <div className="section-heading arena-heading">
                  <h2>
                    {circuit
                      ? "Circuito de estratégia"
                      : page === "daily"
                        ? "Arena diária"
                        : "Arena de treino"}
                    <span className="solo-label">SOLO</span>
                  </h2>
                  <div className="difficulty-control">
                    <span>Dificuldade</span>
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
                      {mode === "path"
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
                        SUA MISSÃO
                      </span>
                      <span className="difficulty-badge">
                        {DIFFICULTIES[difficulty]}
                      </span>
                    </div>
                    <h3>
                      {mode === "path" ? (
                        <>
                          De <span>A</span> até <span>G</span>.<br />
                          Pelo menor custo.
                        </>
                      ) : mode === "tree" ? (
                        <>
                          Uma rede completa.
                          <br />O menor custo.
                        </>
                      ) : (
                        <>
                          Vizinhos diferentes.
                          <br />O mínimo de cores.
                        </>
                      )}
                    </h3>
                    <p className="mission-description">
                      {mode === "path"
                        ? "Encontre o caminho de menor peso entre os vértices de início e destino."
                        : mode === "tree"
                          ? "Conecte todos os vértices sem criar ciclos e com a menor soma de pesos."
                          : "Vértices conectados por uma aresta precisam ter cores diferentes."}
                    </p>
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
                          {mode === "color" ? "Cores usadas" : "Custo atual"}
                        </span>
                        <strong className="cost-value">
                          {cost.toString().padStart(2, "0")}
                          <small>{mode === "color" ? "cores" : "pts"}</small>
                        </strong>
                      </div>
                    </div>
                    <div className="solution-status">
                      <span>
                        {mode === "path"
                          ? "SEU CAMINHO"
                          : mode === "tree"
                            ? "SUA REDE"
                            : "SUA PALETA"}
                      </span>
                      {mode === "path" ? (
                        <div className="path-chips">
                          {path.map((n, i) => (
                            <span key={n}>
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
                          Ver resultado
                        </>
                      ) : (
                        <>
                          <CheckCheck size={18} />
                          Validar solução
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
              <section className="bottom-cards">
                <button
                  className="daily-card"
                  onClick={() => navigate("daily")}
                >
                  <span className="daily-icon">
                    <Flame size={24} />
                  </span>
                  <div>
                    <span className="eyebrow-small">
                      UM NOVO GRAFO A CADA DIA
                    </span>
                    <h3>Seu desafio diário espera.</h3>
                    <p>
                      {dailyDone
                        ? "Missão de hoje concluída. Volte amanhã!"
                        : "Uma dose diária de estratégia para a sua mente."}
                    </p>
                  </div>
                  <span className="daily-arrow">
                    <ArrowRight size={19} />
                  </span>
                </button>
                <button
                  className="future-card"
                  onClick={() => setModal("online")}
                >
                  <span className="future-icon">
                    <Swords size={24} />
                  </span>
                  <div>
                    <span className="eyebrow-small">A PRÓXIMA CONEXÃO</span>
                    <h3>Dois jogadores. Um objetivo.</h3>
                    <p>Duelos em tempo real estão a caminho.</p>
                  </div>
                  <span className="soon-badge">EM BREVE</span>
                </button>
              </section>
            </>
          ) : page === "ranking" ? (
            <section className="content-panel">
              <div className="panel-heading">
                <div>
                  <h2>
                    <Trophy size={21} />
                    Ranking semanal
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
            <section className="learn-grid">
              {MODES.map((m, i) => (
                <article className="learn-card" key={m.id}>
                  <span className={`mode-icon ${m.color}`}>
                    <m.icon size={24} />
                  </span>
                  <span className="learn-index">0{i + 1}</span>
                  <h2>{m.title}</h2>
                  <p>
                    {i === 0
                      ? "Imagine ir de casa ao trabalho. Cada rua tem um custo. O melhor caminho é aquele com a menor soma, mesmo que passe por mais cruzamentos."
                      : i === 1
                        ? "Você precisa levar internet a todas as cidades. Cada cabo custa dinheiro. Conecte toda a rede sem criar voltas desnecessárias."
                        : "Imagine organizar provas: matérias com alunos em comum não podem ter o mesmo horário. Cada cor é um horário e cada aresta é um conflito."}
                  </p>
                  <div className="learn-algorithm">
                    <span>COMO PENSAR</span>
                    <p>
                      {i === 0
                        ? "Dijkstra: comece com custo zero na origem. Visite o vértice de menor distância conhecida e atualize os custos dos seus vizinhos."
                        : i === 1
                          ? "Kruskal: ordene as arestas pelo menor peso. Adicione uma por vez, pulando qualquer aresta que forme um ciclo. Pare em n − 1 arestas."
                          : "Comece pelos vértices com mais vizinhos. Atribua uma cor diferente das cores adjacentes e tente reutilizar as cores existentes."}
                    </p>
                  </div>
                  <button
                    className="button white"
                    onClick={() => {
                      setPage("arena");
                      setCircuit(null);
                      newRound(m.id, "beginner");
                    }}
                  >
                    Experimentar na prática
                    <ArrowRight size={16} />
                  </button>
                </article>
              ))}
              <div className="coming-modes">
                <span>
                  <Network size={19} />
                  Mais conexões pela frente
                </span>
                <p>
                  Labirintos com BFS e DFS · Caminhos eulerianos · Desafios
                  hamiltonianos
                </p>
                <span className="soon-badge">PRÓXIMAS ETAPAS</span>
              </div>
            </section>
          )}
          <footer className="page-footer">
            <span>
              graphwars <b>© {new Date().getFullYear()}</b>
            </span>
            <span>Feito para mentes que conectam.</span>
            <button onClick={() => setModal("help")}>
              Regras do jogo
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
                : modal === "profile"
                  ? "Perfil do jogador"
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
                <span className="result-trophy">
                  <Trophy size={38} />
                </span>
                <div className="eyebrow justify-center">CONEXÃO PERFEITA</div>
                <h2>
                  {circuit && circuit.round === 2
                    ? "Circuito conquistado!"
                    : "Estratégia vencedora."}
                </h2>
                <p>
                  {mode === "path"
                    ? "Você encontrou um caminho de custo mínimo."
                    : mode === "tree"
                      ? "Você construiu uma árvore geradora mínima."
                      : "Você usou o menor número possível de cores."}
                </p>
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
                    <span>
                      {mode === "color" ? "Cores mínimas" : "Custo ótimo"}
                    </span>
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
            ) : modal === "online" ? (
              <>
                <span className="modal-icon">
                  <Swords size={30} />
                </span>
                <span className="soon-badge">PRÓXIMA ETAPA</span>
                <h2>
                  Seu próximo rival
                  <br />
                  pensa como você?
                </h2>
                <p>
                  O duelo 1v1 será a próxima etapa do Graph Wars: mesmo grafo,
                  mesmo objetivo, disputa em tempo real.
                </p>
                <div className="online-features">
                  <span>
                    <LockKeyhole size={17} />
                    Salas privadas
                  </span>
                  <span>
                    <Trophy size={17} />
                    Torneios online
                  </span>
                  <span>
                    <Medal size={17} />
                    Ranking e temporadas
                  </span>
                </div>
                <p className="panel-note">
                  Esta versão já oferece três modos solo e circuitos locais.
                  Partidas online ainda não estão disponíveis.
                </p>
                <button
                  className="button primary"
                  onClick={() => {
                    setModal("circuit");
                  }}
                >
                  Jogar um circuito solo
                  <ArrowRight size={16} />
                </button>
              </>
            ) : modal === "circuit" ? (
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
                  {MODES.map((m, i) => (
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
            ) : (
              <>
                <span className="modal-icon">
                  <Network size={30} />
                </span>
                <h2>Uma mente. Sua identidade.</h2>
                <p>Personalize o nome que aparece na sua arena.</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setName(draftName.trim() || "Explorador");
                    setModal(null);
                  }}
                >
                  <label className="form-label">
                    Nome do jogador
                    <input
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      maxLength={24}
                      placeholder="Seu nome"
                      required
                    />
                  </label>
                  <div className="result-details">
                    <div>
                      <span>Nível</span>
                      <strong>{level}</strong>
                    </div>
                    <div>
                      <span>XP total</span>
                      <strong>{totalXP}</strong>
                    </div>
                    <div>
                      <span>Conquistas</span>
                      <strong>{records.length}</strong>
                    </div>
                  </div>
                  <button type="submit" className="button primary">
                    Salvar perfil
                    <Check size={16} />
                  </button>
                </form>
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
