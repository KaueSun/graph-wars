import { test } from "node:test";
import assert from "node:assert/strict";
import { MusicEngine } from "../components/MusicEngine";
test("Music transport does not duplicate loops and stops scheduling after pause/dispose", (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  let notes = 0,
    stops = 0;
  const targets: number[] = [];
  const parameter = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
    setTargetAtTime(value: number) {
      targets.push(value);
    },
  });
  const node = () => ({ connect() {}, disconnect() {} });
  const audio = {
    currentTime: 0,
    destination: {},
    createGain: () => ({ ...node(), gain: parameter() }),
    createBiquadFilter: () => ({
      ...node(),
      type: "lowpass",
      frequency: parameter(),
    }),
    createOscillator: () => ({
      ...node(),
      type: "sine",
      frequency: parameter(),
      onended: null,
      start() {
        notes++;
      },
      stop() {
        stops++;
      },
    }),
  };
  const engine = new MusicEngine(audio as unknown as AudioContext);
  engine.start("nexus", 0.35);
  assert.ok(notes > 0);
  const first = notes;
  engine.start("nexus", 0.5);
  assert.equal(notes, first, "Changing volume must not restart the phrase");
  for (const at of [.5, 1, 1.5]) {
    audio.currentTime = at;
    t.mock.timers.tick(80);
  }
  assert.ok(notes > first);
  const paused = notes,
    scheduledStops = stops;
  engine.stop();
  assert.ok(
    stops > scheduledStops,
    "Pause stops pending voices as well as the timer",
  );
  audio.currentTime = 3;
  t.mock.timers.tick(1000);
  assert.equal(notes, paused);
  engine.start("colors", 0.2);
  assert.ok(notes > paused);
  engine.dispose();
  const disposed = notes;
  audio.currentTime = 6;
  t.mock.timers.tick(1000);
  assert.equal(notes, disposed);
  assert.ok(targets.includes(0));
});
