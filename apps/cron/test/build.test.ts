import assert from "node:assert/strict";
import { test } from "node:test";
import { HOURS, MINUTES, read, START, write, type Setup } from "../src/lib/build.ts";
import { parseCron } from "../src/lib/cron.ts";

test("every choice gives a line that reads back as the same choice", () => {
  const all: Setup[] = [
    ...MINUTES.map((minutes) => ({ ...START, kind: "minutes" as const, minutes })),
    ...HOURS.map((hours) => ({ ...START, kind: "hours" as const, hours, past: 7 })),
    { ...START, kind: "day", time: "23:05" },
    ...[[0], [0, 6], [1, 2, 3, 4, 5], [1, 3, 5], [0, 1, 2]].map((days) => ({ ...START, days })),
    { ...START, kind: "month", date: 31 },
    { ...START, kind: "year", date: 29, month: 2 },
  ];
  for (const s of all) assert.deepEqual(read(parseCron(write(s)), s), s, write(s));
});

test("lines and custom schedules", () => {
  assert.equal(write(START), "0 9 * * 1-5");
  assert.equal(write({ ...START, days: [5, 1, 3] }), "0 9 * * 1,3,5");
  assert.equal(write({ ...START, days: [] }), "0 9 * * *");
  for (const s of ["*/7 * * * *", "0 9 13 * 5", "0 9,17 * * *", "0 0 1 1,7 *", "*/10 9-17 * * *"]) assert.equal(read(parseCron(s), START).kind, "custom", s);
});
