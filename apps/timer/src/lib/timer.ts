// The study timer's rules. Time comes from the clock, not from counting ticks, so a slow tab can't make it drift.
export type Phase = "focus" | "short" | "long";
export type Settings = {
  /** Minutes. */
  focus: number;
  short: number;
  long: number;
  /** Focus sessions before a long break. */
  every: number;
  auto: boolean;
};
export type Run = {
  phase: Phase;
  /** Its full length in milliseconds. A change in the settings doesn't touch a part that has begun. */
  length: number;
  /** Focus sessions finished since the last long break. */
  done: number;
  /** When this ends, in clock time. Null while stopped. */
  ends: number | null;
  /** Milliseconds left while stopped. */
  left: number;
};

export const START: Settings = { focus: 25, short: 5, long: 15, every: 4, auto: false };
export const MOST = 180;
const MIN = 60_000;

export const lengthOf = (phase: Phase, s: Settings) => s[phase] * MIN;
export const fresh = (phase: Phase, s: Settings, done = 0): Run => ({ phase, done, ends: null, left: lengthOf(phase, s), length: lengthOf(phase, s) });
export const leftAt = (r: Run, now: number) => (r.ends === null ? r.left : Math.max(0, r.ends - now));
export const start = (r: Run, now: number): Run => (r.ends === null ? { ...r, ends: now + r.left } : r);
export const pause = (r: Run, now: number): Run => ({ ...r, left: leftAt(r, now), ends: null });

/** What follows this phase. `counted` is false when a focus session was skipped. */
export function next(r: Run, s: Settings, counted: boolean): Run {
  if (r.phase !== "focus") return fresh("focus", s, r.phase === "long" ? 0 : r.done);
  const done = r.done + (counted ? 1 : 0);
  return fresh(counted && done >= s.every ? "long" : "short", s, done);
}

/** Moves on once the time is up. After more than a minute away, such as a closed laptop, the next part waits for a click. */
export function finish(r: Run, s: Settings, now: number): Run {
  const n = next(r, s, true);
  return s.auto && r.ends !== null && now - r.ends < MIN ? start(n, now) : n;
}

/** New lengths apply at once to a part that hasn't begun, and later to one that has. */
export const resettle = (r: Run, s: Settings): Run => (r.ends === null && r.left === r.length ? fresh(r.phase, s, r.done) : r);

/** 65,000 ms to "01:05". Rounded up, so it shows 00:00 only at the end. */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export type Log = { date: string; sessions: number; minutes: number };
export const dateOf = (t: Date) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
/** Adds a finished focus session to today, and keeps a week. */
export function record(log: Log[], date: string, minutes: number): Log[] {
  const today = log.find((l) => l.date === date) ?? { date, sessions: 0, minutes: 0 };
  return [...log.filter((l) => l.date !== date), { date, sessions: today.sessions + 1, minutes: today.minutes + minutes }].slice(-7);
}
