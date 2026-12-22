import assert from "node:assert/strict";
import { test } from "node:test";
import { cellBox, layoutsFor, MAX_PHOTOS } from "../src/lib/layouts.ts";

test("every layout has one place for each photo, fills the picture and never overlaps", () => {
  for (let n = 1; n <= MAX_PHOTOS; n++) {
    const all = layoutsFor(n);
    assert.ok(all.length, String(n));
    assert.equal(new Set(all.map((l) => JSON.stringify(l))).size, all.length, `${n}: two layouts are the same`);
    for (const l of all) {
      assert.equal(l.length, n);
      assert.ok(Math.abs(l.reduce((a, c) => a + c.w * c.h, 0) - 1) < 1e-9);
      l.forEach((a, i) => l.slice(i + 1).forEach((b) => assert.ok(a.x + a.w <= b.x + 1e-9 || b.x + b.w <= a.x + 1e-9 || a.y + a.h <= b.y + 1e-9 || b.y + b.h <= a.y + 1e-9)));
    }
  }
});

test("the gap is the same inside and outside", () => {
  const [a, b] = layoutsFor(2)[0]!.map((c) => cellBox(c, 1000, 500, 20));
  assert.deepEqual([a!.x, a!.y, b!.x - (a!.x + a!.w), 1000 - (b!.x + b!.w), 500 - (a!.y + a!.h)].map(Math.round), [20, 20, 20, 20, 20]);
});
