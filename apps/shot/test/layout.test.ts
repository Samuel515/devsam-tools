import assert from "node:assert/strict";
import { test } from "node:test";
import { layout, LONGEST, type Frame, type Ratio } from "../src/lib/layout.ts";

const frames: Frame[] = ["none", "window-light", "browser-dark", "phone"];
const near = (a: number, b: number, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("the screenshot keeps its shape and stays in the middle", () => {
  for (const f of frames)
    for (const r of ["auto", "1:1", "16:9", "9:16"] as Ratio[]) {
      const l = layout({ width: 1200, height: 800 }, f, 8, 3, r);
      near(l.screen.w / l.screen.h, 1.5, 1e-9);
      near(l.frame.x, l.width - l.frame.x - l.frame.w);
      near(l.frame.y, l.height - l.frame.y - l.frame.h);
      assert.ok(l.screen.x >= l.frame.x && l.screen.y >= l.frame.y);
    }
});

test("ratios are exact, and nothing is resized without a reason", () => {
  const l = layout({ width: 1000, height: 500 }, "none", 0, 0, "1:1");
  assert.deepEqual([l.width, l.height, l.screen.w], [1000, 1000, 1000]);
  assert.deepEqual([layout({ width: 640, height: 480 }, "none", 0, 0, "auto").width], [640]);
});

test("huge and long screenshots stay under the limit", () => {
  for (const s of [{ width: 5000, height: 3000 }, { width: 900, height: 14000 }])
    for (const f of frames) {
      const l = layout(s, f, 20, 3, "auto");
      assert.ok(Math.max(l.width, l.height) <= LONGEST, `${f}: ${l.width}×${l.height}`);
    }
});
