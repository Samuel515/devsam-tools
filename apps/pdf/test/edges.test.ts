// Run with: npm test -w apps/pdf
import assert from "node:assert/strict";
import { test } from "node:test";
import { findPage, order, type Grey } from "../src/lib/edges.ts";

type Pt = { x: number; y: number };
let seed = 7;
const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const inside = (q: Pt[], x: number, y: number) =>
  q.every((p, i) => {
    const n = q[(i + 1) % 4]!;
    return (n.x - p.x) * (y - p.y) - (n.y - p.y) * (x - p.x) >= 0;
  });

type Scene = { paper?: number; desk?: number; noise?: number; shadow?: number; stripes?: number; text?: boolean };
/** A made-up photo: a page with lines of writing on a desk. */
function photo(q: Pt[], o: Scene = {}, w = 240, h = 320): Grey {
  const { paper = 225, desk = 90, noise = 8, shadow = 0, stripes = 0, text = true } = o;
  const c = { x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 };
  const writing = q.map((p) => ({ x: c.x + (p.x - c.x) * 0.8, y: c.y + (p.y - c.y) * 0.8 }));
  const data = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = desk + (stripes && Math.floor(y / 11) % 2 ? stripes : 0);
      if (inside(q, x, y)) v = text && inside(writing, x, y) && y % 9 < 3 && Math.sin(x * 1.7 + y) > -0.2 ? 60 : paper;
      data[y * w + x] = v * (1 - shadow * (x / w)) + (rand() - 0.5) * 2 * noise;
    }
  return { data, width: w, height: h };
}
const off = (a: Pt[], b: Pt[]) => Math.max(...a.map((p, i) => Math.hypot(p.x - b[i]!.x, p.y - b[i]!.y)));

const pages: Record<string, Pt[]> = {
  straight: [{ x: 40, y: 45 }, { x: 200, y: 45 }, { x: 200, y: 275 }, { x: 40, y: 275 }],
  tilted: [{ x: 60, y: 40 }, { x: 212, y: 66 }, { x: 180, y: 285 }, { x: 25, y: 255 }],
  perspective: [{ x: 75, y: 50 }, { x: 170, y: 55 }, { x: 215, y: 280 }, { x: 25, y: 272 }],
  landscape: [{ x: 20, y: 100 }, { x: 222, y: 92 }, { x: 226, y: 232 }, { x: 16, y: 225 }],
};
const scenes: Record<string, Scene> = {
  "dark desk": {},
  "noisy photo": { noise: 25 },
  "shadow across": { shadow: 0.5 },
  "wood grain": { stripes: 25 },
  "pale desk": { desk: 185 },
  "blank page": { text: false },
  "dark page on a light desk": { paper: 70, desk: 210, text: false },
};

for (const [pn, q] of Object.entries(pages))
  for (const [sn, o] of Object.entries(scenes))
    test(`${pn} page, ${sn}: corners within 5 pixels`, () => {
      const r = findPage(photo(q, o));
      assert.ok(r, "no page found");
      assert.ok(off(q, r) <= 5, `off by ${off(q, r).toFixed(1)}: ${JSON.stringify(r)}`);
    });

test("no page is claimed when there isn't one", () => {
  const w = 240, h = 320;
  assert.equal(findPage({ data: Float32Array.from({ length: w * h }, () => 120 + rand() * 30), width: w, height: h }), null);
  assert.equal(findPage({ data: new Float32Array(w * h).fill(200), width: w, height: h }), null);
});

test("corners come back clockwise from the top left", () => {
  const q = pages.tilted!;
  assert.deepEqual(order([q[2]!, q[0]!, q[3]!, q[1]!]), q);
});
