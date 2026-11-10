"use client";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import type { Mode } from "@/lib/graph";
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
    <StudyAcademy storageKey={storageKey} onManual={() => setManual(true)} />
  );
}
