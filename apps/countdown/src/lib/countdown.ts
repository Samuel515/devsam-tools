import { addDays, dateText, instant, isZone, readWall, timeText, type Wall } from "@devsam/ui/lib/zones";
import { icsUtc } from "@devsam/ui/lib/ics";
import { fills } from "@devsam/ui/palette.ts";

/** `zone` is empty when the event is at this clock time wherever people are, such as New Year. */
export type Event = { title: string; date: string; time: string; zone: string; theme: string; done: string };

export const themes = [
  ...Object.entries(fills).map(([id, bg]) => ({ id, name: id[0]!.toUpperCase() + id.slice(1), bg: bg as string, fg: "#111111" })),
  { id: "cream", name: "Cream", bg: "#FFF4DE", fg: "#111111" },
  { id: "dark", name: "Dark", bg: "#1B1B1D", fg: "#F4EFE6" },
];
export const theme = (id: string) => themes.find((t) => t.id === id) ?? themes[0]!;

export const TITLE = 80, DONE = 140;
const clean = (s: string, most: number) => [...s.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim()].slice(0, most).join("");

export const when = (e: Pick<Event, "date" | "time">): Wall | null => readWall(e.date, e.time);

/** The moment it happens for someone in `own`. Null when the date isn't complete. */
export function moment(e: Event, own: string): number | null {
  const w = when(e);
  return w && instant(e.zone || own, w);
}

export type Left = { days: number; hours: number; minutes: number; seconds: number; past: boolean };
export function left(target: number, now: number): Left {
  const past = now >= target;
  // Rounded up, so it reads 0 exactly when it's time.
  const s = past ? Math.floor((now - target) / 1000) : Math.ceil((target - now) / 1000);
  return { days: Math.floor(s / 86_400), hours: Math.floor(s / 3600) % 24, minutes: Math.floor(s / 60) % 60, seconds: s % 60, past };
}

// Chat apps leave out a full stop or bracket at the end of a link, so these are written as codes too.
const code = (s: string) => encodeURIComponent(s).replace(/[!'()*.~_-]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

/** Everything about the event, for after the # in a link. Browsers don't send that part to the website. */
export function write(e: Event): string {
  const title = clean(e.title, TITLE), done = clean(e.done, DONE);
  return `#d=${e.date}T${e.time}${e.zone ? `&z=${e.zone}` : ""}${title ? `&t=${code(title)}` : ""}${done ? `&m=${code(done)}` : ""}&c=${theme(e.theme).id}`;
}

/** Reads a link. Null when it isn't one of ours, or is broken. Anyone can write a link, so nothing in it is trusted. */
export function read(hash: string): Event | null {
  const p = new Map<string, string>();
  for (const part of hash.replace(/^#/, "").slice(0, 4000).split("&")) {
    const i = part.indexOf("=");
    if (i < 1) continue;
    try {
      p.set(part.slice(0, i), decodeURIComponent(part.slice(i + 1)));
    } catch {
      // A code cut off halfway. The rest may still be fine.
    }
  }
  const [date = "", time = ""] = (p.get("d") ?? "").split("T");
  if (!readWall(date, time)) return null;
  const zone = p.get("z") ?? "";
  if (zone && !isZone(zone)) return null;
  return { title: clean(p.get("t") ?? "", TITLE), date, time, zone, theme: theme(p.get("c") ?? "").id, done: clean(p.get("m") ?? "", DONE) };
}

/** Whether an address looks like a shared countdown, even a broken one. */
export const isShared = (hash: string) => /^#(?:.*&)?d=/.test(hash);

/** Start and end for a calendar. The event is an hour long, as its real length isn't known. */
export function calendar(e: Event): { start: string; end: string } | null {
  const w = when(e);
  if (!w) return null;
  if (e.zone) {
    const t = instant(e.zone, w);
    return { start: icsUtc(t), end: icsUtc(t + 3_600_000) };
  }
  const later = w.h === 23 ? { ...addDays(w, 1), h: 0 } : { ...w, h: w.h + 1 };
  const plain = (x: Wall) => `${dateText(x)}T${timeText(x)}00`.replace(/[-:]/g, "");
  return { start: plain(w), end: plain(later) };
}
