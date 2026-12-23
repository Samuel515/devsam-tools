import assert from "node:assert/strict";
import { test } from "node:test";
import { blocks, down, expected, extra, fresh, left, main, middle, nameOf, numbers, release, up } from "../src/lib/keys.ts";

test("104 keys, none twice, and rows as wide as each other", () => {
  const codes = expected("full");
  assert.equal(codes.length, 104);
  assert.equal(new Set(codes).size, 104);
  for (const r of main) assert.equal(r.reduce((n, k) => n + (k.w ?? 1) + (k.gap ?? 0), 0), 15);
  assert.ok(middle.every((r) => r.reduce((n, k) => n + (k.w ?? 1) + (k.gap ?? 0), 0) <= 3));
  assert.equal(numbers.length, 6);
  assert.ok(expected("laptop").length < expected("compact").length && blocks.compact.length === 2);
});
test("presses, repeats and the most at once", () => {
  let t = down(fresh(), "KeyA", "a");
  t = down(t, "KeyA", "a", true);
  t = down(t, "KeyS", "s");
  t = up(t, "KeyA", "a");
  t = down(t, "KeyD", "d");
  assert.deepEqual([t.seen, t.held, t.most, t.presses.KeyA], [["KeyA", "KeyS", "KeyD"], ["KeyS", "KeyD"], 2, 1]);
  assert.deepEqual(release(t).held, []);
  assert.equal(left(t, "full").length, 101);
});
test("a key that only reports being let go still counts, and doesn't stay held", () => {
  const t = up(down(fresh(), "KeyA", "a"), "PrintScreen", "PrintScreen");
  assert.ok(t.seen.includes("PrintScreen"));
  assert.deepEqual(t.held, ["KeyA"]);
  assert.equal(t.most, 1);
});
test("keys outside the picture, and phones that send no code", () => {
  const t = down(down(fresh(), "AudioVolumeUp", "x"), "", "Unidentified");
  assert.deepEqual(extra(t, "full"), ["AudioVolumeUp"]);
  assert.equal(nameOf("AudioVolumeUp"), "Audio Volume Up");
  assert.equal(nameOf("Numpad7"), "Number pad 7");
  assert.equal(nameOf("KeyA"), "A");
  assert.deepEqual(extra(down(fresh(), "Numpad1", "1"), "laptop"), ["Numpad1"]);
});
