import assert from "node:assert/strict";
import { test } from "node:test";
import { firstPart, LONGEST, thin } from "../src/lib/plan.ts";

const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

test("dropping frames keeps the length and the first frame", () => {
  const times = [40, 50, 60, 70, 80];
  assert.deepEqual(thin(times, 2), [{ frame: 0, ms: 90 }, { frame: 2, ms: 130 }, { frame: 4, ms: 80 }]);
  for (const n of [1, 2, 3, 4]) assert.equal(sum(thin(times, n).map((k) => k.ms)), 300);
});

test("long animations stop at the limit, and short ones aren't touched", () => {
  assert.deepEqual(firstPart([100, 200]), [100, 200]);
  const long = sum(firstPart(Array(400).fill(33)));
  assert.ok(long <= LONGEST && long > LONGEST - 33, String(long));
  assert.deepEqual(firstPart([2]), [8]);
  assert.deepEqual(firstPart([60_000]), [LONGEST]);
});
