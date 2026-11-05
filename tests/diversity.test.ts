import { test } from "node:test";
import assert from "node:assert/strict";
import { generateChallenge, solutionOptimum } from "../lib/challenges";
import { chromaticSolution, type Difficulty, type Mode } from "../lib/graph";
for (const difficulty of [
  "beginner",
  "intermediate",
  "advanced",
] as Difficulty[]) {
  for (const mode of [
    "path",
    "tree",
    "color",
    "maze",
    "euler",
    "hamilton",
  ] as Mode[]) {
    test(`Variety and bounded difficulty: ${mode}/${difficulty}`, () => {
      const topologies = new Set<string>(),
        counts = new Set<number>(),
        ends = new Set<string>();
      for (let i = 0; i < 100; i++) {
        const graph = generateChallenge(`diversity-${i}`, difficulty, mode);
        assert.deepEqual(
          graph,
          generateChallenge(`diversity-${i}`, difficulty, mode),
        );
        const [min, max] = {
          beginner: [6, 8],
          intermediate: [9, 11],
          advanced: [12, 14],
        }[difficulty];
        assert.ok(graph.nodes.length >= min && graph.nodes.length <= max);
        assert.ok(Number.isFinite(solutionOptimum(graph, mode)));
        if (mode === "path")
          assert.ok(
            !graph.edges.some(
              (e) =>
                (e.a === graph.start && e.b === graph.end) ||
                (e.b === graph.start && e.a === graph.end),
            ),
          );
        if (mode === "color") assert.ok(chromaticSolution(graph).count <= 5);
        const signature = graph.edges
          .map((e) => [e.a, e.b].sort().join("-"))
          .sort();
        assert.equal(new Set(signature).size, signature.length);
        assert.ok(graph.edges.every((e) => e.a !== e.b));
        topologies.add(signature.join(","));
        counts.add(graph.nodes.length);
        ends.add(graph.end);
        for (let a = 0; a < graph.nodes.length; a++)
          for (let b = a + 1; b < graph.nodes.length; b++)
            assert.ok(
              Math.hypot(
                graph.nodes[a].x - graph.nodes[b].x,
                graph.nodes[a].y - graph.nodes[b].y,
              ) > 35,
            );
      }
      assert.ok(
        topologies.size >= 95,
        `${topologies.size} distinct topologies`,
      );
      assert.equal(counts.size, 3);
      assert.ok(ends.size >= 4);
    });
  }
}
