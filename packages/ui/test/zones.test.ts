import assert from "node:assert/strict";
import { test } from "node:test";
import { ics, icsUtc } from "../src/lib/ics.ts";
import { addDays, dateText, instant, isZone, offset, offsetText, readWall, timeText, wall, zoneCity } from "../src/lib/zones.ts";

const at = (zone: string, date: string, time: string) => new Date(instant(zone, readWall(date, time)!)).toISOString().slice(0, 16);

test("clock times become the right moments", () => {
  assert.equal(at("Africa/Lagos", "2026-12-23", "15:00"), "2026-12-23T14:00");
  assert.equal(at("America/New_York", "2026-07-01", "09:00"), "2026-07-01T13:00");
  assert.equal(at("America/New_York", "2026-12-01", "09:00"), "2026-12-01T14:00");
  assert.equal(at("Asia/Kathmandu", "2026-06-01", "00:00"), "2026-05-31T18:15");
  assert.equal(at("Pacific/Kiritimati", "2027-01-01", "00:00"), "2026-12-31T10:00");
  assert.equal(at("Pacific/Pago_Pago", "2027-01-01", "00:00"), "2027-01-01T11:00");
});

test("clock changes", () => {
  // Skipped: New York goes from 02:00 to 03:00 on 8 March 2026.
  assert.equal(at("America/New_York", "2026-03-08", "02:30"), "2026-03-08T07:30");
  assert.equal(timeText(wall("America/New_York", Date.parse("2026-03-08T07:30Z"))), "03:30");
  assert.equal(at("America/New_York", "2026-03-08", "03:00"), "2026-03-08T07:00");
  // Twice: London goes from 02:00 back to 01:00 on 25 October 2026.
  assert.equal(at("Europe/London", "2026-10-25", "01:30"), "2026-10-25T00:30");
  assert.equal(at("Europe/London", "2026-10-25", "02:00"), "2026-10-25T02:00");
  // Lord Howe Island moves by half an hour.
  assert.equal(offset("Australia/Lord_Howe", Date.parse("2026-07-01")), 630);
  assert.equal(offset("Australia/Lord_Howe", Date.parse("2026-12-01")), 660);
});

test("every zone and hour of two years survives a round trip", () => {
  for (const zone of ["Africa/Casablanca", "America/Havana", "America/St_Johns", "Asia/Tehran", "Australia/Lord_Howe", "Europe/London", "America/Santiago"])
    for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += 3_600_000) {
      const w = wall(zone, t);
      const back = instant(zone, w);
      // The second of two equal clock times gives the first.
      assert.ok(back === t || (back < t && t - back <= 3_600_000 && timeText(wall(zone, back)) === timeText(w)), `${zone} ${new Date(t).toISOString()}`);
    }
});

test("dates and names", () => {
  assert.equal(readWall("2026-02-29"), null);
  assert.equal(readWall("2026-1-1"), null);
  assert.equal(readWall("2026-01-01", "24:00"), null);
  assert.equal(dateText(addDays(readWall("2026-12-31")!, 1)), "2027-01-01");
  assert.equal(zoneCity("America/Argentina/Buenos_Aires"), "Buenos Aires");
  assert.equal(offsetText(-210), "UTC-3:30");
  assert.equal(offsetText(0), "UTC");
  assert.ok(isZone("Africa/Lagos") && !isZone("Mars/Base"));
});

test("calendar files", () => {
  const text = ics({ title: "Launch, day; one \\ é" + "ọ".repeat(60), start: icsUtc(Date.UTC(2027, 0, 31, 9)), end: "20270131T100000", notes: "a\nb" }, 0, "x");
  assert.match(text, /\r\nDTSTART:20270131T090000Z\r\nDTEND:20270131T100000\r\n/);
  assert.match(text, /SUMMARY:Launch\\, day\\; one \\\\ é/);
  assert.match(text, /DESCRIPTION:a\\nb\r\n/);
  for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75);
  assert.ok(text.replace(/\r\n /g, "").includes("ọ".repeat(60)));
});
