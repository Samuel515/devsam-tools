import assert from "node:assert/strict";
import { test } from "node:test";
import { clock, finish, fresh, leftAt, next, pause, record, resettle, start, START } from "../src/lib/timer.ts";

const MIN = 60_000;

test("four rounds, then a long break", () => {
  let r = fresh("focus", START);
  const seen: string[] = [];
  for (let i = 0; i < 9; i++) {
    seen.push(r.phase);
    r = finish(start(r, 0), START, r.left);
  }
  assert.deepEqual(seen, ["focus", "short", "focus", "short", "focus", "short", "focus", "long", "focus"]);
  assert.equal(r.done, 1);
});

test("follows the clock, and keeps its place while paused", () => {
  const r = start(fresh("focus", START), 1000);
  assert.equal(leftAt(r, 1000 + 10 * MIN), 15 * MIN);
  const p = pause(r, 1000 + 10 * MIN);
  assert.equal(leftAt(p, 1e12), 15 * MIN);
  assert.equal(start(p, 5e9).ends, 5e9 + 15 * MIN);
  assert.equal(leftAt(r, 1e12), 0);
});

test("starts the next part only when asked, and not after a long absence", () => {
  const r = start(fresh("focus", START), 0);
  assert.equal(finish(r, START, 25 * MIN).ends, null);
  const auto = { ...START, auto: true };
  assert.equal(finish(r, auto, 25 * MIN + 500).ends, 30 * MIN + 500);
  assert.equal(finish(r, auto, 90 * MIN).ends, null);
});

test("a skipped session isn't counted", () => {
  const r = next({ ...fresh("focus", START), done: 3 }, START, false);
  assert.deepEqual([r.phase, r.done], ["short", 3]);
});

test("new lengths leave a session that has begun alone", () => {
  const after = { ...START, focus: 50 };
  assert.equal(resettle(fresh("focus", START), after).left, 50 * MIN);
  const paused = { ...fresh("focus", START), left: 1000 };
  assert.equal(resettle(paused, after).left, 1000);
  const going = start(fresh("focus", START), 0);
  assert.equal(resettle(going, after), going);
});

test("clock and log", () => {
  assert.equal(clock(25 * MIN), "25:00");
  assert.equal(clock(1), "00:01");
  assert.equal(clock(0), "00:00");
  assert.equal(clock(120 * MIN), "120:00");
  let log = record([], "2026-12-23", 25);
  log = record(log, "2026-12-23", 25);
  assert.deepEqual(log, [{ date: "2026-12-23", sessions: 2, minutes: 50 }]);
  for (let d = 1; d < 10; d++) log = record(log, `2027-01-0${d}`, 25);
  assert.equal(log.length, 7);
});
