// Turns simple choices into a cron line, and finds those choices in a line.
import type { Cron } from "./cron.ts";

export type Kind = "minutes" | "hours" | "day" | "week" | "month" | "year" | "custom";
export type Setup = { kind: Kind; minutes: number; hours: number; past: number; time: string; days: number[]; date: number; month: number };
export const MINUTES = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30];
export const HOURS = [1, 2, 3, 4, 6, 8, 12];
export const START: Setup = { kind: "week", minutes: 15, hours: 1, past: 0, time: "09:00", days: [1, 2, 3, 4, 5], date: 1, month: 1 };

/** 1,2,3,5 becomes 1-3,5. */
export function short(v: number[]): string {
  const s = [...v].sort((a, b) => a - b), out: string[] = [];
  for (let i = 0; i < s.length; ) {
    let k = i;
    while (s[k + 1] === s[k]! + 1) k++;
    out.push(k - i > 1 ? `${s[i]}-${s[k]}` : s.slice(i, k + 1).join(","));
    i = k + 1;
  }
  return out.join(",");
}

export function write(s: Setup): string {
  const [h, m] = s.time.split(":").map(Number) as [number, number];
  if (s.kind === "minutes") return `${s.minutes === 1 ? "*" : `*/${s.minutes}`} * * * *`;
  if (s.kind === "hours") return `${s.past} ${s.hours === 1 ? "*" : `*/${s.hours}`} * * *`;
  if (s.kind === "week") return `${m} ${h} * * ${s.days.length ? short(s.days) : "*"}`;
  if (s.kind === "month") return `${m} ${h} ${s.date} * *`;
  if (s.kind === "year") return `${m} ${h} ${s.date} ${s.month} *`;
  return `${m} ${h} * * *`;
}

export function read(c: Cron, before: Setup): Setup {
  const { minute: M, hour: H, day: D, month: O, weekday: W } = c;
  const allD = D.values.length === 31, allO = O.values.length === 12, allW = W.values.length === 7;
  const step = (v: number[], size: number, choices: number[]) => choices.find((n) => v.length === size / n && v.every((x, i) => x === i * n));
  const custom: Setup = { ...before, kind: "custom" };
  if (allD && allO && allW) {
    const minutes = step(M.values, 60, MINUTES), hours = step(H.values, 24, HOURS);
    if (minutes && hours === 1) return { ...before, kind: "minutes", minutes };
    if (hours && M.values.length === 1) return { ...before, kind: "hours", hours, past: M.values[0]! };
  }
  if (M.values.length !== 1 || H.values.length !== 1) return custom;
  const at = { ...before, time: `${String(H.values[0]).padStart(2, "0")}:${String(M.values[0]).padStart(2, "0")}` };
  if (allD && allO) return allW ? { ...at, kind: "day" } : { ...at, kind: "week", days: W.values };
  if (!allW || D.values.length !== 1) return custom;
  if (allO) return { ...at, kind: "month", date: D.values[0]! };
  return O.values.length === 1 ? { ...at, kind: "year", date: D.values[0]!, month: O.values[0]! } : custom;
}
