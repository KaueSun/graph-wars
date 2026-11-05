/** Original scores: notes are vertices and allowed transitions are edges. */
export const TRACKS = [
  {
    id: "nexus",
    name: "Nexus",
    mood: "Piano espacial · contemplativa",
    bpm: 72,
    root: 50,
    scale: [0, 3, 5, 7, 10],
    chords: [
      [0, 3, 7],
      [3, 7, 10],
      [5, 8, 12],
      [0, 5, 10],
    ],
  },
  {
    id: "orbit",
    name: "Órbita de Dijkstra",
    mood: "Arpejos · foco e movimento",
    bpm: 94,
    root: 45,
    scale: [0, 2, 3, 7, 9],
    chords: [
      [0, 3, 7],
      [5, 9, 12],
      [3, 7, 10],
      [7, 10, 14],
    ],
  },
  {
    id: "colors",
    name: "Cores do Infinito",
    mood: "Marimba e atmosfera · luminosa",
    bpm: 82,
    root: 48,
    scale: [0, 2, 4, 7, 9],
    chords: [
      [0, 4, 7],
      [5, 9, 12],
      [9, 12, 16],
      [7, 11, 14],
    ],
  },
] as const;
export type TrackId = (typeof TRACKS)[number]["id"];
export const validTrack = (id: unknown): id is TrackId =>
  TRACKS.some((t) => t.id === id);
export function scoreStep(trackId: TrackId, step: number) {
  const track = TRACKS.find((t) => t.id === trackId)!;
  const edges = [
    [1, 2],
    [0, 3],
    [0, 3, 4],
    [1, 2, 4],
    [0, 2],
  ];
  let vertex = 0;
  const phrase = Math.floor(step / 64) % 8;
  for (let i = 0; i <= step % 64; i++) {
    const options = edges[vertex];
    vertex = options[(i + phrase + Math.floor(i / 8)) % options.length];
  }
  return {
    track,
    midi: track.root + 12 + track.scale[vertex],
    chord: track.chords[Math.floor(step / 32) % 4],
    velocity: step % 4 === 0 ? 1 : 0.65,
  };
}
