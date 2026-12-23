import { fills } from "@devsam/ui/palette.ts";

export const MOST = 1000;

/** One entry a line. Empty lines don't count. */
export const readEntries = (text: string) => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

/** A whole number from 0 to n - 1, each just as likely. `random` gives a number from 0 to 2^32 - 1. */
export function pick(n: number, random: () => number = () => crypto.getRandomValues(new Uint32Array(1))[0]!): number {
  // 2^32 rarely divides evenly by n. Numbers past the last full round would favour the first entries, so they're drawn again.
  const limit = 2 ** 32 - (2 ** 32 % n);
  let r = random();
  while (r >= limit) r = random();
  return r % n;
}

/** The slice under the pointer at the top, after turning the wheel clockwise by `turn` degrees. */
export const under = (turn: number, n: number) => Math.floor(((((-turn % 360) + 360) % 360) / 360) * n) % n;

/** Where to turn the wheel to, so it stops on slice i after some full rounds. `inside` is how far into the slice, from 0 to 1. */
export function land(from: number, i: number, n: number, inside: number, rounds: number): number {
  const stop = 360 - ((i + inside) * 360) / n;
  const now = ((from % 360) + 360) % 360;
  return from + rounds * 360 + ((stop - now + 360) % 360);
}

const colours = Object.values(fills);
/** Neighbours never share a colour, also where the last slice meets the first. */
export const colour = (i: number, n: number) => colours[i === n - 1 && n > 1 && i % colours.length === 0 ? 2 : i % colours.length]!;

const xy = (deg: number, r: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};
export const slicePath = (i: number, n: number, r: number) => {
  const a = (i * 360) / n, b = ((i + 1) * 360) / n;
  return `M0 0L${xy(a, r)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${xy(b, r)}Z`;
};

/** Font size for the names, or 0 when the slices are too thin for any. */
export function labelSize(n: number, r: number): number {
  const size = Math.min(17, ((2 * Math.PI * r) / n) * 0.62);
  return size < 5 ? 0 : size;
}
/** Shortens a name to fit from the rim towards the middle. */
export function label(name: string, size: number, room: number): string {
  const most = Math.max(3, Math.floor(room / (size * 0.58)));
  const letters = [...name];
  return letters.length > most ? `${letters.slice(0, most - 1).join("").trimEnd()}…` : name;
}
