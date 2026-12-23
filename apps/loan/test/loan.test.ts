import assert from "node:assert/strict";
import { test } from "node:test";
import { byYear, levelPayment, monthOf, plan, rateFor, type Loan } from "../src/lib/loan.ts";

const base: Loan = { amount: 100_000_00, monthly: 6 / 12, months: 360, kind: "reducing", extra: 0 };

test("matches the textbook payment", () => {
  // $100,000 at 6% for 30 years is $599.55 a month.
  assert.equal(plan(base).payment, 599_55);
  // 200,000 at 6.5% for 30 years is 1,264.14.
  assert.equal(plan({ ...base, amount: 200_000_00, monthly: 6.5 / 12 }).payment, 1264_14);
});

test("every plan adds up exactly", () => {
  for (const kind of ["reducing", "flat"] as const)
    for (const amount of [1, 99, 100_01, 5_000_000_00, 1e13])
      for (const monthly of [0, 0.01, 1.5, 4, 30, 100])
        for (const months of [1, 2, 7, 12, 600]) {
          const p = plan({ amount, monthly, months, kind, extra: 0 });
          const at = JSON.stringify({ amount, monthly, months, kind });
          assert.equal(p.rows.reduce((s, r) => s + r.principal, 0), amount, at);
          assert.equal(p.rows.reduce((s, r) => s + r.payment, 0), p.total, at);
          assert.equal(p.rows.at(-1)!.balance, 0, at);
          assert.ok(p.rows.length <= months && p.rows.every((r) => r.balance >= 0 && r.payment >= 0 && r.interest >= 0), at);
        }
});

test("no interest splits the amount evenly", () => {
  const p = plan({ ...base, amount: 1000, monthly: 0, months: 3 });
  assert.deepEqual(p.rows.map((r) => r.payment), [333, 333, 334]);
  assert.equal(p.interest, 0);
});

test("extra payments finish sooner and cost less", () => {
  const p = plan({ ...base, extra: 100_00 });
  assert.ok(p.rows.length < 360 && p.interest < plan(base).interest);
  assert.equal(p.rows.at(-1)!.balance, 0);
  assert.equal(plan({ ...base, extra: 200_000_00 }).rows.length, 1);
});

test("a flat rate charges interest on the full amount", () => {
  // 1,000,000 at 2% a month for 12 months: 240,000 interest, 103,333.33 a month.
  const p = plan({ amount: 1_000_000_00, monthly: 2, months: 12, kind: "flat", extra: 0 });
  assert.equal(p.interest, 240_000_00);
  assert.equal(p.payment, 103_333_33);
  const real = rateFor(1_000_000_00, p.total / 12, 12);
  assert.ok(Math.abs(levelPayment(1_000_000_00, real, 12) - p.total / 12) < 0.01);
  assert.ok(real > 3.4 && real < 3.6, String(real));
  assert.equal(rateFor(1200, 100, 12), 0);
});

test("years and months", () => {
  const y = byYear(plan({ ...base, months: 18 }).rows);
  assert.equal(y.length, 2);
  assert.equal(y[1]!.balance, 0);
  assert.equal(y[0]!.principal + y[1]!.principal, base.amount);
  assert.deepEqual(monthOf("2027-11", 1), { year: 2027, month: 11 });
  assert.deepEqual(monthOf("2027-11", 3), { year: 2028, month: 1 });
  assert.deepEqual(monthOf("2027-01", 12), { year: 2027, month: 12 });
});
