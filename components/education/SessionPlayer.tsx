"use client";
import { useEffect, useRef, useState } from "react";
import type { SessionView } from "@/lib/education/model";
import type { Answer, Mark } from "@/lib/education/questions";
import { lesson } from "@/lib/education/content";
import GraphQuestion, { blankAnswer } from "./GraphQuestion";
type Action = (
  action: "answer" | "hint" | "finish",
  index?: number,
  answer?: Answer,
) => Promise<{
  session: SessionView;
  feedback?: Mark;
  hint?: string;
  level?: number;
}>;
export default function SessionPlayer({
  initial,
  onAction,
  onReload,
  onExit,
}: {
  initial: SessionView;
  onAction: Action;
  onReload: () => Promise<SessionView>;
  onExit: () => void;
}) {
  const [s, setS] = useState(initial),
    [index, setIndex] = useState(() =>
      initial.questions.findIndex(
        (_, i) => !initial.answers.some((a) => a.index === i),
      ) < 0
        ? 0
        : initial.questions.findIndex(
            (_, i) => !initial.answers.some((a) => a.index === i),
          ),
    ),
    [answers, setAnswers] = useState<Record<string, Answer>>({}),
    [feedback, setFeedback] = useState<Mark | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [now, setNow] = useState(Date.now());
  const finishing = useRef(false);
  const q = s.questions[index],
    remaining =
      s.deadline === null
        ? null
        : Math.max(0, Math.ceil((s.deadline - now) / 1000)),
    submitted = s.mode !== "learn" && s.answers.some((a) => a.index === index);
  useEffect(() => {
    setS(initial);
  }, [initial.id]);
  useEffect(() => {
    if (s.status === "finished") return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [s.status]);
  useEffect(() => {
    if (remaining !== 0 || s.status === "finished" || busy) return;
    if (finishing.current) return;
    finishing.current = true;
    setBusy(true);
    onAction("finish")
      .then((r) => {
        setS(r.session);
      })
      .catch((e) => {
        setError(e.message);
      })
      .finally(() => {
        setBusy(false);
      });
  }, [remaining, s.status, busy]);
  useEffect(() => {
    setFeedback(null);
  }, [index]);
  async function act(action: "answer" | "hint" | "finish") {
    setBusy(true);
    setError("");
    try {
      const result = await onAction(
        action,
        index,
        answers[index] ?? blankAnswer(q),
      );
      setS(result.session);
      if (result.feedback) setFeedback(result.feedback);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (s.status === "finished")
    return (
      <section className="student-card edu-results">
        <h2>
          {s.mode === "learn"
            ? "Prática encerrada"
            : "Resultado do simulado / atividade"}
        </h2>
        <p>
          {s.score !== undefined
            ? `Nota ${(s.score / 10).toFixed(1)}/10 · ${s.score}% de acertos`
            : "A resolução será liberada pelo monitor ao encerrar a atividade."}{" "}
          · Tempo: {s.elapsedSeconds ?? 0}s
        </p>
        <p>
          {s.answers.length} tentativa(s) registrada(s). Dicas apoiam a
          aprendizagem e não reduzem automaticamente a nota.
        </p>
        {s.results && (
          <>
            <div className="edu-topic-results">
              {[...new Set(s.questions.map((q) => q.topic))].map((topic) => {
                const items = s.results!.filter(
                  (r) => r.question.topic === topic,
                );
                return (
                  <p key={topic}>
                    <b>{lesson(topic).title}</b>:{" "}
                    {s.released
                      ? `${items.filter((r) => r.correct).length}/${items.length} corretas`
                      : "correção aguardando liberação"}
                  </p>
                );
              })}
            </div>
            {s.results.map((r, i) => (
              <details key={i}>
                <summary>
                  Questão {i + 1} · {lesson(r.question.topic).title} ·{" "}
                  {r.unanswered
                    ? "não respondida"
                    : r.correct === null
                      ? "aguardando correção"
                      : r.correct
                        ? "correta"
                        : "revisar"}
                </summary>
                <p>{r.question.prompt}</p>
                <p>
                  Sua resposta:{" "}
                  {r.answer === undefined
                    ? "Sem resposta"
                    : JSON.stringify(r.answer)}
                </p>
                {r.mark && (
                  <>
                    <p>{r.mark.message}</p>
                    <p>{r.mark.explanation}</p>
                    <p>
                      Uma referência válida:{" "}
                      <code>{JSON.stringify(r.mark.expected)}</code>
                    </p>
                    <p>
                      Revisão recomendada: {lesson(r.question.topic).summary}
                    </p>
                  </>
                )}
              </details>
            ))}
          </>
        )}
        <div className="edu-buttons">
          <button onClick={onExit}>Voltar aos estudos</button>
          {!s.released && (
            <button
              onClick={async () => {
                try {
                  setS(await onReload());
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Consultar liberação da correção
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
      </section>
    );
  return (
    <section className="edu-session">
      <div className="edu-session-bar">
        <b>
          Questão {index + 1}/{s.questions.length}
        </b>
        <span>
          {s.mode === "learn"
            ? "Treino com novas tentativas"
            : s.config.correction === "immediate"
              ? "Correção após cada envio"
              : "Correção ao finalizar"}{" "}
          ·{" "}
          {s.deadline === null
            ? "Sem limite"
            : `${Math.floor((remaining ?? 0) / 60)}:${String((remaining ?? 0) % 60).padStart(2, "0")}`}
        </span>
        <button disabled={busy} onClick={onExit}>
          Continuar depois
        </button>
      </div>
      <GraphQuestion
        key={q.id}
        q={q}
        value={
          answers[index] ??
          s.answers.filter((a) => a.index === index).at(-1)?.answer ??
          blankAnswer(q)
        }
        onChange={(v) => setAnswers((old) => ({ ...old, [index]: v }))}
        disabled={busy || submitted}
      />
      <div className="edu-buttons">
        <button
          className="study-primary"
          disabled={busy || submitted}
          onClick={() => void act("answer")}
        >
          {busy ? "Registrando…" : "Enviar resposta"}
        </button>
        <button
          disabled={busy || submitted || (s.hints[index] ?? 0) >= 3}
          onClick={() => void act("hint")}
        >
          Pedir dica{" "}
          {(s.hints[index] ?? 0) + 1 <= 3
            ? (s.hints[index] ?? 0) + 1
            : "(3 usadas)"}
        </button>
        <button
          disabled={index === 0 || busy}
          onClick={() => setIndex((i) => i - 1)}
        >
          Anterior
        </button>
        <button
          disabled={index === s.questions.length - 1 || busy}
          onClick={() => setIndex((i) => i + 1)}
        >
          Próxima
        </button>
        <button disabled={busy} onClick={() => void act("finish")}>
          Encerrar e corrigir
        </button>
      </div>
      <p className="student-note">
        Uma tentativa por questão em simulados; no treino você pode corrigir e
        tentar novamente. Ajuda solicitada fica registrada, sem desconto
        automático na nota.
      </p>
      {lesson(q.topic)
        .hints.slice(0, s.hints[index] ?? 0)
        .map((h, i) => (
          <p className="edu-feedback" key={i}>
            <b>Dica {i + 1}</b> {h}
          </p>
        ))}
      {feedback && (
        <div
          className={`edu-feedback ${feedback.correct ? "success" : "incorrect"}`}
          role="status"
        >
          <b>{feedback.message}</b>
          <p>{feedback.explanation}</p>
          <p>Referência: {JSON.stringify(feedback.expected)}</p>
        </div>
      )}
      {error && (
        <p className="student-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
