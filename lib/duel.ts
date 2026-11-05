import { calculateScore, type Difficulty, type Mode } from "./graph";
import { generateChallenge, validateSolution } from "./challenges";

export const MODE_IDS: Mode[] = [
  "path",
  "tree",
  "color",
  "maze",
  "euler",
  "hamilton",
];
export type Solution = {
  path: string[];
  selected: string[];
  colors: Record<string, number>;
};
export type RoomState = {
  code: string;
  mode: Mode;
  difficulty: Difficulty;
  seed: string;
  status: "waiting" | "playing" | "finished" | "expired" | "cancelled";
  hostName: string;
  guestName: string | null;
  seat: "host" | "guest";
  startsAt: number | null;
  expiresAt: number;
  serverTime: number;
  winner: "host" | "guest" | null;
  winnerScore: number | null;
  finishedAt: number | null;
  mistakes: number;
};
export function parseSolution(input: unknown): Solution {
  if (!input || typeof input !== "object") throw new Error("Solução inválida.");
  const data = input as Record<string, unknown>;
  const strings = (value: unknown, max: number) =>
    Array.isArray(value) &&
    value.length <= max &&
    value.every((v) => typeof v === "string" && v.length <= 16);
  if (
    !strings(data.path, 64) ||
    !strings(data.selected, 64) ||
    !data.colors ||
    typeof data.colors !== "object" ||
    Array.isArray(data.colors)
  )
    throw new Error("Solução inválida.");
  const entries = Object.entries(data.colors);
  if (
    entries.length > 11 ||
    entries.some(
      ([k, v]) =>
        !/^[A-K]$/.test(k) ||
        !Number.isInteger(v) ||
        Number(v) < 0 ||
        Number(v) > 4,
    )
  )
    throw new Error("Coloração inválida.");
  return data as Solution;
}
export function evaluateDuel(
  mode: Mode,
  difficulty: Difficulty,
  seed: string,
  solution: Solution,
  startsAt: number,
  now: number,
  mistakes: number,
) {
  const graph = generateChallenge(seed, difficulty, mode);
  const validation = validateSolution(
    graph,
    mode,
    solution.path,
    solution.selected,
    solution.colors,
  );
  const seconds = Math.max(0, Math.floor((now - startsAt) / 1000));
  return {
    ...validation,
    score: validation.valid
      ? calculateScore(seconds, 0, mistakes, difficulty)
      : 0,
    seconds,
  };
}
