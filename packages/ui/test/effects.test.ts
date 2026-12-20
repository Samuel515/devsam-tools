// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { createGate, createJobs } from "../src/lib/celebrate.ts";
import { step, type Body } from "../src/lib/stickers.ts";

const body = (o: Partial<Body>): Body => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, size: 40, held: false, ...o });

test("the celebration gate lets each job through once", () => {
  const gate = createGate();
  assert.equal(gate("job-1"), true);
  assert.equal(gate("job-1"), false);
  assert.equal(gate("job-2"), true);
});

test("a flung sticker stays inside the box", () => {
  const b = body({ x: 100, y: 100, vx: 60, vy: -45 });
  for (let i = 0; i < 500; i++) {
    step([b], 400, 300, []);
    assert.ok(b.x >= 0 && b.x <= 400 - b.size, `x ${b.x}`);
    assert.ok(b.y >= 0 && b.y <= 300 - b.size, `y ${b.y}`);
  }
});

test("a sticker bounces off a protected area instead of covering it", () => {
  const area = { x: 200, y: 0, w: 100, h: 300 };
  const b = body({ x: 100, y: 100, vx: 30 });
  for (let i = 0; i < 200; i++) {
    step([b], 600, 300, [area]);
    const overlaps = b.x + b.size > area.x && b.x < area.x + area.w && b.y + b.size > area.y && b.y < area.y + area.h;
    assert.ok(!overlaps, `overlaps at step ${i}: x ${b.x}`);
  }
});

test("a held sticker does not move", () => {
  const b = body({ x: 50, y: 60, vx: 20, vy: 20, held: true });
  step([b], 400, 300, []);
  assert.deepEqual([b.x, b.y], [50, 60]);
});

test("a sticker slows down by itself", () => {
  const b = body({ x: 10, y: 10, vx: 5, vy: 0 });
  for (let i = 0; i < 300; i++) step([b], 4000, 300, []);
  assert.ok(Math.abs(b.vx) < 0.1, `vx ${b.vx}`);
});

test("one job celebrates once, however many downloads it has", () => {
  const jobs = createJobs();
  assert.equal(jobs.finish(), true);
  assert.equal(jobs.finish(), false); // the same file again
  assert.equal(jobs.finish(), false); // "Download all" after single downloads
  jobs.next(); // new files or new settings
  assert.equal(jobs.finish(), true);
});
