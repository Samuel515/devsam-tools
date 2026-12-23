// What an invitation says and where each line goes. Drawing is in draw.ts.
import { lacking, readCoverage } from "@devsam/ui/lib/canvasfont";
import { coverage } from "./coverage.ts";

export type FontId = keyof typeof coverage;
export type DesignId = "frame" | "leaves" | "arch" | "flowers" | "deco" | "pattern" | "balloons" | "confetti";
export type SizeId = "post" | "story" | "card" | "a5";
export type OccasionId = "wedding" | "birthday" | "naming" | "graduation" | "party" | "event";
export type Palette = { id: string; name: string; bg: string; ink: string; accent: string; soft: string };
export type Words = { top: string; title: string; text: string; date: string; time: string; place: string; note: string; reply: string };
export type Invite = Words & { occasion: OccasionId; design: DesignId; palette: string; size: SizeId };

export const sizes: Record<SizeId, { name: string; w: number; h: number; dpi: number }> = {
  post: { name: "WhatsApp picture", w: 1080, h: 1350, dpi: 150 },
  story: { name: "Status or story", w: 1080, h: 1920, dpi: 150 },
  card: { name: "Print, 5 × 7 inches", w: 1500, h: 2100, dpi: 300 },
  a5: { name: "Print, A5", w: 1748, h: 2480, dpi: 300 },
};

export const palettes: Palette[] = [
  { id: "ivory", name: "Ivory and gold", bg: "#fbf6ea", ink: "#3b2f1e", accent: "#875f12", soft: "#e6d3a3" },
  { id: "blush", name: "Blush and wine", bg: "#fdf0ef", ink: "#4a1a2a", accent: "#a02f50", soft: "#f0bfc6" },
  { id: "sage", name: "Sage green", bg: "#f2f6ee", ink: "#21392a", accent: "#3f7350", soft: "#bcd3b9" },
  { id: "sky", name: "Sky blue", bg: "#eef5fc", ink: "#17324f", accent: "#2a69a8", soft: "#b4d1ee" },
  { id: "sun", name: "Sunny", bg: "#fff6d6", ink: "#41230a", accent: "#bb4310", soft: "#fbc55c" },
  { id: "night", name: "Navy and gold", bg: "#14213d", ink: "#fbf4e2", accent: "#e8bf5a", soft: "#33476f" },
  { id: "emerald", name: "Emerald and gold", bg: "#0e3b30", ink: "#f8f3e1", accent: "#e6c266", soft: "#27614f" },
  { id: "plum", name: "Plum and pink", bg: "#3c1238", ink: "#fdeef6", accent: "#f4a6c6", soft: "#6e3167" },
];
export const palette = (id: string) => palettes.find((p) => p.id === id) ?? palettes[0]!;

/** `safe`: the room for the words, as parts of the width and height. `titleSize` is relative, since script letters look smaller. */
export type Design = { id: DesignId; name: string; title: FontId; body: FontId; weight: string; titleSize: number; palette: string; safe: { x: number; top: number; bottom: number } };
export const designs: Design[] = [
  { id: "frame", name: "Gold frame", title: "great-vibes", body: "eb-garamond", weight: "400", titleSize: 1.2, palette: "ivory", safe: { x: 0.15, top: 0.13, bottom: 0.13 } },
  { id: "leaves", name: "Leaves", title: "dancing-script", body: "eb-garamond", weight: "400", titleSize: 1.05, palette: "sage", safe: { x: 0.14, top: 0.2, bottom: 0.2 } },
  { id: "arch", name: "Arch", title: "playfair-display", body: "eb-garamond", weight: "400", titleSize: 0.85, palette: "blush", safe: { x: 0.2, top: 0.2, bottom: 0.12 } },
  { id: "flowers", name: "Flowers", title: "pinyon-script", body: "eb-garamond", weight: "400", titleSize: 1.15, palette: "blush", safe: { x: 0.13, top: 0.21, bottom: 0.21 } },
  { id: "deco", name: "Evening", title: "playfair-display", body: "montserrat", weight: "400", titleSize: 0.85, palette: "night", safe: { x: 0.16, top: 0.17, bottom: 0.17 } },
  { id: "pattern", name: "Bold pattern", title: "montserrat", body: "montserrat", weight: "700", titleSize: 0.78, palette: "sun", safe: { x: 0.12, top: 0.17, bottom: 0.17 } },
  { id: "balloons", name: "Balloons", title: "baloo-2", body: "baloo-2", weight: "700", titleSize: 0.95, palette: "sky", safe: { x: 0.12, top: 0.29, bottom: 0.08 } },
  { id: "confetti", name: "Confetti", title: "baloo-2", body: "montserrat", weight: "700", titleSize: 0.95, palette: "sun", safe: { x: 0.14, top: 0.16, bottom: 0.16 } },
];
export const design = (id: string) => designs.find((d) => d.id === id) ?? designs[0]!;

