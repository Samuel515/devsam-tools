// Ages from calendar dates. No clock times or time zones are involved, so a day is always a day.
export type Day = { y: number; m: number; d: number };
/** When people born on 29 February have a birthday in other years. */
export type Leap = "feb28" | "mar1";

const DAY = 86_400_000;
const utc = ({ y, m, d }: Day) => {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d);
  return t.getTime();
};
/** Days since 1 January 1970. */
export const number = (a: Day) => Math.round(utc(a) / DAY);
export const fromNumber = (n: number): Day => {
  const t = new Date(n * DAY);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const daysIn = (y: number, m: number) => (m === 2 ? (isLeap(y) ? 29 : 28) : [4, 6, 9, 11].includes(m) ? 30 : 31);

/** Reads "2001-05-17" from a date box. */
export function parse(text: string): Day | null {
  const m = text.match(/^(\d{4})-(\d\d)-(\d\d)$/);
  if (!m) return null;
  const [y, mo, d] = m.slice(1).map(Number) as [number, number, number];
  return y >= 1 && mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) ? { y, m: mo, d } : null;
}
export const text = ({ y, m, d }: Day) => `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** The same day some months later. In a month without that day it's the last one, or 1 March if that's chosen for 29 February. */
export function addMonths(a: Day, n: number, leap: Leap): Day {
  const at = a.y * 12 + a.m - 1 + n;
  const y = Math.floor(at / 12);
  const m = (at % 12) + 1;
  const last = daysIn(y, m);
  if (a.d <= last) return { y, m, d: a.d };
  return leap === "mar1" && a.m === 2 && m === 2 ? { y, m: 3, d: 1 } : { y, m, d: last };
}

export type Age = { years: number; months: number; days: number; totalMonths: number; totalDays: number };

/** Full years, months and days from `from` to `to`. Null if `to` comes first. */
export function age(from: Day, to: Day, leap: Leap = "feb28"): Age | null {
  const end = number(to);
  const totalDays = end - number(from);
  if (totalDays < 0) return null;
  let total = (to.y - from.y) * 12 + to.m - from.m;
  while (number(addMonths(from, total, leap)) > end) total--;
  return { years: Math.floor(total / 12), months: total % 12, days: end - number(addMonths(from, total, leap)), totalMonths: total, totalDays };
}

/** The next birthday on or after `now`, and the age it brings. */
export function nextBirthday(born: Day, now: Day, leap: Leap = "feb28"): { day: Day; turns: number; away: number } {
  let turns = Math.max(0, now.y - born.y);
  while (number(addMonths(born, turns * 12, leap)) < number(now)) turns++;
  const day = addMonths(born, turns * 12, leap);
  return { day, turns, away: number(day) - number(now) };
}

const DAYS_OLD = [100, 500, 1000, 5000, 7500, 10_000, 12_500, 15_000, 20_000, 25_000, 30_000, 35_000, 40_000];
/** The next few round numbers of days, with their dates. */
export const milestones = (born: Day, now: Day, count = 3) =>
  DAYS_OLD.map((days) => ({ days, day: fromNumber(number(born) + days) }))
    .filter((x) => number(x.day) >= number(now))
    .slice(0, count);
