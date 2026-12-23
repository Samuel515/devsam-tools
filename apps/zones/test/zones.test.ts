// Run with: npm test -w apps/zones
import assert from "node:assert/strict";
import { test } from "node:test";
import { isZone, readWall } from "@devsam/ui/lib/zones";
import { placeOf, search } from "../src/lib/places.ts";
import { changes, clock, HOUR, kind, range, steps, suggest, summary } from "../src/lib/plan.ts";

const p = (q: string) => search(q)[0]!;
const day = (d: string) => readWall(d)!;
const nine = { from: 9, to: 17 };

test("places people search for", () => {
  for (const [q, zone] of [["abuja", "Africa/Lagos"], ["Nigeria", "Africa/Lagos"], ["san francisco", "America/Los_Angeles"], ["mumbai", "Asia/Calcutta"], ["Sao Paulo", "America/Sao_Paulo"], ["bogotá", "America/Bogota"], ["uk", "Europe/London"], ["est", "America/New_York"], ["gmt", "UTC"], ["new york", "America/New_York"], ["Beijing", "Asia/Shanghai"], ["kyiv", "Europe/Kiev"], ["guam", "Pacific/Guam"], ["ivory", "Africa/Abidjan"]] as const) assert.equal(p(q)?.zone, zone, q);
  assert.deepEqual(search("zzz"), []);
  assert.deepEqual(search(" - "), []);
  // Every zone in the list is a real one, and no city is in it twice.
  const all = [..."abcdefghijklmnopqrstuvwxyz"].flatMap((c) => search(c, 2000));
  assert.ok(new Set(all.map((x) => x.zone)).size > 380);
  assert.ok(all.every((x) => isZone(x.zone)));
  for (const c of ["Africa/Lagos", "Asia/Kolkata", "Asia/Calcutta", "Europe/Kyiv"]) assert.notEqual(placeOf(c).country, c.split("/")[0], c);
  assert.equal(placeOf("Asia/Kolkata").name, "Mumbai");
});

test("parts of the day", () => {
  const at = (h: string) => Date.parse(`2026-12-23T${h}Z`);
  assert.equal(kind("UTC", at("09:00"), HOUR, nine), "work");
  assert.equal(kind("UTC", at("16:30"), HOUR, nine), "awake");
  assert.equal(kind("UTC", at("21:30"), HOUR, nine), "night");
  assert.equal(kind("UTC", at("06:59"), HOUR, nine), "night");
  assert.equal(kind("UTC", at("23:30"), HOUR, nine), "night");
});

test("days with a clock change", () => {
  assert.equal(steps("America/New_York", day("2026-03-08")).length, 23);
  assert.equal(steps("America/New_York", day("2026-11-01")).length, 25);
  assert.equal(steps("Africa/Lagos", day("2026-11-01")).length, 24);
  // Cairo's clocks change at midnight, so this day starts at 01:00.
  assert.equal(steps("Africa/Cairo", day("2026-04-24")).length, 23);
});

test("suggestions", () => {
  const list = [p("lagos"), p("london"), p("new york")];
  const s = suggest(list, day("2026-12-23"), HOUR, nine);
  // New York opens at 15:00 in Lagos, and London closes at 18:00 there; Lagos itself at 17:00.
  assert.deepEqual([s[0]!.work, s[0]!.night], [3, 0]);
  assert.ok(["15:00", "15:30", "16:00"].includes(range("Africa/Lagos", s[0]!.at, HOUR, false).slice(12, 17)));
  // No hour suits everyone here, but nobody has to be up at night.
  const far = suggest([p("lagos"), p("tokyo")], day("2026-12-23"), HOUR, nine);
  assert.equal(far[0]!.night, 0);
  // Someone is always up early or late with these three.
  assert.ok(suggest([p("los angeles"), p("lagos"), p("tokyo")], day("2026-12-23"), HOUR, nine)[0]!.night >= 1);
  assert.deepEqual(suggest([], day("2026-12-23"), HOUR, nine), []);
});

test("text", () => {
  const at = Date.parse("2026-12-23T22:30Z");
  assert.equal(range("Africa/Lagos", at, HOUR, false), "Wed 23 Dec, 23:30 to 00:30 (Thu)");
  assert.equal(range("Asia/Calcutta", at, HOUR, true), "Thu 24 Dec, 4:00 am to 5:00 am");
  assert.equal(clock({ y: 1, m: 1, d: 1, h: 0, mi: 0 }, true), "12:00 am");
  assert.equal(clock({ y: 1, m: 1, d: 1, h: 15, mi: 30 }, true, true), "3:30p");
  assert.equal(summary([p("lagos"), p("tokyo")], at, HOUR, false, " Call "), "Call\nLagos: Wed 23 Dec, 23:30 to 00:30 (Thu)\nTokyo: Thu 24 Dec, 07:30 to 08:30");
});

test("clocks that change soon", () => {
  const c = changes([p("lagos"), p("new york"), p("london")], Date.parse("2026-03-04T15:00Z"));
  assert.deepEqual(c.map((x) => [x.place.name, x.minutes, x.date.d]), [["New York", 60, 8]]);
});
