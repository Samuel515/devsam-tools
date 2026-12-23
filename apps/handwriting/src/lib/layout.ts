// Lays out handwriting in millimetres. Nothing here draws, so it can be tested without a browser.
import { lacking, readCoverage } from "@devsam/ui/lib/canvasfont";
import { coverage } from "./coverage.ts";

export type HandId = keyof typeof coverage;
/** `size`: letter height in line heights. `joined`: letters touch, so only whole words are moved. */
export type Hand = { id: HandId; name: string; family: string; size: number; joined?: boolean };
export const hands: Hand[] = [
  { id: "caveat", name: "Quick", family: "Hand Caveat", size: 0.92 },
  { id: "mali", name: "Round", family: "Hand Mali", size: 0.66 },
  { id: "patrick-hand", name: "Neat", family: "Hand Patrick", size: 0.8 },
  { id: "homemade-apple", name: "Slanted", family: "Hand Apple", size: 0.55, joined: true },
  { id: "cedarville-cursive", name: "Joined", family: "Hand Cedarville", size: 0.72, joined: true },
  { id: "nothing-you-could-do", name: "Loose", family: "Hand Nothing", size: 0.66 },
  { id: "shadows-into-light", name: "Upright", family: "Hand Shadows", size: 0.76 },
  { id: "reenie-beanie", name: "Scribble", family: "Hand Reenie", size: 0.96 },
];
export const hand = (id: string): Hand => hands.find((h) => h.id === id) ?? hands[0]!;
/** Has the letters for Yoruba, Igbo and most European languages. */
export const SPARE = hand("mali");
const has = Object.fromEntries(hands.map((h) => [h.id, readCoverage(coverage[h.id])])) as Record<HandId, (c: number) => boolean>;

export type PaperStyle = "lined" | "squared" | "plain";
export type Look = { hand: HandId; ink: string; paper: PaperStyle; format: "a4" | "letter"; /** 80 to 120 */ size: number; /** 0 to 100 */ mess: number; margin: boolean; seed: number };
export const START: Look = { hand: "caveat", ink: "#1a3a8f", paper: "lined", format: "a4", size: 100, mess: 40, margin: true, seed: 1 };

/** Millimetres. */
export const formats = { a4: { w: 210, h: 297 }, letter: { w: 215.9, h: 279.4 } };
export const LINE = 8, TOP = 26, BOTTOM = 16, MARGIN_LINE = 25;
/** Keeps a phone from running out of memory. */
export const MOST_PAGES = 30;

export type Word = { text: string; x: number; y: number; hand: Hand; size: number; seed: number };
export type Laid = { pages: Word[][]; /** Letters no handwriting here has. */ missing: string[]; cut: boolean };
/** Width of a text in millimetres at a letter size in millimetres. */
export type Measure = (text: string, hand: Hand, size: number) => number;

/** Random numbers that come out the same for the same seed, so a download matches the preview. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const left = (l: Look) => (l.margin ? MARGIN_LINE + 3 : 15);
export const linesPerPage = (l: Look) => Math.floor((formats[l.format].h - TOP - BOTTOM) / LINE);

/** The hand for one word. A word with a letter the chosen hand lacks is written in the spare one. */
export function handFor(word: string, chosen: Hand): { hand: Hand; missing: string[] } {
  const a = lacking(word, has[chosen.id]);
  if (!a.length) return { hand: chosen, missing: [] };
  const b = lacking(word, has[SPARE.id]);
  return b.length < a.length ? { hand: SPARE, missing: b } : { hand: chosen, missing: a };
}

export function layout(text: string, l: Look, measure: Measure): Laid {
  const chosen = hand(l.hand), page = formats[l.format];
  const x0 = left(l), wide = page.w - x0 - 12, rows = linesPerPage(l);
  const pages: Word[][] = [[]];
  const missing = new Set<string>();
  const rnd = random(l.seed * 7919);
  let row = 0, x = 0, n = 0, cut = false;
  // Lines don't start at exactly the same place.
  const drift = () => (rnd() - 0.3) * 0.03 * l.mess;
  let start = drift();
  const next = () => {
    row++;
    x = 0;
    start = drift();
    if (row % rows === 0) {
      if (pages.length >= MOST_PAGES) return (cut = true);
      pages.push([]);
    }
    return false;
  };
  const sizeOf = (h: Hand) => (LINE * h.size * l.size) / 100;
  const gap = measure(" ", chosen, sizeOf(chosen));
  outer: for (const [i, line] of text.normalize("NFC").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n").entries()) {
    if (i && next()) break;
    for (const t of line.split(/( +)/)) {
      if (!t) continue;
      if (t[0] === " ") {
        x += gap * t.length * (1 + (rnd() - 0.3) * 0.006 * l.mess);
        continue;
      }
      const f = handFor(t, chosen), size = sizeOf(f.hand);
      f.missing.forEach((c) => missing.add(c));
      let word = t, w = measure(word, f.hand, size);
      if (x && x + w > wide && next()) break outer;
      // A word longer than the line, such as a web address, goes on below.
      while (w > wide - x) {
        const cs = parts(word);
        let k = cs.length - 1;
        while (k > 1 && measure(cs.slice(0, k).join(""), f.hand, size) > wide - x) k--;
        if (k < 1) break;
        pages.at(-1)!.push({ text: cs.slice(0, k).join(""), x: x0 + x + start, y: TOP + (row % rows) * LINE, hand: f.hand, size, seed: l.seed * 1000003 + n++ });
        word = cs.slice(k).join("");
        w = measure(word, f.hand, size);
        if (next()) break outer;
      }
      pages.at(-1)!.push({ text: word, x: x0 + x + start, y: TOP + (row % rows) * LINE, hand: f.hand, size, seed: l.seed * 1000003 + n++ });
      x += w;
    }
  }
  while (pages.length > 1 && !pages.at(-1)!.length) pages.pop();
  return { pages, missing: [...missing], cut };
}

const cutter = new Intl.Segmenter("en", { granularity: "grapheme" });
/** Letters with their accents. */
export const parts = (word: string) => [...cutter.segment(word)].map((s) => s.segment);
/** Writing that joins or changes shape next to its neighbours, such as Arabic or Hindi, must be drawn whole. */
export const whole = (word: string) => /[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(word);
