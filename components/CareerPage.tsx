"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, Link2, LockKeyhole, Medal, Star } from "lucide-react";
import {
  CHAPTERS,
  STAGES,
  unlocked,
  BADGES,
  earnedBadges,
  streak,
  studyDay,
  type CareerState,
  type Stage,
  type Progress,
} from "@/lib/career";
import { cardFor } from "@/lib/study/catalog";
import { studyMission } from "@/lib/study/generator";
import type { StudyMission as Mission } from "@/lib/study/types";
import StudyMission, { type StudyCompletion } from "./StudyMission";
async function post(body: unknown) {
  const r = await fetch("/api/career", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    data = (await r.json()) as CareerState & {
      error?: string;
      state: CareerState;
      mission: Mission;
      attemptId: string;
    };
  if (!r.ok) throw new Error(data.error);
  return data;
}
const empty: CareerState = {
  account: false,
  progress: [],
  xp: 0,
  level: 1,
  streak: { current: 0, longest: 0, today: false },
  badges: [],
};
export default function CareerPage({ storageKey }: { storageKey: string }) {
  const [state, setState] = useState<CareerState | null>(null),
    [error, setError] = useState(""),
    [stage, setStage] = useState<Stage | null>(null),
    [theory, setTheory] = useState(false),
    [playing, setPlaying] = useState<{
      mission: Mission;
      attemptId: string;
    } | null>(null),
    [result, setResult] = useState<StudyCompletion | null>(null),
    [saved, setSaved] = useState(false),
    [busy, setBusy] = useState(false),
    [newBadges, setNewBadges] = useState<string[]>([]);
  const finishRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (result) {
      finishRef.current?.focus({ preventScroll: true });
      finishRef.current?.scrollIntoView({
        block: "center",
        behavior: "instant",
      });
    }
  }, [result, saved]);
  useEffect(() => {
    if (playing) window.scrollTo({ top: 0, behavior: "instant" });
  }, [playing]);
  const key = `${storageKey}:career-v1`;
  async function load() {
    setError("");
    try {
      const r = await fetch("/api/career", { cache: "no-store" }),
        data = (await r.json()) as CareerState & {
          error?: string;
          state: CareerState;
          mission: Mission;
          attemptId: string;
        };
      if (!r.ok) throw new Error(data.error);
      if (data.account) setState(data);
      else {
        let progress: Progress[] = [],
          days: string[] = [];
        try {
          const local = JSON.parse(localStorage.getItem(key) ?? "{}");
          progress = (local.progress ?? []).filter(
            (p: Progress) =>
              STAGES.some((s) => s.id === p.stage_id) &&
              Number.isInteger(p.stars) &&
              p.stars >= 1 &&
              p.stars <= 3 &&
              p.xp === p.stars * 100,
          );
          days = (local.days ?? []).filter(
            (d: unknown) =>
              typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d),
          );
        } catch {}
        const xp = progress.reduce((s, p) => s + p.xp, 0);
        setState({
          ...empty,
          progress,
          xp,
          level: Math.floor(xp / 1000) + 1,
          streak: streak(days),
          badges: earnedBadges(progress, days).map((b) => ({
            badge_id: b,
            earned_at: Date.now(),
          })),
        });
      }
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setState(null);
    void load();
  }, [key]);
  useEffect(() => {
    if (stage && !playing)
      document
        .getElementById("career-map-top")
        ?.scrollIntoView({ block: "center", behavior: "instant" });
  }, [stage, playing]);
  async function start() {
    if (!stage || !state || busy) return;
    setBusy(true);
    setError("");
    try {
      const next = state.account
        ? await post({ action: "start", stageId: stage.id })
        : {
            attemptId: crypto.randomUUID(),
            mission: studyMission(
              stage.missionId,
              crypto.randomUUID(),
              stage.difficulty,
            ),
          };
      setPlaying(next);
      setResult(null);
      setSaved(false);
      setNewBadges([]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function complete(value: StudyCompletion) {
    if (!playing || !stage || !state || busy) return;
    setResult(value);
    setBusy(true);
    setError("");
    try {
      let next: CareerState;
      if (state.account) {
        const r = await post({
          action: "submit",
          attemptId: playing.attemptId,
          proof: value.proof,
          mistakes: value.mistakes,
          hints: value.hints,
        });
        next = r.state;
      } else {
        const stars =
            !value.mistakes && !value.hints ? 3 : !value.mistakes ? 2 : 1,
          old = state.progress.find((p) => p.stage_id === stage.id),
          best = Math.max(old?.stars ?? 0, stars),
          progress = [
            ...state.progress.filter((p) => p.stage_id !== stage.id),
            {
              stage_id: stage.id,
              stars: best,
              xp: best * 100,
              completed_at: old?.completed_at ?? Date.now(),
            },
          ];
        let days: string[] = [];
        try {
          days = JSON.parse(localStorage.getItem(key) ?? "{}").days ?? [];
        } catch {}
        days = [...new Set([...days, studyDay()])];
        localStorage.setItem(key, JSON.stringify({ progress, days }));
        const xp = progress.reduce((s, p) => s + p.xp, 0);
        next = {
          ...empty,
          progress,
          xp,
          level: Math.floor(xp / 1000) + 1,
          streak: streak(days),
          badges: earnedBadges(progress, days).map((b) => ({
            badge_id: b,
            earned_at: Date.now(),
          })),
        };
      }
      setNewBadges(
        next.badges
          .filter(
            (b) => !state.badges.some((old) => old.badge_id === b.badge_id),
          )
          .map((b) => b.badge_id),
      );
      setState(next);
      setSaved(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (!state)
    return (
      <section className="student-card">
        <h2>Conectando sua jornada…</h2>
        {error && (
          <>
            <p role="alert">{error}</p>
            <button onClick={() => void load()}>Tentar novamente</button>
          </>
        )}
      </section>
    );
  if (playing && stage)
    return (
      <section className="career">
        <div className="career-session">
          <span>
            Aula {stage.chapter} · Etapa {STAGES.indexOf(stage) + 1}/
            {STAGES.length}
          </span>
          <b>
            <Link2 size={18} />
            {state.streak.current} elos
          </b>
        </div>
        <StudyMission
          key={playing.attemptId}
          mission={playing.mission}
          exam={false}
          done={!!result}
          onComplete={(value) => void complete(value)}
          onHint={async () => {
            if (state.account)
              await post({ action: "hint", attemptId: playing.attemptId });
          }}
          onMistake={() => {
            if (state.account)
              void post({
                action: "mistake",
                attemptId: playing.attemptId,
              }).catch(() => {});
          }}
          onExit={() => {
            if (!busy) {
              setPlaying(null);
              setStage(null);
            }
          }}
        />
        {result && (
          <div
            ref={finishRef}
            tabIndex={-1}
            className="student-card career-finish"
            role="status"
          >
            <Medal size={32} />
            <h2>
              {saved
                ? "Mais um elo na sua jornada!"
                : "Salvando sua conquista…"}
            </h2>
            <p>{result.message}</p>
            {saved && (
              <p>
                Melhor resultado da fase:{" "}
                {"★".repeat(
                  state.progress.find((p) => p.stage_id === stage.id)?.stars ??
                    1,
                )}{" "}
                · Nível {state.level}
              </p>
            )}
            {newBadges.map((id) => (
              <p key={id}>
                <b>Nova conquista: {BADGES.find((b) => b.id === id)?.name}</b>
              </p>
            ))}
            {error && (
              <>
                <p className="student-error" role="alert">
                  {error}
                </p>
                <button disabled={busy} onClick={() => void complete(result)}>
                  Salvar novamente
                </button>
              </>
            )}
            {saved && (
              <button
                className="study-primary"
                onClick={() => {
                  setPlaying(null);
                  setStage(null);
                }}
              >
                Voltar à carreira
              </button>
            )}
          </div>
        )}
      </section>
    );
  const next = STAGES.find(
    (s) => !state.progress.some((p) => p.stage_id === s.id),
  );
  return (
    <section className="career">
      <div className="career-hero">
        <div>
          <span className="study-eyebrow">
            MODO CARREIRA · {CHAPTERS.length} AULAS
          </span>
          <h2>
            Uma conexão
            <br />
            de cada vez.
          </h2>
          <p>
            Aprenda no seu ritmo. Cada fase aproxima você de dominar uma nova
            ideia.
          </p>
          <button
            className="study-primary"
            onClick={() => {
              setStage(next ?? STAGES[0]);
              setTheory(false);
            }}
          >
            {" "}
            {next ? "Continuar minha jornada" : "Praticar novamente"}
          </button>
        </div>
        <div className="career-orbit" aria-hidden="true">
          <Link2 size={80} />
          <span>{state.level}</span>
          <small>SEU NÍVEL</small>
        </div>
      </div>
      <div className="career-stats">
        <span>
          <b>
            {state.progress.length}/{STAGES.length}
          </b>{" "}
          fases
        </span>
        <span>
          <b>{state.xp}</b> XP de carreira
        </span>
        <span>
          <b>{state.streak.current}</b> elos consecutivos
        </span>
        <span>
          <b>{state.streak.longest}</b> melhor corrente
        </span>
      </div>
      <p className="student-note">
        <Link2 size={17} />
        Conclua ao menos uma atividade por dia para manter a corrente. Repetir
        uma fase também conta; não perde XP ao interromper a sequência. O dia
        segue o horário de Brasília.
      </p>
      {!state.account && (
        <div className="student-notice">
          Você está praticando como convidado. Esta carreira fica neste
          navegador; conquistas e amizades na conta exigem login.{" "}
          <a href="/login?callbackUrl=%2F%3Fview%3Dlearn">
            Entrar ou criar conta
          </a>
        </div>
      )}
      {error && (
        <p role="alert" className="student-error">
          {error}
        </p>
      )}
      {stage && (
        <section id="career-map-top" className="student-card career-brief">
          <span className="study-eyebrow">
            PREPARAÇÃO · AULA {stage.chapter}
          </span>
          <h3>{stage.title}</h3>
          <p>{cardFor(stage.missionId).objective}</p>
          <div className="career-buttons">
            <button
              className="study-primary"
              disabled={busy}
              onClick={() => void start()}
            >
              {busy ? "Preparando…" : theory ? "Começar fase" : "Jogar direto"}
            </button>
            <button onClick={() => setTheory(!theory)}>
              <BookOpen size={17} />
              {theory ? "Fechar explicação" : "Ver explicação antes"}
            </button>
            <button onClick={() => setStage(null)}>Fechar</button>
          </div>
          {theory && (
            <div className="career-lesson">
              <h4>A ideia principal</h4>
              <p>{cardFor(stage.missionId).principle}</p>
              <h4>Como pensar</h4>
              <p>{cardFor(stage.missionId).hint}</p>
              <small>
                Base: {cardFor(stage.missionId).source.file} · p.{" "}
                {cardFor(stage.missionId).source.pages}.
              </small>
            </div>
          )}
        </section>
      )}
      <div className="career-path">
        {CHAPTERS.map((chapter) => {
          const stages = STAGES.filter((s) => s.chapter === chapter.id),
            count = stages.filter((s) =>
              state.progress.some((p) => p.stage_id === s.id),
            ).length;
          return (
            <section className="career-chapter" key={chapter.id}>
              <div className="career-chapter-title">
                <span>AULA {chapter.id}</span>
                <div>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.topic}</p>
                </div>
                <b>
                  {count}/{stages.length}
                </b>
              </div>
              <div className="career-stage-list">
                {stages.map((s) => {
                  const p = state.progress.find((p) => p.stage_id === s.id),
                    open = unlocked(s.id, state.progress);
                  return (
                    <button
                      key={s.id}
                      disabled={!open}
                      className={`career-stage ${p ? "complete" : ""} ${stage?.id === s.id ? "selected" : ""}`}
                      onClick={() => {
                        setStage(s);
                        setTheory(false);
                        document
                          .getElementById("career-map-top")
                          ?.scrollIntoView({ block: "center" });
                      }}
                      aria-label={`${s.title}, ${s.tier === 1 ? "iniciante" : s.tier === 2 ? "intermediário" : "avançado"}${open ? "" : ", bloqueada"}`}
                    >
                      <span className="career-node">
                        {!open ? (
                          <LockKeyhole size={18} />
                        ) : p ? (
                          <Star size={21} />
                        ) : (
                          <span>{s.tier}</span>
                        )}
                      </span>
                      <strong>{s.title}</strong>
                      <small>
                        {s.tier === 1
                          ? "Iniciante"
                          : s.tier === 2
                            ? "Intermediário"
                            : "Avançado"}
                      </small>
                      <span
                        className="career-stars"
                        aria-label={`${p?.stars ?? 0} estrelas`}
                      >
                        {"★".repeat(p?.stars ?? 0)}
                        {"☆".repeat(3 - (p?.stars ?? 0))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <section className="student-card">
        <h3>Seu álbum de conquistas</h3>
        <div className="badge-grid">
          {BADGES.map((b) => (
            <div
              className={
                state.badges.some((v) => v.badge_id === b.id)
                  ? "badge-earned"
                  : "badge-locked"
              }
              key={b.id}
            >
              <Medal size={25} />
              <b>{b.name}</b>
              <p>{b.description}</p>
            </div>
          ))}
        </div>
        <a href="/?view=profile">Exibir conquistas no meu perfil</a>
      </section>
    </section>
  );
}
