import assert from "node:assert/strict";
import { test } from "node:test";
import { addMonths, age, fromNumber, milestones, nextBirthday, number, parse, text, type Leap } from "../src/lib/age.ts";

const d = (s: string) => parse(s)!;
const show = (a: string, b: string, leap?: Leap) => {
  const r = age(d(a), d(b), leap);
  return r && `${r.years}y ${r.months}m ${r.days}d`;
};

test("whole years, months and days", () => {
  assert.equal(show("2000-05-17", "2026-12-23"), "26y 7m 6d");
  assert.equal(show("2000-05-17", "2026-05-16"), "25y 11m 29d");
  assert.equal(show("2000-05-17", "2026-05-17"), "26y 0m 0d");
  assert.equal(show("2026-12-23", "2026-12-23"), "0y 0m 0d");
  assert.equal(show("2026-12-24", "2026-12-23"), null);
});

test("short months", () => {
  assert.equal(show("2025-01-31", "2025-02-28"), "0y 1m 0d");
  assert.equal(show("2025-01-31", "2025-03-01"), "0y 1m 1d");
  assert.equal(show("2025-01-31", "2025-03-31"), "0y 2m 0d");
  assert.equal(show("2025-01-30", "2025-02-27"), "0y 0m 28d");
});

test("born on 29 February", () => {
  assert.equal(show("2004-02-29", "2025-02-28", "feb28"), "21y 0m 0d");
  assert.equal(show("2004-02-29", "2025-02-28", "mar1"), "20y 11m 30d");
  assert.equal(show("2004-02-29", "2025-03-01", "mar1"), "21y 0m 0d");
  assert.equal(show("2004-02-29", "2024-02-29", "mar1"), "20y 0m 0d");
  assert.equal(text(nextBirthday(d("2004-02-29"), d("2025-02-01"), "mar1").day), "2025-03-01");
  assert.equal(text(nextBirthday(d("2004-02-29"), d("2027-03-01"), "feb28").day), "2028-02-29");
});

test("days never go backwards as time passes", () => {
  for (const leap of ["feb28", "mar1"] as const)
    for (const born of ["2003-12-31", "2004-02-29", "2004-01-30", "1999-08-15"]) {
      let last = -1;
      for (let n = number(d(born)); n < number(d(born)) + 3000; n++) {
        const a = age(d(born), fromNumber(n), leap)!;
        const size = a.totalMonths * 100 + a.days;
        assert.ok(size > last && a.days < 31 && a.months < 12, `${born} ${n}`);
        last = size;
      }
    }
});

test("next birthday", () => {
  assert.deepEqual(nextBirthday(d("2000-05-17"), d("2026-05-17")), { day: d("2026-05-17"), turns: 26, away: 0 });
  assert.deepEqual(nextBirthday(d("2000-05-17"), d("2026-12-23")), { day: d("2027-05-17"), turns: 27, away: 145 });
});

test("dates", () => {
  assert.equal(parse("2025-02-29"), null);
  assert.equal(parse("20250-01-01"), null);
  assert.equal(text(fromNumber(number(d("1900-03-01")) - 1)), "1900-02-28");
  assert.deepEqual(addMonths(d("2025-11-30"), 3, "feb28"), d("2026-02-28"));
  assert.equal(text(milestones(d("2000-01-01"), d("2026-12-23"))[0]!.day), "2027-05-19");
});
