// Run with: npm test -w packages/ui. The parts that need a browser's video decoder aren't covered here.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bitrateFor, fitShortSide, formatTime, GIF_RATES, gifFrames, MAX_GIF_FRAMES, parseTime, shiftAfterRemoving, shortSideFor, timesEvery } from "../src/lib/video.ts";

test("times read back the way they're shown", () => {
  assert.equal(formatTime(5.3), "0:05.3");
  assert.equal(formatTime(59.97), "1:00.0");
  assert.equal(formatTime(3725, 0), "1:02:05");
  assert.equal(formatTime(65.345, 2), "1:05.35");
  for (let t = 0; t < 4000; t += 7.3) assert.ok(Math.abs(parseTime(formatTime(t))! - t) <= 0.051, String(t));
});

test("typed times: minutes, plain seconds and commas work, and nonsense doesn't", () => {
  assert.equal(parseTime("1:05.5"), 65.5);
  assert.equal(parseTime(" 90 "), 90);
  assert.equal(parseTime("2,5"), 2.5);
  assert.equal(parseTime("1:00:00"), 3600);
  for (const t of ["", "abc", "1:", "-5", "1:2:3:4", "1.5:20"]) assert.equal(parseTime(t), null, t);
});

test("sizes are even, keep their shape and never grow", () => {
  assert.deepEqual(fitShortSide(1920, 1080, 720), { width: 1280, height: 720 });
  assert.deepEqual(fitShortSide(1080, 1920, 480), { width: 480, height: 854 });
  assert.deepEqual(fitShortSide(640, 360, 1080), { width: 640, height: 360 });
  assert.deepEqual(fitShortSide(641, 361, null), { width: 642, height: 362 });
});

test("a target size leaves room for sound and the container", () => {
  const video = bitrateFor(10_000_000, 60, 96_000);
  assert.ok(((video + 96_000) * 60) / 8 <= 9_500_000 + 60);
});

test("less room means a smaller picture, never above the limit asked for", () => {
  assert.equal(shortSideFor(20_000_000, 1920, 1080, 30, null), 1080);
  assert.equal(shortSideFor(20_000_000, 1920, 1080, 30, 480), 480);
  assert.ok(shortSideFor(400_000, 1920, 1080, 30, null) < 720);
  assert.equal(shortSideFor(1, 1920, 1080, 30, null), 240);
  assert.equal(shortSideFor(1, 200, 100, 30, null), 100);
});

test("removing a part closes the gap", () => {
  assert.equal(shiftAfterRemoving(1, 2, 5), 1);
  assert.equal(shiftAfterRemoving(3, 2, 5), null);
  assert.equal(shiftAfterRemoving(5, 2, 5), 2);
});

test("evenly spaced times stop before the end and at the limit", () => {
  assert.deepEqual(timesEvery(0, 1, 0.25, 10), [0, 0.25, 0.5, 0.75]);
  assert.equal(timesEvery(0, 100, 0.1, 50).length, 50);
  assert.equal(timesEvery(1, 3, 0.1, 600).length, gifFrames({ start: 1, end: 3, fps: 10 }));
});

test("the longest GIF allowed is allowed wherever it starts", () => {
  for (const fps of GIF_RATES) for (let start = 0; start < 100; start += 0.1) assert.equal(gifFrames({ start, end: start + MAX_GIF_FRAMES / fps, fps }), MAX_GIF_FRAMES, `${fps} from ${start}`);
});
