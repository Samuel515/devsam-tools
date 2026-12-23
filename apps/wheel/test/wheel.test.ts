// Run with: npm test -w apps/wheel
import assert from "node:assert/strict";
import { test } from "node:test";
import { colour, label, labelSize, land, pick, readEntries, slicePath, under } from "../src/lib/wheel.ts";

test("entries", () => {
  assert.deepEqual(readEntries(" Ada \r\n\nBola\nAda\n "), ["Ada", "Bola", "Ada"]);
});

test("numbers that would favour the first entries are drawn again", () => {
  const draws = [2 ** 32 - 1, 2 ** 32 - 2, 7];
  // 2^32 % 3 is 1, so only the very last number is refused.
  assert.equal(pick(3, () => draws.shift()!), (2 ** 32 - 2) % 3);
  assert.equal(draws.length, 1);
  assert.equal(pick(1), 0);
});

test("picks are even", () => {
  const seen = Array(7).fill(0);
  for (let i = 0; i < 70_000; i++) seen[pick(7)]++;
  // About 5 standard deviations.
  for (const s of seen) assert.ok(Math.abs(s - 10_000) < 480, String(seen));
});

test("the wheel always stops on the slice that was picked", () => {
  let turn = 0;
  for (const n of [1, 2, 3, 7, 60, 999, 1000])
    for (let k = 0; k < 400; k++) {
      const i = k % n, inside = 0.08 + 0.84 * Math.random();
      const next = land(turn, i, n, inside, 6);
      assert.equal(under(next, n), i);
      assert.ok(next - turn >= 6 * 360 && next - turn < 7 * 360 + 1);
      turn = next;
    }
});

test("neighbours have different colours", () => {
  for (let n = 2; n < 40; n++) for (let i = 0; i < n; i++) assert.notEqual(colour(i, n), colour((i + 1) % n, n), `${i} of ${n}`);
});

test("drawing", () => {
  assert.equal(slicePath(0, 4, 100), "M0 0L0.00 -100.00A100 100 0 0 1 100.00 0.00Z");
  assert.equal(labelSize(4, 200), 17);
  assert.equal(labelSize(1000, 200), 0);
  assert.equal(label("Oluwaseun Adebayo", 17, 100), "Oluwaseun…");
});
