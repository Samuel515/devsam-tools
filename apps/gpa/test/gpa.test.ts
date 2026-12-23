import assert from "node:assert/strict";
import { test } from "node:test";
import { average, degree, empty, hundredths, isChanged, needed, show, summary, work, type Record_ } from "../src/lib/gpa.ts";

const rec = (sems: [string, string][][], more: Partial<Record_> = {}): Record_ => ({ ...empty(), semesters: sems.map((s, i) => ({ id: `${i}`, name: `S${i + 1}`, courses: s.map(([units, grade], j) => ({ id: `${j}`, name: `C${j}`, units, grade })) })), ...more });

test("reads numbers strictly", () => {
  assert.deepEqual(["3", "1.5", "3,25", " 2 ", "", "-1", "3.123", "a"].map(hundredths), [300, 150, 325, 200, null, null, null, null]);
});
test("GPA and CGPA weigh by units, and F counts", () => {
  const w = work(rec([[["3", "A"], ["2", "B"], ["1", "F"]], [["4", "C"]]]));
  assert.equal(show(average(w.semesters[0]!.sum)!), "3.83"); // 23 / 6
  assert.equal(show(average(w.total)!), "3.50"); // 35 / 10, not the average of 3.83 and 3.00
});
test("US points with plus and minus, and part credits", () => {
  const w = work(rec([[["3", "A-"], ["1.5", "B+"], ["4", "A+"]]], { scale: "us" }));
  assert.equal(w.total.points, 370 * 300 + 330 * 150 + 400 * 400);
  assert.equal(show(average(w.total)!), "3.77");
});
test("an earlier CGPA is carried on, and nonsense isn't", () => {
  assert.equal(show(average(work(rec([[["10", "A"]]], { oldGpa: "3.00", oldUnits: "30" })).total)!), "3.50");
  const bad = work(rec([[["10", "A"]]], { oldGpa: "6", oldUnits: "30" }));
  assert.ok(bad.badBefore);
  assert.equal(bad.total.units, 1000);
});
test("half-filled rows are reported and left out", () => {
  const w = work(rec([[["3", "A"], ["", "B"], ["2", ""]]]));
  assert.deepEqual(w.issues.map((i) => i.why), ["units", "grade"]);
  assert.equal(w.total.units, 300);
});
test("class of degree uses the exact average", () => {
  assert.deepEqual(degree({ points: 450 * 100, units: 100 }), { name: "First Class" });
  // 4.496 shows as 4.50 but is below it.
  assert.deepEqual(degree({ points: 449600, units: 1000 }), { name: "Second Class Upper (2:1)", rounded: "First Class" });
  assert.equal(degree({ points: 239 * 100, units: 100 })!.name, "Third Class");
  assert.equal(degree({ points: 99 * 100, units: 100 })!.name, "Below 1.00");
  assert.equal(degree({ points: 0, units: 0 }), null);
});
test("what's needed for a target is always enough", () => {
  const s = { points: 320 * 6000, units: 6000 };
  const n = needed(s, 350, 4000, 500)!;
  assert.deepEqual(n, { average: 395, how: "yes" });
  assert.ok((s.points + n.average * 4000) / 10000 >= 350);
  assert.equal(needed(s, 450, 2000, 500)!.how, "no");
  assert.equal(needed(s, 200, 1000, 500)!.how, "done");
  assert.equal(needed(s, 200, 0, 500), null);
});
test("changed points are used and noticed", () => {
  const r = rec([[["1", "E"]]], { points: { ng: { E: "0" }, us: {} } });
  assert.equal(average(work(r).total), 0);
  assert.ok(isChanged(r));
  assert.ok(!isChanged(empty()));
  assert.ok(!isChanged({ scale: "ng", points: { ng: { A: "5.0", B: "x" }, us: {} } }));
});
test("summary", () => assert.equal(summary(rec([[["3", "A"]], []])), "S1: GPA 5.00, 3 units\nCGPA: 5.00 (Nigeria, 5.0 scale), 3 units"));
