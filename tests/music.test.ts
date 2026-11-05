import { test } from "node:test";
import assert from "node:assert/strict";
import { TRACKS, scoreStep, validTrack } from "../lib/music";
test("Instrumental scores stay bounded, loop predictably and have distinct melodies", () => {
  const signatures = new Set<string>();
  for (const track of TRACKS) {
    const notes = [];
    for (let step = 0; step < 1024; step++) {
      const result = scoreStep(track.id, step);
      assert.ok(
        Number.isFinite(result.midi) && result.midi >= 48 && result.midi <= 90,
      );
      assert.ok(result.chord.every((n) => Number.isFinite(n)));
      assert.deepEqual(result, scoreStep(track.id, step + 512));
      notes.push(result.midi);
    }
    assert.ok(new Set(notes).size >= 4);
    signatures.add(notes.join(","));
  }
  assert.equal(signatures.size, 3);
  assert.ok(validTrack("nexus"));
  assert.equal(validTrack("unknown"), false);
});
