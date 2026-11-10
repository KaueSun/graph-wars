import type { Difficulty } from "../graph";
export type StudyNode = { id: string; x: number; y: number };
export type StudyEdge = {
  id: string;
  from: string;
  to: string;
  weight: number;
};
export type StudyGraph = {
  nodes: StudyNode[];
  edges: StudyEdge[];
  directed: boolean;
  source: string;
  target: string;
};
export type StudyKind =
  | "dijkstra"
  | "vertex-color"
  | "edge-color"
  | "greedy"
  | "degrees"
  | "directed-path"
  | "reachability"
  | "scc"
  | "topological"
  | "flow"
  | "hamilton-cycle"
  | "hamilton-cut"
  | "adjacency"
  | "complement"
  | "induced"
  | "tree"
  | "bfs"
  | "dfs"
  | "euler";
export type StudyMission = {
  id: string;
  kind: StudyKind;
  seed: string;
  difficulty: Difficulty;
  graph: StudyGraph;
  initialFlow?: Record<string, number>;
  subset?: string[];
};
export type Check = { valid: boolean; message: string };
export type DijkstraState = {
  distances: Record<string, number>;
  settled: string[];
  current: string | null;
  history: { vertex: string; distances: Record<string, number> }[];
};
export type ResidualArc = {
  id: string;
  from: string;
  to: string;
  capacity: number;
  edgeId: string;
  direction: 1 | -1;
};
export type SearchFrame = { id: string; parent: string | null };
export type StudyRecord = {
  id: string;
  missionId: string;
  seed: string;
  difficulty: Difficulty;
  score: number;
  mistakes: number;
  hints: number;
  seconds: number;
  completed: boolean;
  date: string;
};
