"use client";
import { useEffect, useRef, useState } from "react";
import { LESSONS, lesson } from "@/lib/education/content";
import type {
  SessionConfig,
  SessionView,
  PerformanceRow,
} from "@/lib/education/model";
import type { Question, Mark } from "@/lib/education/questions";
import SettingsForm from "./SettingsForm";
import GraphQuestion, { blankAnswer } from "./GraphQuestion";
import Simulator from "./Simulator";
import type { Algorithm } from "@/lib/education/trace";
export async function eduGet<T>(params: Record<string, string>) {
  const r = await fetch(`/api/education?${new URLSearchParams(params)}`, {
      cache: "no-store",
    }),
    data = (await r.json()) as T & { error?: string };
  if (!r.ok) throw new Error(data.error);
  return data;
}
export async function eduPost<T>(body: unknown) {
  const r = await fetch("/api/education", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    data = (await r.json()) as T & { error?: string };
  if (!r.ok) throw new Error(data.error);
  return data;
}
type Class = {
  id: string;
  name: string;
  code: string;
  monitor: number;
  participants: number;
};
type Activity = {
  id: string;
  title: string;
  status: string;
  due_at: number | null;
  respondents: number;
  config: SessionConfig;
};
type Stats = {
  limited: boolean;
  responses: {
    name: string;
    topic: string;
    questionIndex: number;
    answer: unknown;
    correct: boolean;
    hints: number;
    submittedAt: number;
  }[];
  participants: number;
  enrolled: number;
  attempts: number;
  correct: number;
  hints: number;
  topics: PerformanceRow[];
  questions: {
    key: string;
    topic: string;
    attempts: number;
    errors: number;
    participants: number;
  }[];
  evolution: {
    day: string;
    correct: number;
    attempts: number;
    participants: number;
  }[];
};
export default function Mentoring({
  account,
  onSession,
}: {
  account: boolean;
  onSession: (s: SessionView) => void;
}) {
  const [classes, setClasses] = useState<Class[]>([]),
    [current, setCurrent] = useState<Class | null>(null),
    [activities, setActivities] = useState<Activity[]>([]),
    [name, setName] = useState(""),
    [code, setCode] = useState(""),
    [title, setTitle] = useState(""),
    [due, setDue] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [stats, setStats] = useState<Stats | null>(null),
    [activityFilter, setActivityFilter] = useState(""),
    [topicFilter, setTopicFilter] = useState(""),
    [from, setFrom] = useState(""),
    [to, setTo] = useState(""),
    [threshold, setThreshold] = useState(0.6),
    [minSamples, setMinSamples] = useState(5),
    [presentation, setPresentation] = useState<{
      questions: Question[];
      resolutions: Mark[];
    } | null>(null);
  useEffect(() => {
    if (account) void refresh().catch((e) => setError(e.message));
    const params = new URLSearchParams(window.location.search);
    setCode(params.get("classCode") ?? "");
  }, [account]);
  async function refresh() {
    const list = (await eduGet<{ classes: Class[] }>({ action: "classes" }))
      .classes;
    setClasses(list);
    const invite = new URLSearchParams(window.location.search).get("classCode");
    const matching = list.find((c) => c.code === invite);
    if (matching && !current) await select(matching);
  }
  async function select(c: Class) {
    setCurrent(c);
    setStats(null);
    setActivityFilter("");
    const r = await eduGet<{ activities: Activity[] }>({
      action: "activities",
      classId: c.id,
    });
    setActivities(r.activities);
  }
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
  async function statistics() {
    if (!current) return;
    const params: Record<string, string> = {
      action: "stats",
      classId: current.id,
      threshold: String(threshold),
      minSamples: String(minSamples),
    };
    if (activityFilter) params.activityId = activityFilter;
    if (topicFilter) params.topic = topicFilter;
    if (from)
      params.from = String(new Date(`${from}T00:00:00-03:00`).getTime());
    if (to) params.to = String(new Date(`${to}T23:59:59.999-03:00`).getTime());
    setStats(await eduGet<Stats>(params));
  }
  if (!account)
    return (
      <section className="student-card">
        <h2>Monitoria com dados reais</h2>
        <p>
          Para criar ou entrar em turmas, entre na sua conta. O responsável vê
          somente suas turmas; cada estudante acessa suas próprias respostas.
          Aulas e simulados de prática podem ser experimentados como convidado.
        </p>
        <a
          className="study-primary"
          href="/login?callbackUrl=%2F%3Fview%3Dlearn%26tool%3Dmentor"
        >
          Entrar para usar turmas
        </a>
      </section>
    );
  if (presentation)
    return (
      <Presentation
        data={presentation}
        code={current?.code ?? ""}
        onExit={() => setPresentation(null)}
      />
    );
  return (
    <section>
      <div className="edu-section-heading">
        <h2>Monitoria</h2>
        <p>
          Crie uma turma para atuar como monitor responsável ou entre com o
          código para participar como aluno.
        </p>
      </div>
      <div className="edu-two-columns">
        <form
          className="student-card"
          onSubmit={(e) => {
            e.preventDefault();
            void work(async () => {
              await eduPost({ action: "createClass", name });
              setName("");
              await refresh();
            });
          }}
        >
          <h3>Minha nova turma</h3>
          <label className="student-field">
            Nome da turma
            <input
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <button disabled={busy} className="study-primary">
            Criar turma
          </button>
        </form>
        <form
          className="student-card"
          onSubmit={(e) => {
            e.preventDefault();
            void work(async () => {
              const r = await eduPost<{ classId: string }>({
                action: "join",
                code,
              });
              await refresh();
              setCode("");
              const c = (
                await eduGet<{ classes: Class[] }>({ action: "classes" })
              ).classes.find((c) => c.id === r.classId);
              if (c) await select(c);
            });
          }}
        >
          <h3>Participar de uma turma</h3>
          <label className="student-field">
            Código da turma
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              pattern="[A-Fa-f0-9]{10}"
              maxLength={10}
              required
            />
          </label>
          <button disabled={busy}>Entrar na turma</button>
        </form>
      </div>
      {error && (
        <p className="student-error" role="alert">
          {error}
        </p>
      )}
      <div className="edu-buttons">
        {classes.map((c) => (
          <button
            key={c.id}
            aria-pressed={current?.id === c.id}
            disabled={busy}
            onClick={() => void work(() => select(c))}
          >
            {c.name} · {c.monitor ? "Responsável" : "Aluno"} · {c.participants}{" "}
            alunos
          </button>
        ))}
      </div>
      {!classes.length && (
        <p>
          Nenhuma turma vinculada. Crie uma ou informe um código de convite.
        </p>
      )}
      {current && (
        <>
          <section className="student-card">
            <h3>{current.name}</h3>
            <p>
              Código: <strong>{current.code}</strong>
            </p>
            <label className="student-field">
              Link de convite
              <input
                readOnly
                value={
                  typeof window === "undefined"
                    ? ""
                    : `${window.location.origin}/?view=learn&tool=mentor&classCode=${current.code}`
                }
                onFocus={(e) => e.target.select()}
              />
            </label>
            {current.monitor > 0 && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void work(async () => {
                    await eduPost({
                      action: "renameClass",
                      classId: current.id,
                      name: current.name,
                    });
                    await refresh();
                  });
                }}
              >
                <label className="student-field">
                  Renomear turma
                  <input
                    value={current.name}
                    minLength={2}
                    maxLength={80}
                    onChange={(e) =>
                      setCurrent({ ...current, name: e.target.value })
                    }
                  />
                </label>
                <button disabled={busy}>Salvar nome da turma</button>
              </form>
            )}
          </section>
          {current.monitor > 0 && (
            <section className="student-card">
              <h3>Lista de exercícios</h3>
              <label className="student-field">
                Título da atividade
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                />
              </label>
              <label className="student-field">
                Prazo opcional
                <input
                  type="datetime-local"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                />
              </label>
              <SettingsForm
                activity
                busy={busy}
                onSubmit={(config) => {
                  if (title.trim().length < 2) {
                    setError("Informe um título para a atividade.");
                    return;
                  }
                  void work(async () => {
                    await eduPost({
                      action: "createActivity",
                      classId: current.id,
                      title,
                      config,
                      dueAt: due ? new Date(due).getTime() : null,
                    });
                    setTitle("");
                    await select(current);
                  });
                }}
              />
            </section>
          )}
          <section className="student-card">
            <h3>Atividades compartilhadas</h3>
            <button
              disabled={busy}
              onClick={() => void work(() => select(current))}
            >
              Atualizar atividades
            </button>
            {!activities.length && <p>Esta turma ainda não tem atividades.</p>}
            {activities.map((a) => (
              <article className="edu-activity" key={a.id}>
                <h4>{a.title}</h4>
                {typeof window !== "undefined" &&
                  new URLSearchParams(window.location.search).get(
                    "activity",
                  ) === a.id && (
                    <p className="edu-feedback">
                      Esta é a atividade indicada no seu convite.
                    </p>
                  )}
                <p>
                  {a.config.count} questões · {a.respondents} participante(s)
                  com tentativa iniciada ·{" "}
                  {a.status === "closed" ? "Encerrada" : "Aberta"}
                  {a.due_at
                    ? ` · prazo ${new Date(a.due_at).toLocaleString("pt-BR")}`
                    : ""}
                </p>
                <p>{a.config.topics.map((t) => lesson(t).title).join(", ")}</p>
                <div className="edu-buttons">
                  {current.monitor > 0 ? (
                    <>
                      <button
                        disabled={busy}
                        onClick={() =>
                          void work(async () =>
                            setPresentation(
                              await eduGet({
                                action: "presentation",
                                activityId: a.id,
                              }),
                            ),
                          )
                        }
                      >
                        Apresentar questões
                      </button>
                      <button
                        disabled={busy || a.status === "closed"}
                        onClick={() =>
                          void work(async () => {
                            await eduPost({
                              action: "closeActivity",
                              activityId: a.id,
                            });
                            await select(current);
                          })
                        }
                      >
                        Encerrar e liberar correção
                      </button>
                    </>
                  ) : (
                    <button
                      disabled={busy}
                      className="study-primary"
                      onClick={() =>
                        void work(async () => {
                          const r = await eduPost<{ session: SessionView }>({
                            action: "startActivity",
                            activityId: a.id,
                          });
                          onSession(r.session);
                        })
                      }
                    >
                      Abrir minha atividade / resultado
                    </button>
                  )}
                </div>
                <label className="student-field">
                  Link da atividade
                  <input
                    readOnly
                    value={
                      typeof window === "undefined"
                        ? ""
                        : `${window.location.origin}/?view=learn&tool=mentor&classCode=${current.code}&activity=${a.id}`
                    }
                    onFocus={(e) => e.target.select()}
                  />
                </label>
              </article>
            ))}
          </section>
          {current.monitor > 0 && (
            <section className="student-card">
              <h3>Diagnóstico da turma</h3>
              <p>
                Somente respostas efetivamente enviadas entram nos indicadores.
                Questões sem resposta não são confundidas com erro. Poucos
                participantes ou respostas exigem cautela.
              </p>
              <div className="edu-controls">
                <label>
                  Atividade
                  <select
                    value={activityFilter}
                    onChange={(e) => setActivityFilter(e.target.value)}
                  >
                    <option value="">Todas</option>
                    {activities.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Assunto
                  <select
                    value={topicFilter}
                    onChange={(e) => setTopicFilter(e.target.value)}
                  >
                    <option value="">Todos</option>
                    {LESSONS.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  De
                  <input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                  />
                </label>
                <label>
                  Até
                  <input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                  />
                </label>
                <label>
                  Limite para sugerir revisão
                  <input
                    type="number"
                    min={0}
                    max={1}
                    step={0.05}
                    value={threshold}
                    onChange={(e) => setThreshold(Number(e.target.value))}
                  />
                </label>
                <label>
                  Amostra mínima de respostas
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={minSamples}
                    onChange={(e) => setMinSamples(Number(e.target.value))}
                  />
                </label>
              </div>
              <button
                className="study-primary"
                disabled={busy}
                onClick={() => void work(statistics)}
              >
                Calcular indicadores
              </button>
              {stats && (
                <>
                  {stats.limited && (
                    <p role="status">
                      Recorte limitado às 10.000 respostas mais recentes. Reduza
                      o período para analisar o conjunto completo.
                    </p>
                  )}
                  <p>
                    <b>
                      {stats.participants}/{stats.enrolled}
                    </b>{" "}
                    alunos responderam nos filtros ·{" "}
                    <b>
                      {stats.correct}/{stats.attempts}
                    </b>{" "}
                    respostas corretas · {stats.hints} respostas com ajuda.
                  </p>
                  {!stats.attempts ? (
                    <p>
                      Nenhuma resposta neste recorte. Ainda não há evidência de
                      dificuldade ou domínio.
                    </p>
                  ) : (
                    <>
                      <div className="edu-scroll">
                        <table>
                          <caption>Desempenho por assunto</caption>
                          <thead>
                            <tr>
                              <th>Assunto</th>
                              <th>Acertos / tentativas</th>
                              <th>Participantes</th>
                              <th>Leitura pedagógica</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.topics.map((t) => (
                              <tr key={t.topic}>
                                <th>{lesson(t.topic).title}</th>
                                <td>
                                  {t.correct}/{t.attempts} ·{" "}
                                  {Math.round((t.accuracy ?? 0) * 100)}%
                                </td>
                                <td>{t.participants}</td>
                                <td>
                                  {t.tentative ? "Amostra pequena. " : ""}
                                  {t.recommendation}{" "}
                                  {t.accuracy !== null && t.accuracy < threshold
                                    ? lesson(t.topic).hints[0]
                                    : ""}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <h4>Evolução por dia de resposta</h4>
                      {stats.evolution.map((d) => (
                        <p key={d.day}>
                          {d.day}: {d.correct}/{d.attempts} acertos ·{" "}
                          {d.participants} participantes
                        </p>
                      ))}
                      <h4>Questões por proporção de erros</h4>
                      {stats.questions.slice(0, 10).map((q) => (
                        <p key={q.key}>
                          {lesson(q.topic).title} · questão{" "}
                          {Number(q.key.split(":").at(-1)) + 1}: {q.errors}/
                          {q.attempts} erros · {q.participants} participantes
                        </p>
                      ))}
                      <div className="edu-scroll">
                        <table>
                          <caption>
                            Respostas individuais · até 200 mais recentes nos
                            filtros
                          </caption>
                          <thead>
                            <tr>
                              <th>Aluno</th>
                              <th>Questão / assunto</th>
                              <th>Resposta enviada</th>
                              <th>Correção / ajuda</th>
                              <th>Data</th>
                            </tr>
                          </thead>
                          <tbody>
                            {stats.responses.map((r, i) => (
                              <tr key={i}>
                                <td>{r.name}</td>
                                <td>
                                  {r.questionIndex + 1} ·{" "}
                                  {lesson(r.topic).title}
                                </td>
                                <td>
                                  <code>{JSON.stringify(r.answer)}</code>
                                </td>
                                <td>
                                  {r.correct ? "Correta" : "Revisar"} ·{" "}
                                  {r.hints} dicas
                                </td>
                                <td>
                                  {new Date(r.submittedAt).toLocaleString(
                                    "pt-BR",
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </>
      )}
    </section>
  );
}
function Presentation({
  data,
  code,
  onExit,
}: {
  data: { questions: Question[]; resolutions: Mark[] };
  code: string;
  onExit: () => void;
}) {
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    return () => previous?.focus();
  }, []);
  const [index, setIndex] = useState(0),
    [show, setShow] = useState(false),
    [simulate, setSimulate] = useState(false),
    [values, setValues] = useState<
      Record<string, ReturnType<typeof blankAnswer>>
    >({}),
    [notice, setNotice] = useState("");
  const q = data.questions[index];
  return (
    <section
      className="edu-presentation"
      id="edu-presentation"
      ref={panel}
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Apresentação da monitoria"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (document.fullscreenElement) void document.exitFullscreen();
          onExit();
        }
        if (e.key !== "Tab") return;
        const controls = [
          ...(panel.current?.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), summary, [tabindex="0"]',
          ) ?? []),
        ].filter((el) => el.getClientRects().length > 0);
        const first = controls[0],
          last = controls.at(-1);
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === panel.current)
        ) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="edu-session-bar">
        <h2>
          Monitoria · {index + 1}/{data.questions.length}
        </h2>
        <span>Turma {code}</span>
        <button
          onClick={async () => {
            try {
              if (document.fullscreenElement) await document.exitFullscreen();
              else
                await document
                  .getElementById("edu-presentation")
                  ?.requestFullscreen();
            } catch {
              setNotice(
                "Seu navegador não permitiu tela cheia. Use a ampliação da página.",
              );
            }
          }}
        >
          Alternar tela cheia
        </button>
        <button
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen();
            onExit();
          }}
        >
          Sair da apresentação
        </button>
      </div>
      <div className="edu-buttons">
        <button
          disabled={index === 0}
          onClick={() => {
            setIndex((i) => i - 1);
            setShow(false);
            setSimulate(false);
          }}
        >
          Anterior
        </button>
        <button
          disabled={index === data.questions.length - 1}
          onClick={() => {
            setIndex((i) => i + 1);
            setShow(false);
            setSimulate(false);
          }}
        >
          Próxima
        </button>
        <button onClick={() => setShow(!show)}>
          {show ? "Ocultar resolução" : "Revelar resolução"}
        </button>
        {["bfs", "dfs", "dijkstra", "prim", "kruskal", "mst"].includes(
          q.topic,
        ) && (
          <button onClick={() => setSimulate(!simulate)}>
            Alternar algoritmo passo a passo
          </button>
        )}
      </div>
      {notice && <p>{notice}</p>}
      {simulate ? (
        <Simulator
          key={q.id}
          initialGraph={q.graph}
          initialAlgorithm={
            (q.topic === "mst" ? "kruskal" : q.topic) as Algorithm
          }
        />
      ) : (
        <GraphQuestion
          q={q}
          value={values[index] ?? blankAnswer(q)}
          onChange={(v) => setValues({ ...values, [index]: v })}
        />
      )}
      <p>
        Convite aos alunos: código {code}. As respostas reais são enviadas em
        seus próprios dispositivos; a demonstração não entra nas estatísticas.
      </p>
      {show && (
        <div className="edu-feedback">
          <h3>Resolução comentada</h3>
          <p>{data.resolutions[index].explanation}</p>
          <p>Referência: {JSON.stringify(data.resolutions[index].expected)}</p>
        </div>
      )}
    </section>
  );
}