/** Sample wording. Shown until something is typed. */
export const occasions: Record<OccasionId, { name: string; design: DesignId; words: Words }> = {
  wedding: { name: "Wedding", design: "frame", words: { top: "Together with their families", title: "Adaeze & Tunde", text: "invite you to celebrate their wedding", date: "Saturday, 10 April 2027", time: "10:00 am", place: "Grace Chapel, Enugu\nReception at Palm Hall", note: "Colours: emerald and gold", reply: "Please reply to Ngozi, 0800 000 0000" } },
  birthday: { name: "Birthday", design: "balloons", words: { top: "You're invited", title: "Zara is turning 7", text: "Come for games, music and cake", date: "Sunday, 14 March 2027", time: "2:00 pm to 5:00 pm", place: "12 Sample Street, Lagos", note: "Bring a swimsuit", reply: "Tell Mum by 7 March, 0800 000 0000" } },
  naming: { name: "Naming ceremony", design: "leaves", words: { top: "With joy, the Bello family", title: "Our baby is here", text: "invites you to the naming ceremony of our son", date: "Friday, 5 March 2027", time: "8:00 am", place: "7 Sample Close, Abuja", note: "Breakfast follows", reply: "Call Kemi, 0800 000 0000" } },
  graduation: { name: "Graduation", design: "deco", words: { top: "Please join us to celebrate", title: "Chidi Sample", text: "graduating in Civil Engineering", date: "Saturday, 24 July 2027", time: "4:00 pm", place: "The Garden Room, Port Harcourt", note: "Dinner and music", reply: "Reply by 10 July, 0800 000 0000" } },
  party: { name: "Party", design: "confetti", words: { top: "Save the date", title: "End of Year Party", text: "Good food, loud music, great company", date: "Friday, 17 December 2027", time: "From 7:00 pm", place: "The Rooftop, Accra", note: "Dress code: all white", reply: "Text Ama to come, 0800 000 0000" } },
  event: { name: "Other event", design: "pattern", words: { top: "The Reading Circle presents", title: "An Evening of Stories", text: "Readings from five new writers", date: "Thursday, 20 May 2027", time: "6:00 pm", place: "City Library, Main Hall", note: "Free entry", reply: "Book a seat at the front desk" } },
};
const fields = ["top", "title", "text", "date", "time", "place", "note", "reply"] as const;
export const blankWords: Words = { top: "", title: "", text: "", date: "", time: "", place: "", note: "", reply: "" };
export const START: Invite = { ...blankWords, occasion: "wedding", design: "frame", palette: "ivory", size: "post" };
export const started = (i: Words) => fields.some((f) => i[f].trim());
/** The words to draw: the person's own, or the sample until they type something. */
export const wordsOf = (i: Invite): Words => (started(i) ? i : occasions[i.occasion].words);

const has = Object.fromEntries(Object.entries(coverage).map(([k, v]) => [k, readCoverage(v)])) as Record<FontId, (c: number) => boolean>;
const SCRIPT: FontId[] = ["great-vibes", "dancing-script", "pinyon-script"];
/** Keeps a font when it has every letter. If not, one with more letters is used for the whole text. */
export function fontFor(text: string, wanted: FontId): { font: FontId; missing: string[] } {
  const first = lacking(text, has[wanted]);
  if (!first.length) return { font: wanted, missing: [] };
  const spare: FontId = SCRIPT.includes(wanted) ? "great-vibes" : "montserrat";
  const second = lacking(text, has[spare]);
  return second.length < first.length ? { font: spare, missing: second } : { font: wanted, missing: first };
}

