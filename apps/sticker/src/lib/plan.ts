// Which frames of an animation go in the sticker.

/** WhatsApp's limit for a whole animation. */
export const LONGEST = 10_000;
/** WhatsApp's shortest frame. */
export const SHORTEST = 8;

/** Keeps one frame in every few. Each stays up for as long as the ones it replaces, so the speed doesn't change. */
export function thin(times: number[], every: number): { frame: number; ms: number }[] {
  const out: { frame: number; ms: number }[] = [];
  times.forEach((ms, i) => {
    if (i % every === 0) out.push({ frame: i, ms });
    else out.at(-1)!.ms += ms;
  });
  return out;
}

/** How many frames, from the start, fit in the longest time allowed. The last one is cut short if needed. */
export function firstPart(times: number[], longest = LONGEST): number[] {
  const out: number[] = [];
  let left = longest;
  for (const t of times) {
    if (left < SHORTEST) break;
    const ms = Math.min(left, Math.max(SHORTEST, t));
    out.push(ms);
    left -= ms;
  }
  return out;
}
