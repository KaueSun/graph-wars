import type { Difficulty } from "../graph";
import type { Topic } from "./content";
import type { Answer, Question, Mark } from "./questions";
export type SessionConfig = {
  topics: Topic[];
  difficulty: Difficulty;
  count: number;
  seconds: number;
  correction: "immediate" | "end";
  reveal: "finish" | "close";
};
export type Attempt = {
  index: number;
  attempt: number;
  correct: boolean | null;
  hints: number;
  submittedAt: number;
  answer: Answer;
};
export type Result = {
  index: number;
  question: Question;
  answer?: Answer;
  unanswered: boolean;
  mark?: Mark;
  correct: boolean | null;
};
export type SessionView = {
  id: string;
  mode: "learn" | "exam" | "activity";
  lessonId?: Topic;
  config: SessionConfig;
  questions: Question[];
  createdAt: number;
  deadline: number | null;
  finishedAt: number | null;
  status: "active" | "finished";
  hints: Record<string, number>;
  answers: Attempt[];
  results?: Result[];
  released: boolean;
  score?: number;
  elapsedSeconds?: number;
};
export type PerformanceRow = {
  topic: string;
  correct: number;
  attempts: number;
  participants: number;
  accuracy: number | null;
  recommendation: string;
  tentative: boolean;
};
export function diagnose(
  rows: {
    topic: string;
    correct: boolean;
    student: string;
    submittedAt: number;
    activity?: string;
  }[],
  threshold = 0.6,
  minSamples = 5,
): PerformanceRow[] {
  const groups = new Map<string, typeof rows>();
  for (const row of rows)
    groups.set(row.topic, [...(groups.get(row.topic) ?? []), row]);
  return [...groups]
    .map(([topic, group]) => {
      const correct = group.filter((r) => r.correct).length,
        attempts = group.length,
        participants = new Set(group.map((r) => r.student)).size,
        accuracy = attempts ? correct / attempts : null,
        tentative = attempts < minSamples || participants < 3;
      return {
        topic,
        correct,
        attempts,
        participants,
        accuracy,
        tentative,
        recommendation: tentative
          ? "Amostra pequena: recolha mais respostas e converse com os alunos antes de concluir."
          : accuracy! < threshold
            ? "Priorize uma revisão do conceito e um exemplo guiado antes de novas questões."
            : "Mantenha a prática e verifique se a turma transfere o conceito para novas situações.",
      };
    })
    .sort((a, b) => (a.accuracy ?? 1) - (b.accuracy ?? 1));
}
export function resultsFor(
  session: SessionView,
  marks: (q: Question, a: unknown) => Mark,
  released: boolean,
): Result[] {
  return session.questions.map((question, index) => {
    const last = session.answers.filter((a) => a.index === index).at(-1);
    return {
      index,
      question,
      answer: last?.answer,
      unanswered: !last,
      correct: last?.correct ?? false,
      ...(released ? { mark: marks(question, last?.answer) } : {}),
    };
  });
}
export function scoreResults(results: Result[]) {
  return results.length
    ? Math.round(
        (results.filter((r) => r.correct).length / results.length) * 100,
      )
    : 0;
}
