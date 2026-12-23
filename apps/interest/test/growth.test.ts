import assert from "node:assert/strict";
import { test } from "node:test";
import { depositFor, grow, today, yearly, type Plan } from "../src/lib/growth.ts";

const base: Plan = { start: 1000, deposit: 0, every: "month", when: "end", rate: 5, times: 1, years: 10 };
const near = (a: number, b: number, by = 0.005) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);
const end = (p: Partial<Plan>) => grow({ ...base, ...p }).at(-1)!;

test("a single amount follows the formula", () => {
  near(end({}).balance, 1628.89);
  near(end({ times: 12 }).balance, 1647.01);
  near(end({ times: 365 }).balance, 1000 * (1 + 0.05 / 365) ** 3650);
});

test("deposits follow the formula, at the end or the start of the month", () => {
  const i = 0.06 / 12;
  const s = ((1 + i) ** 240 - 1) / i;
  near(end({ start: 0, deposit: 100, rate: 6, times: 12, years: 20 }).balance, 100 * s, 0.01);
  near(end({ start: 0, deposit: 100, rate: 6, times: 12, years: 20, when: "start" }).balance, 100 * s * (1 + i), 0.01);
});

test("yearly deposits with yearly interest", () => {
  near(end({ start: 0, deposit: 100, every: "year", years: 3 }).balance, 100 * (1.05 ** 2 + 1.05 + 1));
  near(end({ start: 0, deposit: 100, every: "year", years: 3, when: "start" }).balance, 100 * (1.05 ** 3 + 1.05 ** 2 + 1.05));
});

test("what's paid in and the interest add up", () => {
  const rows = grow({ ...base, deposit: 50, times: 4 });
  assert.equal(rows.length, 11);
  for (const r of rows) near(r.paid + r.interest, r.balance, 1e-6);
  assert.equal(rows.at(-1)!.paid, 1000 + 50 * 120);
  assert.equal(end({ rate: 0, deposit: 50 }).interest, 0);
});

test("finds the deposit for a target", () => {
  for (const every of ["month", "year"] as const)
    for (const when of ["start", "end"] as const) {
      const p = { ...base, every, when, rate: 7, times: 12 };
      near(grow({ ...p, deposit: depositFor(50_000, p) }).at(-1)!.balance, 50_000, 0.01);
    }
  assert.equal(depositFor(1200, base), 0);
  near(depositFor(13_000, { ...base, rate: 0 }), 100);
});

test("yearly rate and today's money", () => {
  near(yearly(12, 12), 12.6825, 0.0001);
  near(yearly(12, 1), 12, 1e-9);
  near(today(1102.5, 5, 2), 1000);
});
