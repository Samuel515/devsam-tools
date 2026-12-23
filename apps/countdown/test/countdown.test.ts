// Run with: npm test -w apps/countdown
import assert from "node:assert/strict";
import { test } from "node:test";
import { calendar, isShared, left, moment, read, theme, write, type Event } from "../src/lib/countdown.ts";

const event: Event = { title: "Ada & Bola's wedding (Lagos) 100% #1!", date: "2027-04-10", time: "10:00", zone: "Africa/Lagos", theme: "pink", done: "See you there. 🎉" };

test("a link carries everything", () => {
  const link = write(event);
  assert.deepEqual(read(link), event);
  // Only characters that chat apps keep as part of a link.
  assert.match(link, /^#[A-Za-z0-9%=&/:T-]+[a-z]$/);
  assert.ok(isShared(link) && !isShared("#g-privacy") && !isShared(""));
  const everywhere = { ...event, zone: "", title: "", done: "" };
  assert.deepEqual(read(write(everywhere)), everywhere);
});

test("broken and hostile links", () => {
  assert.equal(read("#d=2027-02-30T10:00&t=x"), null);
  assert.equal(read("#d=2027-02-20T10:00&z=Mars/Base"), null);
  assert.equal(read("#t=hello"), null);
  const odd = read(`#d=2027-02-20T10:00&t=${"x".repeat(500)}%0A%E2%80%AEevil&c=javascript:alert(1)&m=%E0%A4%A`)!;
  assert.equal(odd.title, "x".repeat(80));
  assert.equal(odd.theme, theme("").id);
  assert.equal(odd.done, "");
  assert.equal(read("#d=2027-02-20T10:00&t=a%0A%E2%80%AEb")!.title, "a b");
});

test("one moment, or the same clock time everywhere", () => {
  assert.equal(moment(event, "Asia/Tokyo"), Date.UTC(2027, 3, 10, 9));
  assert.equal(moment({ ...event, zone: "" }, "Asia/Tokyo"), Date.UTC(2027, 3, 10, 1));
  assert.equal(moment({ ...event, date: "" }, "Asia/Tokyo"), null);
});

test("time left", () => {
  const t = Date.UTC(2027, 0, 1);
  assert.deepEqual(left(t, t - 90_061_000), { days: 1, hours: 1, minutes: 1, seconds: 1, past: false });
  assert.equal(left(t, t - 1).seconds, 1);
  assert.deepEqual(left(t, t), { days: 0, hours: 0, minutes: 0, seconds: 0, past: true });
  assert.equal(left(t, t + 3 * 86_400_000 + 5).days, 3);
});

test("calendar", () => {
  assert.deepEqual(calendar(event), { start: "20270410T090000Z", end: "20270410T100000Z" });
  assert.deepEqual(calendar({ ...event, zone: "", date: "2026-12-31", time: "23:30" }), { start: "20261231T233000", end: "20270101T003000" });
});