export type Line = { text: string; x: number; y: number; size: number; font: FontId; weight: string; color: "ink" | "accent" };
export type Placed = { lines: Line[]; rule: number | null; /** Letters no font here has. */ missing: string[]; /** The words had to be made very small. */ tight: boolean };
export type Measure = (text: string, font: FontId, weight: string, size: number) => number;

type Block = { text: string; role: "title" | "body"; size: number; gap: number; color: "ink" | "accent"; bold?: boolean };

/** Wraps to the width. A word that's too long keeps its line, and everything is made smaller instead. */
function wrap(text: string, width: number, m: (t: string) => number): { lines: string[]; widest: number } {
  let best = fill(text, width, m);
  const most = best.lines.length;
  // Makes the lines about as long as each other, so no word is left alone on the last one.
  if (most > text.split("\n").filter((p) => p.trim()).length) {
    for (let w = width * 0.95; w > width * 0.45; w -= width * 0.05) {
      const next = fill(text, w, m);
      if (next.lines.length > most || next.widest > w) break;
      best = next;
    }
  }
  return best;
}
function fill(text: string, width: number, m: (t: string) => number): { lines: string[]; widest: number } {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.trim().split(/\s+/).filter(Boolean)) {
      const next = line ? `${line} ${word}` : word;
      if (line && m(next) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
  }
  return { lines, widest: Math.max(0, ...lines.map(m)) };
}

export function place(i: Invite, measure: Measure): Placed {
  const { w, h } = sizes[i.size], d = design(i.design), t = wordsOf(i);
  const width = w * (1 - d.safe.x * 2), top = h * d.safe.top, height = h * (1 - d.safe.top - d.safe.bottom);
  // Garamond has small letters, so it's set a little larger.
  const small = d.body === "eb-garamond" ? 1.1 : 0.94;
  const blocks: Block[] = (
    [
      { text: t.top, role: "body", size: 3.7, gap: 0, color: "ink" },
      { text: t.title, role: "title", size: 12, gap: 3.4, color: "accent" },
      { text: t.text, role: "body", size: 4.1, gap: 3.2, color: "ink" },
      { text: t.date, role: "body", size: 4.7, gap: 8.6, color: "ink", bold: true },
      { text: t.time, role: "body", size: 4.1, gap: 1.3, color: "ink" },
      { text: t.place, role: "body", size: 4.1, gap: 3.4, color: "ink" },
      { text: t.note, role: "body", size: 3.5, gap: 4.4, color: "accent", bold: true },
      { text: t.reply, role: "body", size: 3.4, gap: 1.8, color: "ink" },
    ] as Block[]
  ).filter((b) => b.text.trim());
  const missing = new Set<string>();
  // There's more room on a tall picture, so the words may be a little larger.
  const unit = (w / 100) * Math.min(1.16, Math.max(1, h / w / 1.3));
  for (let k = 1; ; k -= 0.03) {
    const lines: Line[] = [];
    let y = 0, over = false, rule: number | null = null;
    blocks.forEach((b, n) => {
      const text = b.text.normalize("NFC");
      const f = fontFor(text, b.role === "title" ? d.title : d.body);
      f.missing.forEach((c) => missing.add(c));
      const weight = b.role === "title" ? d.weight : b.bold ? "700" : f.font === "eb-garamond" ? "600" : "400";
      const size = b.size * unit * k * (b.role === "title" ? d.titleSize : small);
      const r = wrap(text, width, (s) => measure(s, f.font, weight, size));
      if (r.widest > width) over = true;
      if (n) y += b.gap * unit * k;
      if (b.text === t.date && n) rule = y - (b.gap * unit * k) / 2;
      const lead = size * (b.role === "title" ? 1.12 : 1.3);
      for (const s of r.lines) {
        lines.push({ text: s, x: w / 2, y: y + lead * 0.78, size, font: f.font, weight, color: b.color });
        y += lead;
      }
    });
    if ((y > height || over) && k > 0.25) continue;
    const off = top + Math.max(0, (height - y) / 2);
    return { lines: lines.map((l) => ({ ...l, y: l.y + off })), rule: rule === null ? null : rule + off, missing: [...missing], tight: k < 0.6 };
  }
}

export function fileName(i: Invite, ext: string): string {
  const base = i.title.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 50).toLowerCase();
  return `${base ? `${base}-` : ""}invitation.${ext}`;
}
