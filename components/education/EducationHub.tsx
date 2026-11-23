"use client";
import { useEffect, useRef, useState } from "react";
import {
  LESSONS,
  MODULES,
  lesson,
  type Lesson,
  type Topic,
} from "@/lib/education/content";
import type { SessionConfig, SessionView } from "@/lib/education/model";
import {
  question,
  QUESTION_TYPE_LABELS,
  type QuestionType,
  type Answer,
  type Mark,
} from "@/lib/education/questions";
import {
  localAction,
  localProgress,
  localSession,
  localStart,
  type ProgressView,
} from "@/lib/education/local";
import GraphLab from "./GraphLab";
import Simulator from "./Simulator";
import SettingsForm from "./SettingsForm";
import SessionPlayer from "./SessionPlayer";
import Mentoring, { eduGet, eduPost } from "./Mentoring";
type View = "learn" | "exams" | "simulator" | "mentor" | "progress";
const tabs: { id: View; title: string }[] = [
  { id: "learn", title: "Aprender" },
  { id: "exams", title: "Resolver Provas" },
  { id: "simulator", title: "Simular Algoritmos" },
  { id: "mentor", title: "Modo Monitoria" },
  { id: "progress", title: "Meu Progresso" },
];
export default function EducationHub({ storageKey }: { storageKey: string }) {
  const [view, setView] = useState<View>("learn"),
    [progress, setProgress] = useState<ProgressView | null>(null),
    [currentLesson, setCurrentLesson] = useState<Lesson | null>(null),
    [session, setSession] = useState<SessionView | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [difficulty, setDifficulty] =
      useState<SessionConfig["difficulty"]>("beginner"),
    [bankTopic, setBankTopic] = useState(""),
    [bankType, setBankType] = useState("");
  const key = `${storageKey}:education-v1`;
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navigation.current;
    if (!nav) return;
    function reveal() {
      const selected = nav!.querySelector<HTMLElement>('[aria-current="page"]');
      if (!selected || nav!.scrollWidth <= nav!.clientWidth) return;
      // Scroll only the menu; resizing must never reset or move the activity.
      const offset =
        selected.getBoundingClientRect().left -
        nav!.getBoundingClientRect().left;
      nav!.scrollTo({
        left:
          nav!.scrollLeft +
          offset -
          (nav!.clientWidth - selected.offsetWidth) / 2,
      });
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [view, session?.id]);
  async function load() {
    setError("");
    try {
      const r = await eduGet<ProgressView>({ action: "progress" });
      setProgress(r.account ? r : localProgress(key));
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    void load();
    const tool = new URLSearchParams(window.location.search).get("tool");
    if (tabs.some((t) => t.id === tool)) setView(tool as View);
  }, [key]);
  async function work(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function start(config: SessionConfig, lessonId?: Topic) {
    if (!progress) return;
    await work(async () => {
      const s = progress.account
        ? (
            await eduPost<{ session: SessionView }>({
              action: "start",
              config,
              lessonId,
              difficulty: config.difficulty,
            })
          ).session
        : localStart(key, config, lessonId);
      setSession(s);
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  async function resume(id: string) {
    if (!progress) return;
    await work(async () => {
      const s = progress.account
        ? (await eduGet<{ session: SessionView }>({ action: "session", id }))
            .session
        : localSession(key, id);
      setSession(s);
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  }
  if (session && progress)
    return (
      <>
        <SessionPlayer
          key={session.id}
          initial={session}
          onAction={async (action, index = 0, answer?: Answer) =>
            progress.account
              ? eduPost<{
                  session: SessionView;
                  feedback?: Mark;
                  hint?: string;
                  level?: number;
                }>({ action, sessionId: session.id, index, answer })
              : localAction(key, session.id, action, index, answer)
          }
          onReload={async () =>
            progress.account
              ? (
                  await eduGet<{ session: SessionView }>({
                    action: "session",
                    id: session.id,
                  })
                ).session
              : localSession(key, session.id)
          }
          onExit={() => {
            setSession(null);
            void load();
          }}
        />
        {error && (
          <p className="student-error" role="alert">
            {error}
          </p>
        )}
      </>
    );
  return (
    <section className="education-hub">
      <nav ref={navigation} className="edu-nav" aria-label="Modos educacionais">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            aria-current={view === tab.id ? "page" : undefined}
            onClick={() => {
              setView(tab.id);
              setCurrentLesson(null);
              const url = new URL(window.location.href);
              url.searchParams.set("tool", tab.id);
              window.history.replaceState(null, "", url);
            }}
          >
            {tab.title}
          </button>
        ))}
      </nav>
      {error && (
        <div className="student-error" role="alert">
          {error}
          <button onClick={() => void load()}>Tentar novamente</button>
        </div>
      )}
      {!progress ? (
        <p>Carregando seu ambiente de estudos…</p>
      ) : (
        <>
          {!progress.account && (
            <p className="student-notice">
              Seu progresso fica neste navegador. Entre para sincronizar seus
              estudos e participar de turmas.{" "}
              <a href="/login?callbackUrl=%2F%3Fview%3Dlearn">Entrar</a>
            </p>
          )}
          {view === "learn" && !currentLesson && (
            <>
              <div className="edu-section-heading">
                <span className="study-eyebrow">DO CONCEITO À CONSTRUÇÃO</span>
                <h2>Entenda. Experimente. Resolva.</h2>
                <p>
                  Comece nos fundamentos e avance até os algoritmos. Você pode
                  revisar qualquer aula sem perder progresso.
                </p>
              </div>
              {progress.sessions.find((s) => s.status === "active") && (
                <button
                  className="study-primary"
                  disabled={busy}
                  onClick={() =>
                    void resume(
                      progress.sessions.find((s) => s.status === "active")!.id,
                    )
                  }
                >
                  Retomar última atividade em andamento
                </button>
              )}
              <div className="edu-modules">
                {MODULES.map((m) => {
                  const lessons = LESSONS.filter((l) => l.module === m.id),
                    done = lessons.filter((l) =>
                      progress.completed.includes(l.id),
                    ).length;
                  return (
                    <section className="student-card" key={m.id}>
                      <h3>{m.title}</h3>
                      <p>{m.summary}</p>
                      <p>
                        {done}/{lessons.length} aulas concluídas ·{" "}
                        {Math.round((done / lessons.length) * 100)}%
                      </p>
                      <progress
                        value={done}
                        max={lessons.length}
                        aria-label={`Conclusão de ${m.title}`}
                      />
                      {lessons.map((l) => (
                        <button
                          className="edu-lesson-link"
                          key={l.id}
                          onClick={() => setCurrentLesson(l)}
                        >
                          {l.title}
                          <span>
                            {progress.completed.includes(l.id)
                              ? "Concluída · revisar"
                              : "Estudar"}
                          </span>
                        </button>
                      ))}
                    </section>
                  );
                })}
              </div>
            </>
          )}
          {view === "learn" && currentLesson && (
            <section className="student-card edu-lesson">
              <button onClick={() => setCurrentLesson(null)}>
                Voltar à trilha
              </button>
              <span className="study-eyebrow">
                {MODULES.find((m) => m.id === currentLesson.module)?.title}
              </span>
              <h2>{currentLesson.title}</h2>
              <p>{currentLesson.intro}</p>
              <details open>
                <summary>Definição matemática · por que isso acontece?</summary>
                <p>{currentLesson.definition}</p>
              </details>
              <h3>Exemplo visual</h3>
              <p>{currentLesson.example}</p>
              {["bfs", "dfs", "dijkstra", "prim", "kruskal"].includes(
                currentLesson.id,
              ) ? (
                <Simulator
                  key={currentLesson.id}
                  initialAlgorithm={currentLesson.id as "bfs"}
                />
              ) : (
                <GraphLab key={currentLesson.id} topic={currentLesson.id} />
              )}
              <h3>Onde isso aparece?</h3>
              <p>{currentLesson.application}</p>
              <h3>Agora é a sua vez</h3>
              <p>
                Uma nova rede será gerada para a atividade. Você pode pedir até
                três dicas sem desconto automático da nota.
              </p>
              <label className="student-field">
                Dificuldade
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as SessionConfig["difficulty"])
                  }
                >
                  <option value="beginner">Fácil</option>
                  <option value="intermediate">Média</option>
                  <option value="advanced">Difícil</option>
                </select>
              </label>
              <button
                className="study-primary"
                disabled={busy}
                onClick={() =>
                  void start(
                    {
                      topics: [currentLesson.id],
                      difficulty,
                      count: 1,
                      seconds: 0,
                      correction: "immediate",
                      reveal: "finish",
                    },
                    currentLesson.id,
                  )
                }
              >
                Praticar esta aula
              </button>
              <h3>Leve esta ideia</h3>
              <p>{currentLesson.summary}</p>
            </section>
          )}
          {view === "exams" && (
            <>
              <section className="student-card">
                <h2>Resolver Provas</h2>
                <p>
                  Monte um simulado com grafos parametrizados. Correção ao final
                  preserva as resoluções até o encerramento; correção imediata
                  ajuda durante a prática.
                </p>
                <SettingsForm
                  busy={busy}
                  onSubmit={(config) => void start(config)}
                />
              </section>
              <section className="student-card">
                <h3>Banco de questões por assunto</h3>
                <div className="edu-controls">
                  <label>
                    Dificuldade da prática
                    <select
                      value={difficulty}
                      onChange={(e) =>
                        setDifficulty(
                          e.target.value as SessionConfig["difficulty"],
                        )
                      }
                    >
                      <option value="beginner">Fácil</option>
                      <option value="intermediate">Média</option>
                      <option value="advanced">Difícil</option>
                    </select>
                  </label>
                  <label>
                    Assunto
                    <select
                      value={bankTopic}
                      onChange={(e) => setBankTopic(e.target.value)}
                    >
                      <option value="">Todos</option>
                      {LESSONS.map((l) => (
                        <option value={l.id} key={l.id}>
                          {l.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Tipo
                    <select
                      value={bankType}
                      onChange={(e) => setBankType(e.target.value)}
                    >
                      <option value="">Todos</option>
                      {[
                        "choice",
                        "boolean",
                        "number",
                        "vertices",
                        "edges",
                        "matrix",
                        "list",
                        "path",
                        "partition",
                      ].map((t) => (
                        <option key={t} value={t}>
                          {QUESTION_TYPE_LABELS[t as QuestionType]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="edu-scroll">
                  <table>
                    <caption>
                      Modelos disponíveis · o grafo varia em cada tentativa
                    </caption>
                    <thead>
                      <tr>
                        <th>Assunto</th>
                        <th>Tipo</th>
                        <th>Tempo estimado</th>
                        <th>Histórico neste ambiente</th>
                        <th>Prática</th>
                      </tr>
                    </thead>
                    <tbody>
                      {LESSONS.filter((l) => !bankTopic || l.id === bankTopic)
                        .map((l) => ({
                          l,
                          q: question(l.id, "catalog", difficulty),
                        }))
                        .filter(({ q }) => !bankType || q.type === bankType)
                        .map(({ l, q }) => {
                          const rows = progress.history.filter(
                            (h) => h.topic === l.id,
                          );
                          return (
                            <tr key={l.id}>
                              <th>{l.title}</th>
                              <td>{QUESTION_TYPE_LABELS[q.type]}</td>
                              <td>{q.estimatedSeconds}s</td>
                              <td>
                                {rows.filter((r) => r.correct).length}/
                                {rows.length} acertos
                              </td>
                              <td>
                                <button
                                  disabled={busy}
                                  onClick={() =>
                                    void start({
                                      topics: [l.id],
                                      difficulty,
                                      count: 1,
                                      seconds: 0,
                                      correction: "immediate",
                                      reveal: "finish",
                                    })
                                  }
                                >
                                  Praticar
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
          {view === "simulator" && (
            <section className="student-card">
              <h2>Simular Algoritmos</h2>
              <p>
                Cada etapa guarda o estado completo da execução. Voltar restaura
                fila, pilha, distâncias e arestas. A animação é opcional: todos
                os controles funcionam manualmente.
              </p>
              <Simulator />
            </section>
          )}
          {view === "mentor" && (
            <Mentoring account={progress.account} onSession={setSession} />
          )}
          {view === "progress" && (
            <section className="student-card">
              <h2>Meu Progresso</h2>
              <p>
                {progress.account
                  ? "Sincronizado na conta."
                  : "Salvo neste navegador."}{" "}
                Aulas concluídas: {progress.completed.length}/{LESSONS.length}.
                Histórico exibido: até 500 respostas recentes, com ajuda
                registrada separadamente da nota.
              </p>
              <h3>Retomar ou consultar resultado</h3>
              {progress.sessions.slice(0, 20).map((s) => (
                <button
                  className="edu-lesson-link"
                  key={s.id}
                  disabled={busy}
                  onClick={() => void resume(s.id)}
                >
                  {s.lessonId
                    ? lesson(s.lessonId).title
                    : s.mode === "exam"
                      ? "Simulado"
                      : "Atividade"}{" "}
                  · {new Date(s.createdAt).toLocaleString("pt-BR")}
                  <span>
                    {s.status === "active" ? "Retomar" : "Ver resultado"}
                  </span>
                </button>
              ))}
              {!progress.sessions.length && (
                <p>
                  Você ainda não iniciou uma atividade. Escolha uma aula para
                  começar.
                </p>
              )}
              <h3>Conteúdos consolidados e revisão</h3>
              {LESSONS.filter((l) =>
                progress.history.some((h) => h.topic === l.id),
              ).map((l) => {
                const last = progress.history
                    .filter((h) => h.topic === l.id)
                    .slice(0, 3),
                  mastered = last.length === 3 && last.every((h) => h.correct);
                return (
                  <article key={l.id}>
                    <b>{l.title}</b>
                    <p>
                      {mastered
                        ? "Prática consolidada: as últimas três respostas estão corretas. Isso não substitui uma avaliação docente."
                        : `Revisar: ${last.filter((h) => h.correct).length}/${last.length} acertos nas últimas respostas. ${l.summary}`}
                    </p>
                    <button
                      onClick={() => {
                        setCurrentLesson(l);
                        setView("learn");
                      }}
                    >
                      Revisar aula
                    </button>
                  </article>
                );
              })}
              <h3>Histórico de tentativas</h3>
              <div className="edu-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Assunto</th>
                      <th>Data</th>
                      <th>Resultado</th>
                      <th>Dicas utilizadas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progress.history.slice(0, 50).map((h, i) => (
                      <tr key={`${h.sessionId}:${i}`}>
                        <th>{lesson(h.topic).title}</th>
                        <td>
                          {new Date(h.submittedAt).toLocaleString("pt-BR")}
                        </td>
                        <td>{h.correct ? "Correta" : "Revisar"}</td>
                        <td>{h.hints}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </section>
  );
}
