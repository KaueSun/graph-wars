"use client";
import { useEffect, useRef, useState } from "react";
import { MusicEngine } from "./MusicEngine";
import { validTrack, type TrackId } from "@/lib/music";
export type GameSound = "select" | "win" | "error" | "start";
type Preferences = {
  effects: boolean;
  music: boolean;
  musicVolume: number;
  effectsVolume: number;
  track: TrackId;
};
const defaults: Preferences = {
  effects: false,
  music: false,
  musicVolume: 0.35,
  effectsVolume: 0.65,
  track: "nexus",
};
const clamp = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : fallback;
export function useGameSound() {
  const [preferences, setPreferences] = useState(defaults);
  const prefs = useRef(defaults);
  const [message, setMessage] = useState("");
  const context = useRef<AudioContext | null>(null);
  const engine = useRef<MusicEngine | null>(null);
  const effectsBus = useRef<GainNode | null>(null);
  const unlocked = useRef(false);
  function audio() {
    if (!context.current) {
      context.current = new AudioContext();
      engine.current = new MusicEngine(context.current);
      effectsBus.current = context.current.createGain();
      effectsBus.current.connect(context.current.destination);
    }
    effectsBus.current!.gain.setTargetAtTime(
      prefs.current.effectsVolume,
      context.current.currentTime,
      0.03,
    );
    return context.current;
  }
  function sync() {
    if (!unlocked.current || document.hidden) {
      engine.current?.stop();
      return;
    }
    if (prefs.current.music) {
      try {
        const ctx = audio();
        void ctx
          .resume()
          .then(() => {
            if (
              ctx.state === "running" &&
              prefs.current.music &&
              !document.hidden
            ) {
              engine.current?.start(
                prefs.current.track,
                prefs.current.musicVolume,
              );
              setMessage("");
            }
          })
          .catch(() =>
            setMessage("Toque em ativar música para iniciar o áudio."),
          );
      } catch {
        setMessage("O áudio não está disponível neste navegador.");
      }
    } else engine.current?.stop();
  }
  useEffect(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem("graph-wars-audio") || "null",
      );
      const next: Preferences = saved
        ? {
            effects: saved.effects === true,
            music: saved.music === true,
            musicVolume: clamp(saved.musicVolume, 0.35),
            effectsVolume: clamp(saved.effectsVolume, 0.65),
            track: validTrack(saved.track) ? saved.track : "nexus",
          }
        : {
            ...defaults,
            effects: localStorage.getItem("graph-wars-sound") === "on",
          };
      prefs.current = next;
      setPreferences(next);
    } catch {
      /* Storage is optional. */
    }
    const unlock = () => {
      unlocked.current = true;
      sync();
    };
    const visibility = () => {
      if (document.hidden) engine.current?.stop();
      else sync();
    };
    document.addEventListener("pointerdown", unlock, { once: true });
    document.addEventListener("keydown", unlock, { once: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("pointerdown", unlock);
      document.removeEventListener("keydown", unlock);
      document.removeEventListener("visibilitychange", visibility);
      engine.current?.dispose();
      engine.current = null;
      effectsBus.current?.disconnect();
      effectsBus.current = null;
      void context.current?.close().catch(() => {});
      context.current = null;
      unlocked.current = false;
    };
  }, []);
  function update(patch: Partial<Preferences>) {
    unlocked.current = true;
    const next = { ...prefs.current, ...patch };
    prefs.current = next;
    setPreferences(next);
    try {
      localStorage.setItem("graph-wars-audio", JSON.stringify(next));
    } catch {}
    if (effectsBus.current && context.current)
      effectsBus.current.gain.setTargetAtTime(
        next.effectsVolume,
        context.current.currentTime,
        0.03,
      );
    sync();
  }
  function play(type: GameSound) {
    if (!prefs.current.effects || document.hidden) return;
    try {
      const ctx = audio();
      void ctx.resume().catch(() => {});
      const notes =
        type === "win"
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === "error"
            ? [180, 120]
            : type === "start"
              ? [392, 523.25, 783.99]
              : [600];
      notes.forEach((frequency, i) => {
        const oscillator = ctx.createOscillator(),
          gain = ctx.createGain(),
          at = ctx.currentTime + i * 0.095;
        oscillator.type = type === "error" ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.05, at + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
        oscillator.connect(gain);
        gain.connect(effectsBus.current!);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
        oscillator.start(at);
        oscillator.stop(at + 0.15);
      });
    } catch {
      /* Effects never block gameplay. */
    }
  }
  return {
    ...preferences,
    message,
    enabled: preferences.effects,
    toggle: () => update({ effects: !prefs.current.effects }),
    update,
    play,
  };
}
export type GameAudio = ReturnType<typeof useGameSound>;
