import assert from "node:assert/strict";
import { test } from "node:test";
import { EFFECTS, framesOf, isLoop, lengthOf, logoSize, pose, poseAt, type Plan, type Side } from "../src/lib/pose.ts";

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
const plan = (p: Partial<Plan>): Plan => ({ effect: "pop", from: "left", move: 1, hold: 2, leave: false, ...p });

test("every arriving effect starts unseen and ends at rest", () => {
  for (const { value } of EFFECTS.filter((e) => !isLoop(e.value)))
    for (const from of ["left", "right", "top", "bottom"] as Side[]) {
      const a = pose(value, 0, from), b = pose(value, 1, from);
      assert.ok(a.scale < 1e-6 || a.alpha === 0 || a.shown === 0 || Math.hypot(a.x, a.y) >= 1 - 1e-9, `${value} shows at the start`);
      near(b.x, 0); near(b.y, 0); near(b.scale, 1); near(b.turn, 0); near(b.alpha, 1); near(b.shown, 1);
    }
});

test("looping effects end where they began", () => {
  for (const { value } of EFFECTS.filter((e) => isLoop(e.value))) {
    const a = pose(value, 0, "left"), b = pose(value, 1, "left");
    near(a.scale, b.scale);
    near(((b.turn - a.turn) % 1), 0);
  }
});

test("arrives, waits, and leaves only when asked", () => {
  assert.equal(lengthOf(plan({})), 3);
  assert.equal(lengthOf(plan({ leave: true })), 4);
  assert.equal(lengthOf(plan({ effect: "turn" })), 1);
  near(poseAt(plan({}), 2.9).scale, 1);
  near(poseAt(plan({ leave: true, effect: "fade" }), 3.5).alpha, 0.5);
  assert.equal(framesOf(plan({}), 20), 60);
});

test("the logo keeps its shape and fits", () => {
  assert.deepEqual(logoSize({ width: 200, height: 100 }, 400, 400, 50), { w: 200, h: 100 });
  assert.deepEqual(logoSize({ width: 100, height: 200 }, 400, 300, 100), { w: 150, h: 300 });
});
