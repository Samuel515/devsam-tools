// Run with: npm test -w apps/blur
import assert from "node:assert/strict";
import { test } from "node:test";
import { bounds, clampArea, hide, type Area, type Pixels, type Strength, type Style } from "../src/lib/hide.ts";

/** Black and white stripes one pixel wide: the finest detail there is. */
function photo(w = 120, h = 90): Pixels {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) data.set([i % 2 ? 255 : 0, (i % w) * 2, Math.floor(i / w) * 2, 255], i * 4);
  return { data, width: w, height: h };
}
const area = (o: Partial<Area> = {}): Area => ({ id: "a", x: 0.25, y: 0.2, w: 0.5, h: 0.5, style: "solid", shape: "box", ...o });
const at = (p: Pixels, x: number, y: number) => [...p.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)];

for (const style of ["solid", "pixelate", "blur"] as Style[])
  test(`${style}: changes everything inside the area and nothing outside it`, () => {
    for (const shape of ["box", "oval"] as const) for (const strength of [1, 2, 3] as Strength[]) {
      const before = photo(), p = photo(), a = area({ style, shape });
      hide(p, a, strength);
      const b = bounds(a, p.width, p.height);
      let same = 0, inside = 0;
      for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
        const eq = at(p, x, y).join() === at(before, x, y).join();
        const inBox = x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1;
        if (!inBox) assert.ok(eq, `outside changed at ${x},${y}`);
        else if (shape === "box") { inside++; same += eq ? 1 : 0; }
      }
      if (shape === "box") assert.ok(same / inside < 0.02, `${same} of ${inside} unchanged`);
    }
  });

test("solid leaves one flat colour, whatever was underneath", () => {
  const p = photo();
  hide(p, area(), 1, "#ff8000");
  const b = bounds(area(), p.width, p.height);
  for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) assert.deepEqual(at(p, x, y), [255, 128, 0, 255]);
});

test("pixelate and blur remove fine detail at every strength", () => {
  for (const style of ["pixelate", "blur"] as Style[]) for (const strength of [1, 2, 3] as Strength[]) {
    const p = photo(), a = area({ style });
    hide(p, a, strength);
    const b = bounds(a, p.width, p.height);
    let jump = 0, n = 0;
    for (let y = b.y0; y < b.y1; y++) for (let x = b.x0 + 1; x < b.x1; x++) { jump += Math.abs(at(p, x, y)[0]! - at(p, x - 1, y)[0]!); n++; }
    // The stripes jumped by 255 at every pixel, so at least 95% of that is gone.
    assert.ok(jump / n < 255 * 0.05, `${style} ${strength}: ${jump / n}`);
  }
});

test("stronger means fewer blocks", () => {
  const count = (s: Strength) => { const p = photo(); hide(p, area({ style: "pixelate" }), s); const b = bounds(area(), 120, 90); const seen = new Set<string>(); for (let y = b.y0; y < b.y1; y++) for (let x = b.x0; x < b.x1; x++) seen.add(at(p, x, y).join()); return seen.size; };
  assert.ok(count(1) > count(2) && count(2) > count(3));
});

test("areas stay inside the photo", () => {
  assert.deepEqual(clampArea({ x: -0.2, y: 0.9, w: 0.5, h: 0.5 }), { x: 0, y: 0.5, w: 0.5, h: 0.5 });
  const p = photo(7, 5);
  for (const style of ["solid", "pixelate", "blur"] as Style[]) hide(p, area({ x: 0.99, y: 0.99, w: 0.01, h: 0.01, style }), 1);
});
