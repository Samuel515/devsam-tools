// Standard five-field cron, as in crontab on Linux and macOS.
import { short } from "./build.ts";

export type Field = { /** Allowed values, in order. */ values: number[]; /** Starts with *, which matters for the two day fields. */ star: boolean; text: string };
export type Cron = { minute: Field; hour: Field; day: Field; month: Field; weekday: Field };
type Key = keyof Cron;

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const FIELDS: { key: Key; name: string; min: number; max: number; words?: string[]; first?: number }[] = [
  { key: "minute", name: "minute", min: 0, max: 59 },
  { key: "hour", name: "hour", min: 0, max: 23 },
  { key: "day", name: "day of the month", min: 1, max: 31 },
  { key: "month", name: "month", min: 1, max: 12, words: MONTHS, first: 1 },
  // 7 is Sunday too.
  { key: "weekday", name: "day of the week", min: 0, max: 7, words: DAYS, first: 0 },
];
const SHORT: Record<string, string> = { "@yearly": "0 0 1 1 *", "@annually": "0 0 1 1 *", "@monthly": "0 0 1 * *", "@weekly": "0 0 * * 0", "@daily": "0 0 * * *", "@midnight": "0 0 * * *", "@hourly": "0 * * * *" };

function parseField(text: string, f: (typeof FIELDS)[number]): Field {
  const fail = (why: string): never => {
    throw new Error(`The ${f.name} "${text}" isn't valid. ${why}`);
  };
  if (/[LW#?]/i.test(text.replace(/[a-z]{3,}/gi, ""))) fail("L, W, # and ? only work in Quartz and a few other systems, not in standard cron.");
  const one = (s: string): number => {
    if (/^\d{1,2}$/.test(s)) {
      const n = Number(s);
      return n >= f.min && n <= f.max ? n : fail(`Use a number from ${f.min} to ${f.max}.`);
    }
    const i = f.words && /^[a-z]{3}$/i.test(s) ? f.words.findIndex((w) => w.slice(0, 3).toLowerCase() === s.toLowerCase()) : -1;
    if (i < 0) fail(f.words ? `Use a number from ${f.min} to ${f.max}, or a name such as ${f.words[1]!.slice(0, 3).toUpperCase()}.` : `Use numbers from ${f.min} to ${f.max}, or *.`);
    return i + f.first!;
  };
  const on = new Set<number>();
  for (const part of text.split(",")) {
    const m = /^([^/-]+)(?:-([^/-]+))?(?:\/([^/-]+))?$/.exec(part);
    if (!m) fail("Check the commas, dashes and slashes.");
    const [, a, b, s] = m! as unknown as [string, string, string | undefined, string | undefined];
    if (s !== undefined && !/^[1-9]\d*$/.test(s)) fail("The number after / must be 1 or more.");
    const step = Number(s ?? 1);
    let from = f.min, to = f.max;
    if (a === "*") {
      if (b !== undefined) fail("* can't be part of a range.");
      if (f.key === "weekday") to = 6;
    } else {
      from = one(a);
      // "5/15" isn't in the standard, but most systems read it as "from 5 to the end".
      to = b !== undefined ? one(b) : s !== undefined ? (f.key === "weekday" ? 6 : f.max) : from;
      // FRI-SUN is common, and works because Sunday is also 7.
      if (f.key === "weekday" && b !== undefined && to === 0 && from > 0) to = 7;
      if (to < from) fail(`The range goes backwards. Write it as two parts, such as ${from}-${f.key === "weekday" ? 6 : f.max},${f.min}-${to}.`);
    }
    for (let n = from; n <= to; n += step) on.add(f.key === "weekday" ? n % 7 : n);
  }
  return { values: [...on].sort((x, y) => x - y), star: text.startsWith("*"), text };
}

/** Reads a cron line. Anything after the five fields must be a command. */
export function parseCron(line: string, command = false): Cron {
  let text = line.trim().replace(/^["'`]|["'`]$/g, "").trim();
  if (!text) throw new Error("Type a cron line, such as 0 9 * * 1.");
  if (text.startsWith("@")) {
    const word = text.split(/\s/)[0]!.toLowerCase();
    if (word === "@reboot") throw new Error("@reboot runs once each time the computer starts, so it has no set times.");
    if (!SHORT[word]) throw new Error(`${word} isn't a cron shortcut. The usual ones are @hourly, @daily, @weekly, @monthly and @yearly.`);
    text = SHORT[word];
  }
  const parts = text.split(/\s+/);
  if (parts.length < 5) throw new Error(`A cron line has five parts, and this one has ${parts.length}. They are minute, hour, day of the month, month and day of the week.`);
  if (parts.length > 5 && !command) {
    const fields = parts.every((p) => /^[\d*,/?LW#a-z-]+$/i.test(p));
    throw new Error(fields && parts.length < 8 ? `This line has ${parts.length} parts, and standard cron has five. Some systems, such as Quartz and Spring, put seconds first. Remove that part to read the rest here.` : "There's something after the five parts. Leave out the command.");
  }
  return Object.fromEntries(FIELDS.map((f, i) => [f.key, parseField(parts[i]!, f)])) as Cron;
}

/** The same schedule in the form every system reads: numbers only, 0 for Sunday, and a range before each step. */
export function portable(c: Cron): string {
  return FIELDS.map((f) => {
    const { text, values, star } = c[f.key];
    if (star && !/[a-z]/i.test(text)) return text;
    if (/[a-z]/i.test(text) || (f.key === "weekday" && /[7/]/.test(text))) return values.length === (f.key === "weekday" ? 7 : f.max - f.min + 1) ? "*" : short(values);
    return text.replace(/(^|,)(\d+)\/(\d+)/g, `$1$2-${f.max}/$3`);
  }).join(" ");
}

export const toLine = (c: Cron) => FIELDS.map((f) => c[f.key].text).join(" ");

/** Does this day count? With both day fields set, cron runs when either one fits. */
function dayFits(c: Cron, day: number, weekday: number): boolean {
  const a = c.day.values.includes(day), b = c.weekday.values.includes(weekday);
  return c.day.star || c.weekday.star ? a && b : a || b;
}
export const eitherDay = (c: Cron) => !c.day.star && !c.weekday.star;

// ---------- Next runs ----------

const formats = new Map<string, Intl.DateTimeFormat>();
/** The clock in a time zone, as if it were UTC. */
function wall(t: number, zone: string): number {
  let f = formats.get(zone);
  if (!f) formats.set(zone, (f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })));
  const p: Record<string, number> = {};
  for (const x of f.formatToParts(t)) p[x.type] = Number(x.value);
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
}
/** The moments when a clock in the zone shows this time: usually one, none when clocks skip it, two when it repeats. */
function moments(clock: number, zone: string): number[] {
  const out = new Set<number>();
  for (const near of [-86_400_000, 86_400_000]) {
    const offset = wall(clock + near, zone) - (clock + near);
    if (wall(clock - offset, zone) === clock) out.add(clock - offset);
  }
  return [...out].sort((a, b) => a - b);
}

/**
 * The next times this runs after a moment. Fewer than `count`, or none, if there aren't that many.
 * When clocks go forward, times that don't exist are left out. When they go back, a repeated time is only used once,
 * unless the job runs every hour.
 */
export function nextRuns(c: Cron, zone: string, after: number, count: number): number[] {
  const out: number[] = [];
  const start = new Date(wall(after, zone));
  const hourly = c.hour.values.length === 24;
  let day = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  // 29 February on a certain weekday can be 40 years away.
  for (let i = 0; i < 366 * 41 && out.length < count; i++, day += 86_400_000) {
    const d = new Date(day);
    if (!c.month.values.includes(d.getUTCMonth() + 1)) {
      // To the end of the month, less the day the loop adds.
      const last = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0);
      i += Math.round((last - day) / 86_400_000);
      day = last;
      continue;
    }
    if (!dayFits(c, d.getUTCDate(), d.getUTCDay())) continue;
    const today: number[] = [];
    for (const h of c.hour.values)
      for (const m of c.minute.values) {
        const all = moments(day + h * 3_600_000 + m * 60_000, zone);
        today.push(...(hourly ? all : all.slice(0, 1)));
        // Enough for this day, with room for repeated hours.
        if (today.filter((t) => t > after).length > count + 130) break;
      }
    today.sort((a, b) => a - b);
    for (const t of today) if (t > after && out.length < count) out.push(t);
  }
  return out;
}

// ---------- In words ----------

const list = (a: string[], word = "and") => (a.length < 2 ? (a[0] ?? "") : `${a.slice(0, -1).join(", ")} ${word} ${a.at(-1)}`);
const two = (n: number) => String(n).padStart(2, "0");
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
/** Joins neighbours, so 1,2,3,5 becomes [1,3] and [5,5]. */
function runs(v: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const n of v) {
    const last = out.at(-1);
    if (last && last[1] === n - 1) last[1] = n;
    else out.push([n, n]);
  }
  return out;
}
const spans = (v: number[], name: (n: number) => string) => list(runs(v).flatMap(([a, b]) => (a === b ? [name(a)] : b === a + 1 ? [name(a), name(b)] : [`${name(a)} to ${name(b)}`])));
/** The step of "every n", if the values really are evenly spread from the start to the end. */
function every(v: number[], min: number, max: number): number {
  if (v.length < 2) return 0;
  const step = v[1]! - v[0]!;
  return v[0] === min && v.every((n, i) => n === min + i * step) && v.at(-1)! + step > max ? step : 0;
}

export function describe(c: Cron): string {
  const M = c.minute.values, H = c.hour.values;
  const allH = H.length === 24;
  const step = every(M, 0, 59), hourStep = every(H, 0, 23);
  let when: string;
  if (M.length * H.length <= 6 && !allH) when = `At ${list(H.flatMap((h) => M.map((m) => `${two(h)}:${two(m)}`)))}`;
  else {
    const minutes = M.length === 60 ? "Every minute" : step > 1 && M.length > 2 ? `Every ${step} minutes` : M.length === 1 ? (M[0] === 0 ? "On the hour" : `${M[0]} ${M[0] === 1 ? "minute" : "minutes"} past the hour`) : `At ${spans(M, String)} minutes past the hour`;
    const hours = allH
      ? M.length === 60 || step > 1 && M.length > 2 ? "" : ", every hour"
      : hourStep > 1 && H.length > 2
        ? `, ${M.length === 1 ? "" : "during "}every ${nth(hourStep)} hour from midnight`
        : M.length === 1
          ? `, at ${spans(H, (h) => `${two(h)}:${two(M[0]!)}`)}`
          : `, ${list(runs(H).map(([a, b]) => `from ${two(a)}:00 to ${two(b)}:59`))}`;
    when = minutes + hours;
  }
  const D = c.day.values, W = c.weekday.values;
  const allD = D.length === 31, allW = W.length === 7;
  const dStep = every(D, 1, 31);
  // Monday first, so a weekend reads "Saturday and Sunday".
  const week = W.join() === "1,2,3,4,5" ? "Monday to Friday" : W.join() === "0,6" ? "Saturday and Sunday" : spans([...W.filter((n) => n), ...(W.includes(0) ? [7] : [])], (n) => DAYS[n % 7]!);
  const days = dStep > 1 && D.length > 3 ? `on every ${nth(dStep)} day of the month, starting on the 1st` : `on the ${spans(D, nth)} of the month`;
  const month = c.month.values.length === 12 ? "" : `, in ${spans(c.month.values, (n) => MONTHS[n - 1]!)}`;
  let on: string;
  if (eitherDay(c)) on = allD || allW ? ", every day" : `, ${days}, and also on every ${week}`;
  else if (allD && allW) on = M.length * H.length <= 6 && !allH ? ", every day" : "";
  else if (allW) on = `, ${days}`;
  else if (allD) on = `, ${week === "Monday to Friday" ? "" : "on "}${week}`;
  else on = `, ${days}, but only if it's ${list(week.split(/, | and /), "or")}`;
  return `${when}${on}${month}.`;
}

const LENGTHS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
/** Things that surprise people. */
export function warnings(c: Cron): string[] {
  const out: string[] = [];
  const m = /^\*\/(\d+)$/.exec(c.minute.text), h = /^\*\/(\d+)$/.exec(c.hour.text), d = /^\*\/(\d+)$/.exec(c.day.text);
  if (m && Number(m[1]) < 60 && 60 % Number(m[1])) out.push(`The minutes start again every hour, so the last gap in each hour is shorter than ${m[1]} minutes.`);
  if (m && Number(m[1]) >= 60) out.push("A step of 60 minutes or more only runs on the hour. Set the hours instead.");
  if (h && Number(h[1]) < 24 && 24 % Number(h[1])) out.push(`The hours start again at midnight, so the last gap of the day is shorter than ${h[1]} hours.`);
  if (d && Number(d[1]) > 1) out.push("The days start again on the 1st of each month, so the gap between months is different.");
  if (eitherDay(c) && c.day.values.length < 31 && c.weekday.values.length < 7) out.push("Both a day of the month and a day of the week are set. Cron runs when either one fits, not only when both do.");
  if (!c.day.star && c.weekday.star) {
    const first = Math.min(...c.day.values);
    const fits = c.month.values.filter((n) => first <= LENGTHS[n - 1]!);
    if (fits.join() === "2" && first === 29) out.push("29 February only comes in leap years, so this runs about once every four years.");
    else if (fits.length && fits.length < c.month.values.length) out.push("Some months don't have this day. The job is skipped in those months.");
    else if (fits.includes(2) && first === 29) out.push("In February, this only runs in leap years.");
  }
  if (c.minute.values.length === 60 && c.hour.values.length < 24) out.push("The minute is *, so this runs 60 times in each of those hours. Use 0 to run once.");
  return out;
}
