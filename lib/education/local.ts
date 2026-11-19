import { lesson, type Topic } from "./content";
import { question, grade, type Answer, type Mark } from "./questions";
import {
  diagnose,
  resultsFor,
  scoreResults,
  type SessionConfig,
  type SessionView,
} from "./model";
export type History = {
  sessionId: string;
  topic: Topic;
  correct: boolean;
  hints: number;
  submittedAt: number;
};
export type ProgressView = {
  account: boolean;
  completed: string[];
  history: History[];
  sessions: {
    id: string;
    mode: string;
    status: string;
    lessonId?: string;
    createdAt: number;
  }[];
  recommendations: ReturnType<typeof diagnose>;
};
type Store = {
  sessions: SessionView[];
  completed: string[];
  history: History[];
};
function read(key: string): Store {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? "null");
    if (
      data &&
      Array.isArray(data.sessions) &&
      Array.isArray(data.completed) &&
      Array.isArray(data.history)
    )
      return data;
  } catch {}
  return { sessions: [], completed: [], history: [] };
}
function save(key: string, store: Store) {
  localStorage.setItem(
    key,
    JSON.stringify({
      ...store,
      sessions: store.sessions.slice(0, 100),
      history: store.history.slice(0, 500),
    }),
  );
}
export function localProgress(key: string): ProgressView {
  const s = read(key);
  return {
    ...s,
    account: false,
    sessions: s.sessions.map((s) => ({
      id: s.id,
      mode: s.mode,
      status: s.status,
      lessonId: s.lessonId,
      createdAt: s.createdAt,
    })),
    recommendations: diagnose(
      s.history.map((h) => ({ ...h, student: "guest" })),
    ),
  };
}
export function localSession(key: string, id: string) {
  const store = read(key),
    s = store.sessions.find((s) => s.id === id);
  if (!s) throw new Error("Prática local não encontrada.");
  if (
    s.status === "active" &&
    s.deadline !== null &&
    s.deadline <= Date.now()
  ) {
    s.status = "finished";
    s.finishedAt = s.deadline;
    finish(s);
    save(key, store);
  }
  return structuredClone(s);
}
function finish(s: SessionView) {
  s.status = "finished";
  s.finishedAt ??= Date.now();
  s.released = true;
  s.results = resultsFor(s, grade, true);
  s.score = scoreResults(s.results);
  s.elapsedSeconds = Math.max(
    0,
    Math.round((s.finishedAt - s.createdAt) / 1000),
  );
}
export function localStart(
  key: string,
  config: SessionConfig,
  lessonId?: Topic,
) {
  const store = read(key),
    now = Date.now(),
    seed = crypto.randomUUID(),
    s: SessionView = {
      id: crypto.randomUUID(),
      mode: lessonId ? "learn" : "exam",
      lessonId,
      config,
      questions: Array.from({ length: config.count }, (_, i) =>
        question(
          config.topics[i % config.topics.length],
          `${seed}:${i}`,
          config.difficulty,
        ),
      ),
      createdAt: now,
      deadline: config.seconds ? now + config.seconds * 1000 : null,
      status: "active",
      finishedAt: null,
      hints: {},
      answers: [],
      released: config.correction === "immediate",
    };
  store.sessions.unshift(s);
  save(key, store);
  return s;
}
export function localAction(
  key: string,
  id: string,
  action: "hint" | "answer" | "finish",
  index = 0,
  answer?: Answer,
): { session: SessionView; hint?: string; level?: number; feedback?: Mark } {
  const store = read(key),
    s = store.sessions.find((s) => s.id === id);
  if (!s) throw new Error("Prática não encontrada.");
  if (s.status === "finished") return { session: structuredClone(s) };
  if (
    (s.deadline !== null && s.deadline <= Date.now()) ||
    action === "finish"
  ) {
    if (s.deadline !== null && s.deadline <= Date.now())
      s.finishedAt = s.deadline;
    finish(s);
    save(key, store);
    return { session: structuredClone(s) };
  }
  const q = s.questions[index];
  if (!q) throw new Error("Questão inválida.");
  let extra: { hint?: string; level?: number; feedback?: Mark } = {};
  if (action === "hint") {
    const level = Math.min(3, (s.hints[index] ?? 0) + 1);
    s.hints[index] = level;
    extra = { hint: lesson(q.topic).hints[level - 1], level };
  }
  if (action === "answer") {
    const previous = s.answers.filter((a) => a.index === index);
    if (s.mode !== "learn" && previous.length)
      throw new Error("Questão já enviada.");
    const mark = grade(q, answer),
      at = Date.now();
    s.answers.push({
      index,
      attempt: previous.length + 1,
      answer: answer ?? "",
      correct: mark.correct,
      hints: s.hints[index] ?? 0,
      submittedAt: at,
    });
    store.history.unshift({
      sessionId: id,
      topic: q.topic,
      correct: mark.correct,
      hints: s.hints[index] ?? 0,
      submittedAt: at,
    });
    if (s.config.correction === "immediate") extra.feedback = mark;
    if (s.mode === "learn" && mark.correct) {
      if (s.lessonId && !store.completed.includes(s.lessonId))
        store.completed.push(s.lessonId);
      finish(s);
    } else if (
      s.mode !== "learn" &&
      new Set(s.answers.map((a) => a.index)).size === s.questions.length
    )
      finish(s);
  }
  save(key, store);
  return { session: structuredClone(s), ...extra };
}
