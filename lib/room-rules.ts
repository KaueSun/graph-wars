import { MODE_IDS } from "./duel";
import type { Difficulty, Mode } from "./graph";
export type RoomSettings = {
  mode: Mode;
  difficulty: Difficulty;
  maxPlayers: number;
  roundSeconds: number;
};
export type RoundEntry = {
  playerId: string;
  displayName: string;
  status: "pending" | "solved" | "timeout" | "left" | "banned" | "gave_up";
  score: number;
  elapsedMs: number | null;
  finishedAt: number | null;
  mistakes: number;
  routeCost?: number | null;
};
export function parseSettings(input: Record<string, unknown>): RoomSettings {
  if (
    !MODE_IDS.includes(input.mode as Mode) ||
    !["beginner", "intermediate", "advanced"].includes(
      input.difficulty as string,
    )
  )
    throw new Error("Escolha modo e dificuldade válidos.");
  const maxPlayers = input.maxPlayers ?? 2,
    roundSeconds = input.roundSeconds ?? 180;
  if (
    !Number.isInteger(maxPlayers) ||
    Number(maxPlayers) < 2 ||
    Number(maxPlayers) > 8
  )
    throw new Error("A sala permite de 2 a 8 jogadores.");
  if (
    !Number.isInteger(roundSeconds) ||
    Number(roundSeconds) < 30 ||
    Number(roundSeconds) > 900
  )
    throw new Error("A rodada deve durar entre 30 e 900 segundos.");
  return {
    mode: input.mode as Mode,
    difficulty: input.difficulty as Difficulty,
    maxPlayers: Number(maxPlayers),
    roundSeconds: Number(roundSeconds),
  };
}
export function compareEntries(a: RoundEntry, b: RoundEntry, mode?: Mode) {
  if (mode === "path" && a.routeCost != null && b.routeCost != null)
    return (
      a.routeCost - b.routeCost ||
      (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity)
    );
  return (
    b.score - a.score || (a.elapsedMs ?? Infinity) - (b.elapsedMs ?? Infinity)
  );
}
export function decideWinner(
  entries: RoundEntry[],
  mode?: Mode,
): RoundEntry | null {
  if (!entries.length || entries.some((e) => e.status === "pending"))
    return null;
  const solved = entries
    .filter((e) => e.status === "solved")
    .sort((a, b) => compareEntries(a, b, mode));
  if (!solved.length) return null;
  if (solved[1] && compareEntries(solved[0], solved[1], mode) === 0)
    return null;
  return solved[0];
}
export function chatText(value: unknown) {
  if (typeof value !== "string" || /[\p{Cc}\p{Cf}]/u.test(value))
    throw new Error("Envie uma mensagem de texto sem caracteres de controle.");
  const text = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  if (!text || [...text].length > 280)
    throw new Error("Use de 1 a 280 caracteres por mensagem.");
  return text;
}
