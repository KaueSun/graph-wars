"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Flag,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import type { Difficulty } from "@/lib/graph";
import {
  cardFor,
  EXAM_IDS,
  STUDY_CARDS,
  STUDY_GROUPS,
  type StudyGroup,
} from "@/lib/study/catalog";
import { studyMission } from "@/lib/study/generator";
import type { StudyMission as Mission, StudyRecord } from "@/lib/study/types";
import StudyMission, { type StudyCompletion } from "./StudyMission";

const EXAM_SECONDS = 15 * 60;
type Session = {
  seed: string;
  ids: string[];
  index: number;
  exam: boolean;
  deadline: number;
  records: StudyRecord[];
};
const difficultyNames: Record<Difficulty, string> = {
  beginner: "Iniciante",
  intermediate: "Intermediário",
  advanced: "Avançado",
};
const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;

function readRecords(value: string | null): StudyRecord[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (r): r is StudyRecord =>
          r &&
          typeof r === "object" &&
          typeof r.id === "string" &&
          typeof r.seed === "string" &&
          STUDY_CARDS.some((c) => c.id === r.missionId) &&
          Object.hasOwn(difficultyNames, r.difficulty) &&
          r.completed === true &&
          [r.score, r.mistakes, r.hints, r.seconds].every(
            (n) => Number.isFinite(n) && n >= 0,
          ) &&
          typeof r.date === "string",
      )
      .slice(0, 200);
  } catch {
    return [];
  }
}
export default function StudyAcademy({
  storageKey,
  onManual,
}: {
  storageKey: string;
  onManual: () => void;
}) {
  const completionRef = useRef<HTMLElement>(null);
  const [records, setRecords] = useState<StudyRecord[]>([]),
    [loadedKey, setLoadedKey] = useState(""),
    [storageError, setStorageError] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("beginner"),
    [filter, setFilter] = useState<"exam" | "foundations" | "all" | "review">(
      "exam",
    );
  const [session, setSession] = useState<Session | null>(null),
    [mission, setMission] = useState<Mission | null>(null),
    [result, setResult] = useState<StudyCompletion | null>(null);
  const [summary, setSummary] = useState<{
      session: Session;
      expired: boolean;
    } | null>(null),
    [remaining, setRemaining] = useState(EXAM_SECONDS);
  useEffect(() => {
    if (result) {
      completionRef.current?.focus({ preventScroll: true });
      completionRef.current?.scrollIntoView({
        behavior: "instant",
        block: "center",
      });
    }
  }, [result]);
  useEffect(() => {
    if (mission) window.scrollTo({ top: 0, behavior: "instant" });
  }, [mission]);
  useEffect(() => {
    try {
      setRecords(readRecords(localStorage.getItem(storageKey)));
      setStorageError(false);
    } catch {
      setRecords([]);
      setStorageError(true);
    }
    setLoadedKey(storageKey);
    setSession(null);
    setMission(null);
    setResult(null);
    setSummary(null);
  }, [storageKey]);
  useEffect(() => {
    if (loadedKey !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch {
      setStorageError(true);
    }
  }, [records, storageKey, loadedKey]);
  useEffect(() => {
    if (!session?.exam) return;
    const tick = () => {
      const seconds = Math.max(
        0,
        Math.ceil((session.deadline - Date.now()) / 1000),
      );
      setRemaining(seconds);
      if (!seconds) {
        setSummary({ session, expired: true });
        setSession(null);
        setMission(null);
        setResult(null);
      }
    };
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [session]);
  const mastered = new Set(records.map((r) => r.missionId)),
    perfect = new Set(
      records.filter((r) => !r.mistakes && !r.hints).map((r) => r.missionId),
    );
  const latest = useMemo(() => {
    const map = new Map<string, StudyRecord>();
    for (const record of records)
      if (!map.has(record.missionId)) map.set(record.missionId, record);
    return map;
  }, [records]);
  const review = new Set(
    [...latest.values()]
      .filter((r) => r.mistakes || r.hints)
      .map((r) => r.missionId),
  );
  const xp = records.reduce((sum, r) => sum + r.score, 0),
    rank =
      xp >= 15000
        ? "ARQUITETO"
        : xp >= 6000
          ? "ESTRATEGISTA"
          : xp >= 2000
            ? "EXPLORADOR"
            : "RECRUTA";
  const available = STUDY_CARDS.filter(
    (c) =>
      filter === "all" ||
      (filter === "exam"
        ? c.group !== "foundations"
        : filter === "foundations"
          ? c.group === "foundations"
          : review.has(c.id)),
  );

  function start(id?: string, replay?: StudyRecord) {
    const seed = crypto.randomUUID();
    const level = replay?.difficulty ?? difficulty;
    const ids = id ? [id] : [...EXAM_IDS];
    if (!id) {
      // Rotate skills within each exam subject, while preserving all six subjects.
      const variants = [
        ["dijkstra"],
        ["vertex-color", "edge-color", "greedy"],
        ["degrees", "reachability", "scc", "directed-path"],
        ["topological", "topological-cycle"],
        ["flow", "residual-flow"],
        ["hamilton-cycle", "hamilton-cut"],
      ];
      const bytes = new Uint8Array(variants.length);
      crypto.getRandomValues(bytes);
      variants.forEach((options, i) => {
        ids[i] = options[bytes[i] % options.length];
      });
    }
    const next: Session = {
      seed,
      ids,
      index: 0,
      exam: !id,
      deadline: Date.now() + EXAM_SECONDS * 1000,
      records: [],
    };
    setSession(next);
    setSummary(null);
    setResult(null);
    setRemaining(EXAM_SECONDS);
    setDifficulty(level);
    setMission(studyMission(ids[0], replay?.seed ?? `${seed}:0`, level));
  }
  function complete(completion: StudyCompletion) {
    if (!mission || !session || result) return;
    const score = Math.max(
      100,
      1000 +
        { beginner: 0, intermediate: 150, advanced: 300 }[mission.difficulty] -
        completion.mistakes * 70 -
        completion.hints * 120,
    );
    const record: StudyRecord = {
      id: crypto.randomUUID(),
      missionId: mission.id,
      seed: mission.seed,
      difficulty: mission.difficulty,
      score,
      mistakes: completion.mistakes,
      hints: completion.hints,
      seconds: completion.seconds,
      completed: true,
      date: new Date().toISOString(),
    };
    setRecords((old) => [record, ...old].slice(0, 200));
    setSession({ ...session, records: [...session.records, record] });
    setResult(completion);
  }
  function next() {
    if (!session) return;
    if (session.exam) {
      const index = session.index + 1;
      if (index === session.ids.length) {
        setSummary({ session, expired: false });
        setSession(null);
        setMission(null);
        setResult(null);
        return;
      }
      setSession({ ...session, index });
      setMission(
        studyMission(
          session.ids[index],
          `${session.seed}:${index}`,
          difficulty,
        ),
      );
      setResult(null);
    } else start(session.ids[0]);
  }
  function exit() {
    if (session?.exam)
      setSummary({ session, expired: Date.now() >= session.deadline });
    setSession(null);
    setMission(null);
    setResult(null);
  }

  if (summary) {
    const completed = summary.session.records,
      points = completed.reduce((sum, r) => sum + r.score, 0);
    return (
      <section className="study-exam-results">
        <div className="study-result-emblem">
          <Trophy size={40} />
        </div>
        <p className="study-eyebrow">RELATÓRIO DO CIRCUITO</p>
        <h2>
          {summary.expired
            ? "Tempo esgotado."
            : completed.length === summary.session.ids.length
              ? "Missão cumprida."
              : "Pausa para reagrupar."}
        </h2>
        <p>
          {completed.length} de 6 desafios concluídos ·{" "}
          {points.toLocaleString("pt-BR")} pontos de estudo.
        </p>
        <div className="study-report-list">
          {summary.session.ids.map((id, i) => {
            const r = completed[i];
            return (
              <article key={`${id}:${i}`}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <b>{cardFor(id).title}</b>
                  <small>
                    {r
                      ? `${r.mistakes} erros · ${r.hints} dicas · ${clock(r.seconds)}`
                      : "Não concluído — ainda há espaço para treinar."}
                  </small>
                </div>
                <strong>{r ? `${r.score} pts` : "Pendente"}</strong>
              </article>
            );
          })}
        </div>
        <div className="study-summary-actions">
          <button
            className="study-primary"
            onClick={() => {
              setSummary(null);
              setFilter("review");
            }}
          >
            Revisar os erros
            <RotateCcw size={16} />
          </button>
          <button onClick={() => setSummary(null)}>Mapa de missões</button>
          <button onClick={() => start()}>Novo circuito</button>
        </div>
        <p className="study-note">
          Os assuntos variam dentro das seis frentes. O resultado registra a
          prática, sem estimar sua nota na prova.
        </p>
      </section>
    );
  }
  if (mission && session) {
    const last = session.records.at(-1);
    return (
      <div className="study-active">
        {session.exam && (
          <div className="study-exam-bar">
            <span>
              <Flag size={16} /> CIRCUITO · {session.index + 1}/6
            </span>
            <b className={remaining < 120 ? "urgent" : ""}>
              <Clock3 size={17} />
              {clock(remaining)}
            </b>
            <span>Sem dicas · 15 minutos no total</span>
          </div>
        )}
        <StudyMission
          key={`${mission.id}:${mission.seed}`}
          mission={mission}
          exam={session.exam}
          done={Boolean(result)}
          onComplete={complete}
          onExit={exit}
        />
        {result && (
          <section
            ref={completionRef}
            tabIndex={-1}
            className="study-completion"
            aria-live="polite"
          >
            <div>
              <span className="study-eyebrow">DESAFIO CONCLUÍDO</span>
              <h3>+{last?.score} pontos de estudo</h3>
              <p>{result.message}</p>
              <small>
                {result.mistakes} erros · {result.hints} dicas ·{" "}
                {clock(result.seconds)}
              </small>
            </div>
            <div>
              <button className="study-primary" onClick={next}>
                {session.exam
                  ? session.index === 5
                    ? "Ver resultado"
                    : "Próximo desafio"
                  : "Nova variação"}
                <ArrowRight size={18} />
              </button>
              <button onClick={exit}>Voltar ao mapa</button>
            </div>
          </section>
        )}
      </div>
    );
  }
  return (
    <section className="study-academy">
      <div className="study-hero">
        <div>
          <span className="study-eyebrow">
            <Sparkles size={15} /> OPERAÇÃO: PROVA DE GRAFOS
          </span>
          <h2>
            Seu próximo nível
            <br />
            começa na <em>próxima jogada.</em>
          </h2>
          <p>
            Os assuntos da sua prova viraram missões. Manipule redes, execute
            algoritmos e descubra por que cada estratégia funciona.
          </p>
          <div className="study-hero-actions">
            <button className="study-primary" onClick={() => start()}>
              <Flag size={17} />
              Circuito da prova
              <ArrowRight size={18} />
            </button>
            <span>6 desafios · 15 minutos · sem dicas</span>
          </div>
        </div>
        <div className="study-radar" aria-hidden="true">
          <svg viewBox="0 0 260 240">
            <circle cx="130" cy="120" r="103" />
            <circle cx="130" cy="120" r="69" />
            <path d="M130 17 L219 69 L219 172 L130 223 L41 172 L41 69 Z M130 17 L130 223 M41 69 L219 172 M41 172 L219 69" />
            <path
              className="study-radar-area"
              d="M130 34 L200 80 L182 150 L130 201 L70 153 L58 78 Z"
            />
            {[
              [130, 34],
              [200, 80],
              [182, 150],
              [130, 201],
              [70, 153],
              [58, 78],
            ].map(([x, y], i) => (
              <g key={i}>
                <circle cx={x} cy={y} r="6" />
                <text x={x} y={y - 12} textAnchor="middle">
                  0{i + 1}
                </text>
              </g>
            ))}
          </svg>
          <span>SEIS FRENTES. UMA ESTRATÉGIA.</span>
        </div>
      </div>
      <div className="study-progress">
        <div>
          <Target size={20} />
          <span>
            <b>
              {mastered.size}
              <small> / {STUDY_CARDS.length}</small>
            </b>
            missões concluídas
          </span>
        </div>
        <div>
          <ShieldCheck size={20} />
          <span>
            <b>{perfect.size}</b>sem erros nem dicas
          </span>
        </div>
        <div>
          <Trophy size={20} />
          <span>
            <b>{xp.toLocaleString("pt-BR")}</b>pontos de estudo
          </span>
        </div>
        <div className="study-rank">
          <span>
            SEU POSTO<b>{rank}</b>
          </span>
          <small>Progresso salvo neste navegador</small>
        </div>
      </div>
      {storageError && (
        <p className="study-feedback incorrect">
          Este navegador não permitiu salvar o progresso. As missões continuam
          disponíveis.
        </p>
      )}
      <div className="study-map-toolbar">
        <div className="study-tabs" role="group" aria-label="Filtrar missões">
          {(
            [
              ["exam", "Assuntos da prova"],
              ["foundations", "Fundamentos"],
              ["review", `Revisão (${review.size})`],
              ["all", "Todas"],
            ] as const
          ).map(([id, title]) => (
            <button
              key={id}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {title}
            </button>
          ))}
        </div>
        <label>
          DIFICULDADE
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as Difficulty)}
          >
            {Object.entries(difficultyNames).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="study-map-note">
        {filter === "review"
          ? "Volte às últimas missões em que houve erros ou uso de dicas. Uma conclusão sem ajuda limpa a missão desta revisão."
          : "No treino livre, o tempo é seu. Abra a teoria, peça uma dica e teste uma nova estratégia. Cada nova tentativa recebe uma semente reproduzível."}
      </p>
      {!available.length && (
        <div className="study-empty">
          <Check size={28} />
          <h3>
            {records.length
              ? "Revisão em dia."
              : "Seu mapa de revisão começa jogando."}
          </h3>
          <p>As missões que precisarem de outra tentativa aparecem aqui.</p>
          <button className="study-primary" onClick={() => setFilter("exam")}>
            Escolher uma missão
          </button>
        </div>
      )}
      {(
        Object.entries(STUDY_GROUPS) as [
          StudyGroup,
          (typeof STUDY_GROUPS)[StudyGroup],
        ][]
      ).map(([group, meta]) => {
        const cards = available.filter((c) => c.group === group);
        if (!cards.length) return null;
        return (
          <section key={group} className="study-group">
            <div className="study-group-heading">
              <span>{meta.tag}</span>
              <div>
                <h3>{meta.title}</h3>
                <p>{meta.summary}</p>
              </div>
              <small>
                {
                  STUDY_CARDS.filter(
                    (c) => c.group === group && mastered.has(c.id),
                  ).length
                }
                /{STUDY_CARDS.filter((c) => c.group === group).length}{" "}
                CONCLUÍDAS
              </small>
            </div>
            <div className="study-cards">
              {cards.map((c) => {
                const record = latest.get(c.id);
                return (
                  <button
                    className={`study-card ${mastered.has(c.id) ? "completed" : ""}`}
                    key={c.id}
                    onClick={() =>
                      start(c.id, filter === "review" ? record : undefined)
                    }
                  >
                    <div className="study-card-top">
                      <span>
                        {perfect.has(c.id)
                          ? "DOMÍNIO SEM AJUDA"
                          : record
                            ? "MISSÃO CONCLUÍDA"
                            : "MISSÃO DISPONÍVEL"}
                      </span>
                      {record ? <Check size={17} /> : <Target size={17} />}
                    </div>
                    <h4>{c.title}</h4>
                    <p>{c.subtitle}</p>
                    <div className="study-card-footer">
                      <span>
                        {filter === "review"
                          ? "Repetir a última rede"
                          : record
                            ? `${record.score} pts · ${record.mistakes} erros`
                            : "Treino interativo"}
                      </span>
                      <ArrowRight size={18} />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <footer className="study-map-footer">
        <BookOpen size={21} />
        <div>
          <b>Baseado nas suas aulas, do conceito à execução.</b>
          <p>
            Cada missão indica a aula e as páginas de referência. Os slides
            ficam no seu computador; as atividades usam exemplos próprios.
          </p>
        </div>
        <button onClick={onManual}>
          Manual da arena
          <ArrowRight size={16} />
        </button>
      </footer>
    </section>
  );
}
