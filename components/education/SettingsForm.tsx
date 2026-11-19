"use client";
import { useState } from "react";
import { LESSONS, MODULES, type Topic } from "@/lib/education/content";
import type { SessionConfig } from "@/lib/education/model";
export default function SettingsForm({
  onSubmit,
  activity = false,
  busy = false,
}: {
  onSubmit: (c: SessionConfig) => void;
  activity?: boolean;
  busy?: boolean;
}) {
  const [topics, setTopics] = useState<Topic[]>([
      "degree",
      "adjacency",
      "components",
    ]),
    [difficulty, setDifficulty] =
      useState<SessionConfig["difficulty"]>("beginner"),
    [count, setCount] = useState(6),
    [minutes, setMinutes] = useState(0),
    [correction, setCorrection] = useState<SessionConfig["correction"]>("end"),
    [reveal, setReveal] = useState<SessionConfig["reveal"]>(
      activity ? "close" : "finish",
    );
  return (
    <form
      className="edu-settings"
      onSubmit={(e) => {
        e.preventDefault();
        if (topics.length)
          onSubmit({
            topics,
            difficulty,
            count,
            seconds: minutes * 60,
            correction,
            reveal,
          });
      }}
    >
      <div className="edu-controls">
        <label>
          Quantidade de questões
          <input
            required
            type="number"
            min={1}
            max={30}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
          />
        </label>
        <label>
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
        <label>
          Limite em minutos (0 = livre)
          <input
            required
            type="number"
            min={0}
            max={120}
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
        </label>
        <label>
          Correção
          <select
            value={correction}
            onChange={(e) =>
              setCorrection(e.target.value as SessionConfig["correction"])
            }
          >
            <option value="end">Apenas ao finalizar</option>
            <option value="immediate">Após cada envio</option>
          </select>
        </label>
        {activity && correction === "end" && (
          <label>
            Liberar resolução
            <select
              value={reveal}
              onChange={(e) =>
                setReveal(e.target.value as SessionConfig["reveal"])
              }
            >
              <option value="close">
                Quando o monitor encerrar / prazo terminar
              </option>
              <option value="finish">Quando cada aluno finalizar</option>
            </select>
          </label>
        )}
      </div>
      <p>
        Os assuntos são alternados na ordem selecionada; a semente varia os
        grafos. Use ao menos uma questão por assunto para incluir todos. Nota =
        acertos / quantidade de questões; dicas não descontam nota.
      </p>
      <fieldset>
        <legend>Assuntos da lista</legend>
        <div className="edu-topic-picker">
          {MODULES.map((m) => (
            <details key={m.id} open={m.id === "foundations"}>
              <summary>{m.title}</summary>
              {LESSONS.filter((l) => l.module === m.id).map((l) => (
                <label key={l.id}>
                  <input
                    type="checkbox"
                    checked={topics.includes(l.id)}
                    onChange={() =>
                      setTopics(
                        topics.includes(l.id)
                          ? topics.filter((t) => t !== l.id)
                          : [...topics, l.id],
                      )
                    }
                  />
                  {l.title}
                </label>
              ))}
            </details>
          ))}
        </div>
      </fieldset>
      {count < topics.length && (
        <p className="student-notice">
          Você escolheu {topics.length} assuntos, mas apenas {count} questões.
          Somente os {count} primeiros serão incluídos.
        </p>
      )}
      <button className="study-primary" disabled={busy || !topics.length}>
        {busy
          ? "Preparando…"
          : activity
            ? "Criar lista para a turma"
            : "Iniciar simulado"}
      </button>
    </form>
  );
}
