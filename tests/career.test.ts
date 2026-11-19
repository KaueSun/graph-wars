import { solve } from "./study-solver";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CHAPTERS,
  STAGES,
  earnedBadges,
  streak,
  studyDay,
  unlocked,
  type Progress,
} from "../lib/career";
import { safeReturnTo } from "../lib/profile";
import { studyMission } from "../lib/study/generator";
import { verifyProof, type StudyProof } from "../lib/study/proof";
import type { StudyMission, SearchFrame } from "../lib/study/types";
import {
  adjacent,
  components,
  distancesFrom,
  greedyColors,
  hamiltonCycle,
  maximumFlow,
  minimumColors,
  reachable,
  residualReachable,
  searchStep,
  stronglyConnected,
  topologicalChoices,
  undirected,
} from "../lib/study/algorithms";
import { minimumSpanningTree } from "../lib/graph";
test("career curriculum progresses through ten lessons and all phase proofs validate", () => {
  assert.equal(CHAPTERS.length, 10);
  assert.equal(new Set(STAGES.map((s) => s.id)).size, STAGES.length);
  const progress: Progress[] = [];
  for (const [i, s] of STAGES.entries()) {
    assert.equal(unlocked(s.id, progress), true);
    if (i + 1 < STAGES.length)
      assert.equal(unlocked(STAGES[i + 1].id, progress), false);
    for (let seed = 0; seed < 4; seed++) {
      const m = studyMission(s.missionId, `proof:${seed}`, s.difficulty);
      assert.equal(verifyProof(m, solve(m)), true, `${s.id}/${seed}`);
      assert.equal(
        verifyProof(m, { selected: ["invalid-node"] }),
        false,
        `empty ${s.id}`,
      );
    }
    progress.push({ stage_id: s.id, stars: 3, xp: 300, completed_at: 1 });
  }
  assert.ok(
    earnedBadges(progress, ["2026-11-17", "2026-11-18", "2026-11-19"]).includes(
      "graduate",
    ),
  );
});
test("daily links use São Paulo midnight, retain yesterday and reset after a gap", () => {
  assert.equal(studyDay(new Date("2026-11-19T02:59:59Z")), "2026-11-18");
  assert.equal(studyDay(new Date("2026-11-19T03:00:00Z")), "2026-11-19");
  assert.deepEqual(
    streak(["2026-11-17", "2026-11-18", "2026-11-18"], "2026-11-19"),
    { current: 2, longest: 2, today: false },
  );
  assert.equal(streak(["2026-11-17"], "2026-11-19").current, 0);
  assert.equal(streak(["2026-10-31", "2026-11-01"], "2026-11-01").current, 2);
});
test("badge requirements and redirect validation do not trust invented achievements or destinations", () => {
  assert.deepEqual(earnedBadges([], []), []);
  assert.deepEqual(
    earnedBadges(
      [{ stage_id: STAGES[0].id, stars: 1, xp: 100, completed_at: 0 }],
      [],
    ),
    ["first"],
  );
  assert.equal(safeReturnTo("/?view=learn"), "/?view=learn");
  for (const url of [
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\n//evil.test",
  ])
    assert.equal(safeReturnTo(url), "/");
});
