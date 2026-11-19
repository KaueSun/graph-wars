import { test } from "node:test";
import assert from "node:assert/strict";
import {
  localStart,
  localAction,
  localSession,
  localProgress,
} from "../lib/education/local";
import { grade } from "../lib/education/questions";
import type { SessionConfig } from "../lib/education/model";
test("guest persistence retains retries, hints, mastery, scored exams, deadlines and independent identities", () => {
  const map = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => map.set(k, v),
    },
  });
  try {
    const config: SessionConfig = {
      topics: ["degree"],
      difficulty: "beginner",
      count: 1,
      seconds: 0,
      correction: "immediate",
      reveal: "finish",
    };
    const s = localStart("a", config, "degree");
    for (let i = 0; i < 5; i++) localAction("a", s.id, "hint");
    assert.equal(localSession("a", s.id).hints[0], 3);
    assert.equal(
      localAction("a", s.id, "answer", 0, -1).feedback?.correct,
      false,
    );
    assert.equal(localSession("a", s.id).status, "active");
    const r = localAction(
      "a",
      s.id,
      "answer",
      0,
      grade(s.questions[0], null).expected,
    ).session;
    assert.equal(r.score, 100);
    assert.equal(r.answers.length, 2);
    assert.deepEqual(localProgress("a").completed, ["degree"]);
    assert.equal(localProgress("a").history.length, 2);
    assert.equal(localProgress("b").sessions.length, 0);
    assert.equal(localAction("a", s.id, "finish").session.answers.length, 2);
    const exam = localStart("a", { ...config, count: 2, correction: "end" });
    const submitted = localAction("a", exam.id, "answer", 0, -1);
    assert.equal(submitted.feedback, undefined);
    assert.throws(
      () => localAction("a", exam.id, "answer", 0, 0),
      /já enviada/,
    );
    const finished = localAction("a", exam.id, "finish").session;
    assert.equal(finished.score, 0);
    assert.equal(finished.results![1].unanswered, true);
    const timed = localStart("a", { ...config, seconds: 1 });
    const saved = JSON.parse(map.get("a")!);
    saved.sessions[0].deadline = Date.now() - 5000;
    map.set("a", JSON.stringify(saved));
    const expired = localAction("a", timed.id, "answer", 0, 1).session;
    assert.equal(expired.status, "finished");
    assert.equal(expired.answers.length, 0);
    assert.equal(expired.finishedAt, expired.deadline);
  } finally {
    if (previous) Object.defineProperty(globalThis, "localStorage", previous);
    else Reflect.deleteProperty(globalThis, "localStorage");
  }
});
