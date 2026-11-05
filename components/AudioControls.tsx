import { useEffect, useRef } from "react";
import { Music2, Volume2, VolumeX } from "lucide-react";
import { TRACKS, type TrackId } from "@/lib/music";
import type { GameAudio } from "./useGameSound";
export default function AudioControls({ audio }: { audio: GameAudio }) {
  const details = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (details.current && !details.current.contains(event.target as Node))
        details.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return (
    <details
      className="audio-controls"
      ref={details}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary
        className={`game-icon-button ${audio.music || audio.effects ? "enabled" : ""}`}
        aria-label="Configurações de áudio"
        title="Música e efeitos"
      >
        <Music2 size={18} />
      </summary>
      <div className="audio-panel">
        <span className="eyebrow">FREQUÊNCIAS DA ARENA</span>
        <h2>Conecte-se ao ritmo.</h2>
        <p>
          Trilhas instrumentais originais. Cada nota encontra sua próxima
          conexão.
        </p>
        <button
          className="audio-toggle"
          aria-pressed={audio.music}
          onClick={() => audio.update({ music: !audio.music })}
        >
          <Music2 size={17} />
          <span>Música de fundo</span>
          <b>{audio.music ? "LIGADA" : "DESLIGADA"}</b>
        </button>
        <label className="audio-field">
          Trilha
          <select
            value={audio.track}
            onChange={(e) => audio.update({ track: e.target.value as TrackId })}
          >
            {TRACKS.map((track) => (
              <option key={track.id} value={track.id}>
                {track.name}
              </option>
            ))}
          </select>
        </label>
        <small className="audio-mood">
          {TRACKS.find((track) => track.id === audio.track)?.mood}
        </small>
        <label className="audio-field">
          Volume da música{" "}
          <output>{Math.round(audio.musicVolume * 100)}%</output>
          <input
            aria-label="Volume da música"
            type="range"
            min="0"
            max="100"
            value={Math.round(audio.musicVolume * 100)}
            onChange={(e) =>
              audio.update({ musicVolume: Number(e.target.value) / 100 })
            }
          />
        </label>
        <button
          className="audio-toggle"
          aria-pressed={audio.effects}
          onClick={() => {
            audio.toggle();
            if (!audio.effects) audio.play("select");
          }}
        >
          {audio.effects ? <Volume2 size={17} /> : <VolumeX size={17} />}
          <span>Efeitos das jogadas</span>
          <b>{audio.effects ? "LIGADOS" : "DESLIGADOS"}</b>
        </button>
        <label className="audio-field">
          Volume dos efeitos{" "}
          <output>{Math.round(audio.effectsVolume * 100)}%</output>
          <input
            aria-label="Volume dos efeitos"
            type="range"
            min="0"
            max="100"
            value={Math.round(audio.effectsVolume * 100)}
            onChange={(e) =>
              audio.update({ effectsVolume: Number(e.target.value) / 100 })
            }
          />
        </label>
        {audio.message && <p role="status">{audio.message}</p>}
        <small>
          Preferências salvas neste navegador. A música pausa quando você troca
          de aba.
        </small>
      </div>
    </details>
  );
}
