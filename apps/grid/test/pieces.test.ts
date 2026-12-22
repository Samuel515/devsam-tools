import assert from "node:assert/strict";
import { test } from "node:test";
import { plan, WIDTH, type Shape } from "../src/lib/pieces.ts";

test("on the profile, the shown parts meet exactly for every shape", () => {
  for (const shape of ["3:4", "4:5", "1:1"] as Shape[]) {
    const c = plan("profile", shape, 3, 3);
    assert.ok(Math.abs(c.shown.w / c.pieceHeight - 3 / 4) < 1e-9);
    for (const row of [0, 3, 6])
      for (const i of [0, 1]) {
        const end = c.pieces[row + i]!.x + c.shown.x + c.shown.w, next = c.pieces[row + i + 1]!.x + c.shown.x;
        assert.ok(Math.abs(end - next) <= 0.5, `${shape}: ${end} and ${next}`);
      }
    assert.equal(c.pieces[2]!.x + WIDTH, c.width);
    assert.equal(c.pieces[8]!.y + c.pieceHeight, c.height);
  }
});

test("sizes", () => {
  assert.deepEqual([plan("profile", "3:4", 3, 2).width, plan("profile", "3:4", 3, 2).height], [3240, 2880]);
  assert.equal(plan("profile", "1:1", 3, 1).width, 1080 + 2 * 810);
  assert.deepEqual([plan("carousel", "1:1", 4, 9).width, plan("carousel", "1:1", 4, 9).height], [4320, 1080]);
});

test("the bottom right is posted first, and a carousel goes left to right", () => {
  assert.deepEqual(plan("profile", "4:5", 3, 2).pieces.map((p) => p.order), [6, 5, 4, 3, 2, 1]);
  assert.deepEqual(plan("carousel", "4:5", 3, 1).pieces.map((p) => p.order), [1, 2, 3]);
});
