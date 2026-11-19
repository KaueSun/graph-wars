"use client";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { Mode } from "@/lib/graph";
import CareerPage from "./CareerPage";
import ArenaGuide from "./ArenaGuide";
import StudyAcademy from "./StudyAcademy";
export default function LearnPage({
  onPlay,
  storageKey,
}: {
  onPlay: (mode: Mode) => void;
  storageKey: string;
}) {
  const [manual, setManual] = useState(false);
  const [view, setView] = useState("career");
  if (manual)
    return (
      <>
        <button className="study-text-button" onClick={() => setManual(false)}>
          <ArrowLeft size={16} />
          Voltar à academia
        </button>
        <ArenaGuide onPlay={onPlay} />
      </>
    );
  return (
    <>
      <div className="student-learning-tabs study-tabs">
        <button
          aria-pressed={view === "career"}
          onClick={() => setView("career")}
        >
          Minha carreira
        </button>
        <button aria-pressed={view === "free"} onClick={() => setView("free")}>
          Treino livre e circuito
        </button>
        <button onClick={() => setManual(true)}>Manual da arena</button>
      </div>
      {view === "career" ? (
        <CareerPage storageKey={storageKey} />
      ) : (
        <StudyAcademy
          storageKey={storageKey}
          onManual={() => setManual(true)}
        />
      )}
    </>
  );
}
