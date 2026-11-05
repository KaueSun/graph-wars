"use client";
import { useEffect, useRef, useState } from "react";
export type GameSound = "select" | "win" | "error" | "start";
export function useGameSound() {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);
  useEffect(() => {
    try {
      setEnabled(localStorage.getItem("graph-wars-sound") === "on");
    } catch {}
    return () => {
      void context.current?.close();
    };
  }, []);
  function play(type: GameSound, force = false) {
    if (!enabled && !force) return;
    try {
      const audio = context.current ?? new AudioContext();
      context.current = audio;
      void audio.resume();
      const notes =
        type === "win"
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === "error"
            ? [180, 120]
            : type === "start"
              ? [392, 523.25, 783.99]
              : [600];
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator(),
          gain = audio.createGain(),
          at = audio.currentTime + i * 0.095;
        oscillator.type = type === "error" ? "triangle" : "sine";
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.035, at + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.15);
      });
    } catch {
      /* Audio is optional; the game always remains playable. */
    }
  }
  function toggle() {
    const next = !enabled;
    setEnabled(next);
    try {
      localStorage.setItem("graph-wars-sound", next ? "on" : "off");
    } catch {}
    if (next) play("start", true);
  }
  return { enabled, toggle, play };
}
