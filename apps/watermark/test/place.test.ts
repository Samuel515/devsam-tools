// Run with: npm test -w apps/watermark
import assert from "node:assert/strict";
import { test } from "node:test";
import { plan, problem, spots, startSettings, turned } from "../src/lib/place.ts";

const photos = [[4000, 3000], [3000, 4000], [1080, 1080], [6000, 800], [300, 2000]] as const;

test("a single mark always stays inside the photo", () => {
  for (const [w, h] of photos) for (const { id } of spots) for (const size of [10, 50, 100]) for (const angle of [0, 30, 45, 90, -20]) for (const ratio of [0.3, 1, 8]) {
    const p = plan(w, h, ratio, { mode: "once", spot: id, size, angle });
    const b = turned(p.width, p.height, angle), { x, y } = p.places[0]!;
    assert.equal(p.places.length, 1);
    assert.ok(x - b.width / 2 >= -0.01 && x + b.width / 2 <= w + 0.01 && y - b.height / 2 >= -0.01 && y + b.height / 2 <= h + 0.01, JSON.stringify({ w, h, id, size, angle, ratio }));
    assert.ok(Math.abs(p.width / p.height - ratio) < 0.001);
  }
});

test("corners go to the right corners", () => {
  const at = (spot: "tl" | "br" | "mc") => plan(1000, 800, 4, { mode: "once", spot, size: 20, angle: 0 }).places[0]!;
  assert.ok(at("tl").x < 200 && at("tl").y < 100);
  assert.ok(at("br").x > 800 && at("br").y > 700);
  assert.deepEqual(at("mc"), { x: 500, y: 400 });
});

test("the mark keeps the same share of small and large photos", () => {
  const share = (w: number) => plan(w, w * 0.75, 5, { mode: "once", spot: "br", size: 30, angle: 0 }).width / w;
  assert.ok(Math.abs(share(800) - share(6000)) < 1e-9);
});

test("repeating covers the photo without overlapping", () => {
  for (const [w, h] of photos) for (const angle of [0, 30]) for (const size of [10, 30, 60]) {
    const p = plan(w, h, 5, { mode: "repeat", spot: "mc", size, angle });
    const b = turned(p.width, p.height, angle), reach = Math.hypot(b.width, b.height) * 1.2 + p.width * 0.35;
    for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]] as const) assert.ok(p.places.some((q) => Math.hypot(q.x - cx, q.y - cy) < reach), `gap at ${cx},${cy} of ${w}x${h}`);
    p.places.forEach((q, i) => p.places.slice(i + 1).forEach((r) => assert.ok(Math.abs(q.x - r.x) >= b.width - 0.01 || Math.abs(q.y - r.y) >= b.height - 0.01)));
  }
});

test("missing text or logo is explained", () => {
  assert.match(problem(startSettings), /text/);
  assert.match(problem({ ...startSettings, kind: "logo" }), /logo/);
  assert.equal(problem({ ...startSettings, text: "© Me" }), "");
});
