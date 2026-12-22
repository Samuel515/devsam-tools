import assert from "node:assert/strict";
import { test } from "node:test";
import { dragView, START_VIEW, visible } from "../src/lib/frame.ts";

test("photos fill their frame, and dragging stops at the photo's edge", () => {
  const photo = { width: 400, height: 200 }, cell = { w: 100, h: 100 };
  assert.deepEqual(visible(photo, cell, START_VIEW), { x: 100, y: 0, w: 200, h: 200 });
  assert.deepEqual(visible(photo, cell, { zoom: 2, x: 1, y: 1 }), { x: 300, y: 100, w: 100, h: 100 });
  const v = dragView(photo, cell, START_VIEW, 25, 40);
  assert.deepEqual(v, { zoom: 1, x: -0.5, y: 0 }); // 25 cell pixels are 50 of the photo's
  assert.equal(dragView(photo, cell, v, 500, 0).x, -1);
});
