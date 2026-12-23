import { addDays, instant, offset, wall, type Wall } from "@devsam/ui/lib/zones";
import type { Place } from "./places";

export const HOUR = 3_600_000, HALF = HOUR / 2;
/** Working hours, as whole hours of the day. */
export type Hours = { from: number; to: number };
/** Early and late hours when most people are awake, but not at work. */
export const AWAKE: Hours = { from: 7, to: 22 };

export type Kind = "work" | "awake" | "night";

/** Which part of the day a stretch of time falls in for someone in this zone. */
export function kind(zone: string, at: number, length: number, work: Hours): Kind {
  const w = wall(zone, at);
  const a = w.h * 60 + w.mi, b = a + length / 60_000;
  if (a >= work.from * 60 && b <= work.to * 60) return "work";
  return a >= Math.min(AWAKE.from, work.from) * 60 && b <= Math.max(AWAKE.to, work.to) * 60 ? "awake" : "night";
}

export const midnight = (zone: string, date: Wall) => instant(zone, { ...date, h: 0, mi: 0 });

/** The moments at which each step of the day starts. Days with a clock change have 23 or 25 hours. */
export function steps(zone: string, date: Wall, step = HOUR): number[] {
  const end = midnight(zone, addDays(date, 1));
  const out: number[] = [];
  for (let t = midnight(zone, date); t < end; t += step) out.push(t);
  return out;
}

export type Suggestion = { at: number; work: number; awake: number; night: number };

/** Up to three good start times on this day, best first. Times next to a better one are left out. */
export function suggest(places: Place[], date: Wall, length: number, work: Hours): Suggestion[] {
  const home = places[0];
  if (!home) return [];
  const middle = (work.from + work.to) * 30;
  const scored = steps(home.zone, date, HALF).map((at) => {
    const s = { at, work: 0, awake: 0, night: 0 };
    let far = 0;
    for (const p of places) {
      s[kind(p.zone, at, length, work)]++;
      const w = wall(p.zone, at);
      const from = Math.abs(w.h * 60 + w.mi + length / 120_000 - middle);
      far += Math.min(from, 1440 - from);
    }
    return { ...s, cost: s.night * 1e7 + s.awake * 1e5 + far };
  });
  scored.sort((a, b) => a.cost - b.cost || a.at - b.at);
  const best = scored[0]!;
  const out: Suggestion[] = [];
  for (const { cost: _, ...s } of scored) {
    // Only times that wake no more people than the best one.
    if (out.length === 3 || s.night > best.night) break;
    if (out.every((o) => Math.abs(o.at - s.at) >= HOUR)) out.push(s);
  }
  return out;
}

/** Places whose clocks change within the next two weeks, which moves a weekly meeting. */
export function changes(places: Place[], at: number): { place: Place; minutes: number; date: Wall }[] {
  const out = [];
  for (const place of places) {
    const before = offset(place.zone, at);
    for (let d = 1; d <= 14; d++) {
      const minutes = offset(place.zone, at + d * 24 * HOUR) - before;
      if (!minutes) continue;
      out.push({ place, minutes, date: wall(place.zone, at + d * 24 * HOUR) });
      break;
    }
  }
  return out;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayName = (w: Wall) => DAYS[new Date(Date.UTC(w.y, w.m - 1, w.d)).getUTCDay()]!;
export const dayText = (w: Wall) => `${dayName(w)} ${w.d} ${MONTHS[w.m - 1]}`;
export const same = (a: Wall, b: Wall) => a.d === b.d && a.m === b.m && a.y === b.y;

export function clock(w: Wall, twelve: boolean, compact = false): string {
  const mi = String(w.mi).padStart(2, "0");
  if (!twelve) return compact && !w.mi ? String(w.h) : `${String(w.h).padStart(2, "0")}:${mi}`;
  const h = w.h % 12 || 12, half = w.h < 12 ? "am" : "pm";
  return compact ? `${h}${w.mi ? `:${mi}` : ""}${half[0]}` : `${h}:${mi} ${half}`;
}

/** "Wed 23 Dec, 15:00 to 16:00", with the second day named when the meeting runs past midnight. */
export function range(zone: string, at: number, length: number, twelve: boolean): string {
  const a = wall(zone, at), b = wall(zone, at + length);
  return `${dayText(a)}, ${clock(a, twelve)} to ${clock(b, twelve)}${same(a, b) ? "" : ` (${dayName(b)})`}`;
}

export const summary = (places: Place[], at: number, length: number, twelve: boolean, title = "") =>
  [...(title.trim() ? [title.trim()] : []), ...places.map((p) => `${p.name}: ${range(p.zone, at, length, twelve)}`)].join("\n");
