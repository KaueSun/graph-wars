import type { Difficulty } from "./graph";
import { cardFor } from "./study/catalog";
export const CHAPTERS = [
  {
    id: "01",
    title: "Estruturas que exploram",
    topic: "Pilhas, filas e buscas",
    missions: ["bfs", "dfs"],
  },
  {
    id: "02",
    title: "Leia a rede",
    topic: "Vértices, ligações e matrizes",
    missions: ["adjacency"],
  },
  {
    id: "03",
    title: "Transforme conexões",
    topic: "Complemento e subgrafos induzidos",
    missions: ["complement", "induced"],
  },
  {
    id: "04",
    title: "Encontre passagens",
    topic: "Alcance, conectividade e Euler",
    missions: ["reachability", "euler"],
  },
  {
    id: "05",
    title: "Conecte sem desperdício",
    topic: "Árvores geradoras mínimas",
    missions: ["tree"],
  },
  {
    id: "06",
    title: "Domine as distâncias",
    topic: "Dijkstra e relaxamento",
    missions: ["dijkstra"],
  },
  {
    id: "07",
    title: "Cada cor, uma estratégia",
    topic: "Coloração de vértices, arestas e guloso",
    missions: ["vertex-color", "edge-color", "greedy"],
  },
  {
    id: "08",
    title: "Siga as setas",
    topic: "Digrafos, componentes e ordenação topológica",
    missions: [
      "degrees",
      "directed-path",
      "scc",
      "topological",
      "topological-cycle",
    ],
  },
  {
    id: "09",
    title: "Faça a energia circular",
    topic: "Fluxo máximo e rede residual",
    missions: ["flow", "residual-flow"],
  },
  {
    id: "10",
    title: "Uma visita a cada estação",
    topic: "Hamilton e certificados",
    missions: ["hamilton-cycle", "hamilton-cut"],
  },
];
export const STAGES = CHAPTERS.flatMap((chapter) =>
  (["beginner", "intermediate", "advanced"] as Difficulty[]).flatMap(
    (difficulty, tier) =>
      chapter.missions.map((missionId, i) => ({
        id: `${chapter.id}-${tier + 1}-${i + 1}`,
        chapter: chapter.id,
        difficulty,
        missionId,
        title: cardFor(missionId).title,
        tier: tier + 1,
      })),
  ),
);
export type Stage = (typeof STAGES)[number];
export type Progress = {
  stage_id: string;
  stars: number;
  xp: number;
  completed_at: number;
};
export const BADGES = [
  {
    id: "first",
    name: "Primeira conexão",
    description: "Conclua a primeira atividade.",
  },
  {
    id: "perfect",
    name: "Caminho sem desvios",
    description: "Conclua uma atividade sem erros e sem dicas.",
  },
  {
    id: "chapter",
    name: "Capítulo conectado",
    description: "Conclua todas as fases de uma aula.",
  },
  {
    id: "streak3",
    name: "Três elos",
    description: "Estude por três dias consecutivos.",
  },
  {
    id: "streak7",
    name: "Corrente de sete",
    description: "Estude por sete dias consecutivos.",
  },
  {
    id: "ten",
    name: "Rede em expansão",
    description: "Conclua dez fases diferentes.",
  },
  {
    id: "graduate",
    name: "Mestre das conexões",
    description: "Conclua toda a carreira.",
  },
];
export function unlocked(stageId: string, progress: Progress[]) {
  const index = STAGES.findIndex((s) => s.id === stageId);
  return (
    index === 0 ||
    (index > 0 && progress.some((p) => p.stage_id === STAGES[index - 1].id))
  );
}
export function studyDay(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export function dayBefore(day: string) {
  return new Date(Date.parse(`${day}T12:00:00Z`) - 86400_000)
    .toISOString()
    .slice(0, 10);
}
export function streak(days: string[], today = studyDay()) {
  const set = new Set(days);
  let date = set.has(today) ? today : dayBefore(today),
    current = 0;
  while (set.has(date)) {
    current++;
    date = dayBefore(date);
  }
  let longest = 0,
    run = 0,
    previous = "";
  for (const d of [...set].sort()) {
    run = previous === dayBefore(d) ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = d;
  }
  return { current, longest, today: set.has(today) };
}
export function earnedBadges(progress: Progress[], days: string[]) {
  const done = new Set(progress.map((p) => p.stage_id)),
    best = streak(days).longest;
  return BADGES.filter(
    (b) =>
      ({
        first: done.size > 0,
        perfect: progress.some((p) => p.stars === 3),
        chapter: CHAPTERS.some((c) =>
          STAGES.filter((s) => s.chapter === c.id).every((s) => done.has(s.id)),
        ),
        streak3: best >= 3,
        streak7: best >= 7,
        ten: done.size >= 10,
        graduate: done.size === STAGES.length,
      })[b.id as "first"],
  ).map((b) => b.id);
}
export type CareerState = {
  account: boolean;
  progress: Progress[];
  xp: number;
  level: number;
  streak: ReturnType<typeof streak>;
  badges: { badge_id: string; earned_at: number }[];
};
