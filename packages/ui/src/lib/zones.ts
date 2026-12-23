// Clock times in different time zones, worked out from the browser's own time zone data.

/** A date and time as a clock on the wall shows it. */
export type Wall = { y: number; m: number; d: number; h: number; mi: number };

const formats = new Map<string, Intl.DateTimeFormat>();
function format(zone: string) {
  let f = formats.get(zone);
  if (!f) formats.set(zone, (f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })));
  return f;
}

export function isZone(zone: string): boolean {
  try {
    format(zone);
    return true;
  } catch {
    return false;
  }
}

/** What clocks in a zone show at a moment (milliseconds since 1970, UTC). */
export function wall(zone: string, at: number): Wall {
  const p = Object.fromEntries(format(zone).formatToParts(at).map((x) => [x.type, Number(x.value)]));
  return { y: p.year!, m: p.month!, d: p.day!, h: p.hour!, mi: p.minute! };
}

const asUtc = (w: Wall) => Date.UTC(w.y, w.m - 1, w.d, w.h, w.mi);

/** Minutes ahead of UTC. */
export const offset = (zone: string, at: number) => Math.round((asUtc(wall(zone, at)) - Math.floor(at / 60_000) * 60_000) / 60_000);

const DAY = 86_400_000;
/**
 * The moment a clock in the zone shows this time. When clocks go back and the time comes twice, it's the first one.
 * When clocks go forward and the time is skipped, it's as much later as the clocks moved.
 */
export function instant(zone: string, w: Wall): number {
  const guess = asUtc(w);
  const before = guess - offset(zone, guess - DAY) * 60_000;
  const after = guess - offset(zone, guess + DAY) * 60_000;
  const right = [before, after].filter((t) => asUtc(wall(zone, t)) === guess);
  return right.length ? Math.min(...right) : before;
}

/** The date `days` later. */
export function addDays(w: Wall, days: number): Wall {
  const t = new Date(Date.UTC(w.y, w.m - 1, w.d + days));
  return { ...w, y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

const two = (n: number) => String(n).padStart(2, "0");
/** "2027-01-31", as date boxes use it. */
export const dateText = (w: Wall) => `${String(w.y).padStart(4, "0")}-${two(w.m)}-${two(w.d)}`;
export const timeText = (w: Wall) => `${two(w.h)}:${two(w.mi)}`;

/** Reads "2027-01-31" and "09:30". Null for a date that doesn't exist. */
export function readWall(date: string, time = "00:00"): Wall | null {
  const m = `${date}T${time}`.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const t = new Date(Date.UTC(y, mo - 1, d));
  if (y < 1900 || h > 23 || mi > 59 || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;
  return { y, m: mo, d, h, mi };
}

/** "America/Argentina/Buenos_Aires" to "Buenos Aires". */
export const zoneCity = (zone: string) => (zone.split("/").at(-1) ?? zone).replaceAll("_", " ");

/** This device's zone. */
export const ownZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/** "UTC+5:30" */
export function offsetText(minutes: number): string {
  if (!minutes) return "UTC";
  const a = Math.abs(minutes);
  return `UTC${minutes < 0 ? "-" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${two(a % 60)}` : ""}`;
}
