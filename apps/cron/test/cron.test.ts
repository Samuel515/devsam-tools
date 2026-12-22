import assert from "node:assert/strict";
import { test } from "node:test";
import { describe, nextRuns, parseCron, portable, warnings } from "../src/lib/cron.ts";

const say = (s: string) => describe(parseCron(s));
const next = (s: string, from: string, n = 3, zone = "UTC") => nextRuns(parseCron(s), zone, Date.parse(from), n).map((t) => new Date(t).toISOString().slice(0, 16));

test("reads numbers, names, ranges, steps, lists and shortcuts", () => {
  const c = parseCron("*/20 9-17/4 1,15 JAN-mar fri-SUN");
  assert.deepEqual([c.minute.values, c.hour.values, c.day.values, c.month.values, c.weekday.values], [[0, 20, 40], [9, 13, 17], [1, 15], [1, 2, 3], [0, 5, 6]]);
  assert.deepEqual(parseCron("5/15 * * * 7").minute.values, [5, 20, 35, 50]);
  assert.deepEqual(parseCron("0 0 * * 0,7").weekday.values, [0]);
  assert.equal(parseCron("  @Daily ").hour.values[0], 0);
  assert.deepEqual(parseCron("0 9 * * 1 /usr/bin/backup.sh", true).hour.values, [9]);
});

test("explains what's wrong", () => {
  const bad: [string, RegExp][] = [["60 * * * *", /minute "60".*0 to 59/], ["* * * *", /five parts, and this one has 4/], ["0 0 12 * * MON", /Quartz and Spring/], ["0 0 L * *", /Quartz/], ["0 0 ? * MON", /Quartz/], ["0 0 * * 5#2", /Quartz/], ["0 22-6 * * *", /backwards.*22-23,0-6/], ["*/0 * * * *", /1 or more/], ["a * * * *", /numbers from 0 to 59/], ["0 0 * FOO *", /FEB/], ["1,,2 * * * *", /commas/], ["0 9 * * 1 run.sh now", /Leave out the command/], ["@reboot", /starts/], ["@soon", /shortcut/], ["", /Type a cron/], ["0 0 * * *-3", /range/]];
  for (const [s, re] of bad) assert.throws(() => parseCron(s), re, s);
});

test("plain English", () => {
  const all: [string, string][] = [
    ["* * * * *", "Every minute."],
    ["*/5 * * * *", "Every 5 minutes."],
    ["0 * * * *", "On the hour, every hour."],
    ["15 * * * *", "15 minutes past the hour, every hour."],
    ["0 9 * * *", "At 09:00, every day."],
    ["30 8,18 * * 1-5", "At 08:30 and 18:30, Monday to Friday."],
    ["0 9 * * 1", "At 09:00, on Monday."],
    ["0 10 * * 6,0", "At 10:00, on Saturday and Sunday."],
    ["0 0 1 * *", "At 00:00, on the 1st of the month."],
    ["0 0 1 1 *", "At 00:00, on the 1st of the month, in January."],
    ["*/10 9-17 * * 1-5", "Every 10 minutes, from 09:00 to 17:59, Monday to Friday."],
    ["0 */6 * * *", "At 00:00, 06:00, 12:00 and 18:00, every day."],
    ["0 */2 * * *", "On the hour, every 2nd hour from midnight."],
    ["0 9 13 * 5", "At 09:00, on the 13th of the month, and also on every Friday."],
    ["0 0 1-7 * *", "At 00:00, on the 1st to 7th of the month."],
    ["0 8-18 * * *", "On the hour, at 08:00 to 18:00."],
    ["0 0 */2 * 1", "At 00:00, on every 2nd day of the month, starting on the 1st, but only if it's Monday."],
  ];
  for (const [a, b] of all) assert.equal(say(a), b, a);
});

test("next runs", () => {
  assert.deepEqual(next("0 9 * * 1", "2026-12-22T10:00:00Z"), ["2026-12-28T09:00", "2027-01-04T09:00", "2027-01-11T09:00"]);
  assert.deepEqual(next("*/30 * * * *", "2026-12-22T10:00:00Z"), ["2026-12-22T10:30", "2026-12-22T11:00", "2026-12-22T11:30"]);
  assert.deepEqual(next("0 0 13 * 5", "2026-11-01T00:00:00Z"), ["2026-11-06T00:00", "2026-11-13T00:00", "2026-11-20T00:00"]);
  assert.deepEqual(next("0 0 29 2 *", "2026-12-22T00:00:00Z", 2), ["2028-02-29T00:00", "2032-02-29T00:00"]);
  assert.deepEqual(next("0 0 30 2 *", "2026-12-22T00:00:00Z"), []);
  assert.deepEqual(next("0 9 * * *", "2026-12-22T08:30:00Z", 1, "Africa/Lagos"), ["2026-12-23T08:00"]);
});

test("clock changes", () => {
  // In New York, 02:30 doesn't exist on 8 March 2026, and 01:30 happens twice on 1 November.
  assert.deepEqual(next("30 2 * * *", "2026-03-07T12:00:00Z", 2, "America/New_York"), ["2026-03-09T06:30", "2026-03-10T06:30"]);
  assert.deepEqual(next("30 1 * * *", "2026-11-01T00:00:00Z", 2, "America/New_York"), ["2026-11-01T05:30", "2026-11-02T06:30"]);
  assert.deepEqual(next("30 * * * *", "2026-11-01T05:00:00Z", 3, "America/New_York"), ["2026-11-01T05:30", "2026-11-01T06:30", "2026-11-01T07:30"]);
});

test("warnings", () => {
  assert.match(warnings(parseCron("*/7 * * * *"))[0]!, /shorter than 7/);
  assert.match(warnings(parseCron("0 9 13 * 5"))[0]!, /either/);
  assert.match(warnings(parseCron("0 0 31 * *"))[0]!, /don't have this day/);
  assert.match(warnings(parseCron("* 9 * * *"))[0]!, /60 times/);
  assert.match(warnings(parseCron("0 0 29 2 *"))[0]!, /leap/);
  assert.match(warnings(parseCron("0 0 29 * *"))[0]!, /February.*leap/);
  for (const s of ["0 0 31 12 *", "0 0 31 1,3 *", "0 0 30 2 *"]) assert.deepEqual(warnings(parseCron(s)), [], s);
  for (const s of ["*/15 * * * *", "0 9 * * 1-5", "0 */6 * * *", "* * * * *"]) assert.deepEqual(warnings(parseCron(s)), [], s);
});

test("the copied form works everywhere and means the same", () => {
  const all: [string, string][] = [["5/15 * * * 7", "5-59/15 * * * 0"], ["0 9 * JAN-MAR FRI-SUN", "0 9 * 1-3 0,5,6"], ["*/10 9-17/2 1,15 * 1-5", "*/10 9-17/2 1,15 * 1-5"], ["0 0 * * SUN-SAT", "0 0 * * *"], ["10,20/5 0 1 1 *", "10,20-59/5 0 1 1 *"]];
  for (const [a, b] of all) {
    assert.equal(portable(parseCron(a)), b);
    const x = parseCron(a), y = parseCron(b);
    for (const k of ["minute", "hour", "day", "month", "weekday"] as const) assert.deepEqual(x[k].values, y[k].values, a);
  }
});
