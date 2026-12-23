export type Card = {
  id: string;
  q: string;
  a: string;
  /** How well it's known, from 0 to 5. */
  level: number;
  /** The day it comes back, as "2027-01-31". Empty for a card that hasn't been studied. */
  due: string;
};
export type Deck = { id: string; name: string; cards: Card[] };

/** Longest text on one side, and most cards in a deck. */
export const LONGEST = 1000, MOST = 2000;
/** Days until a card comes back, by level. */
export const GAPS = [0, 1, 3, 7, 16, 35];

export const uid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
export const newCard = (q: string, a: string): Card => ({ id: uid(), q: tidy(q), a: tidy(a), level: 0, due: "" });
const tidy = (s: string) => s.replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim().slice(0, LONGEST);

const two = (n: number) => String(n).padStart(2, "0");
export const dayOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
export function later(day: string, days: number): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export const isDue = (c: Card, today: string) => c.due <= today;

/** A right answer moves a card up a level, but only on a day it was due. A wrong one sends it back to the start. */
export function grade(c: Card, right: boolean, today: string): Card {
  if (!right) return { ...c, level: 0, due: today };
  if (!isDue(c, today)) return c;
  const level = Math.min(GAPS.length - 1, c.level + 1);
  return { ...c, level, due: later(today, GAPS[level]!) };
}

/** What's left to go through. A missed card comes back after three others. */
export type Session = { queue: string[]; total: number; missed: string[]; done: number };
export const begin = (ids: string[]): Session => ({ queue: ids, total: ids.length, missed: [], done: 0 });
export function answer(s: Session, right: boolean): Session {
  const [id, ...rest] = s.queue;
  if (!id) return s;
  if (right) return { ...s, queue: rest, done: s.done + 1 };
  const at = Math.min(3, rest.length);
  return { ...s, queue: [...rest.slice(0, at), id, ...rest.slice(at)], missed: s.missed.includes(id) ? s.missed : [...s.missed, id] };
}

export function shuffle<T>(list: T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Splits text into rows. Quotes can hold the separator and new lines, as in files from Excel. */
function rows(text: string, sep: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", quoted = false, start = true;
  const end = () => {
    row.push(cell);
    cell = "";
    start = true;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[i++];
      else quoted = false;
    } else if (c === '"' && start) {
      quoted = true;
      start = false;
    } else if (text.startsWith(sep, i)) {
      end();
      i += sep.length - 1;
    } else if (c === "\n") {
      end();
      out.push(row);
      row = [];
    } else {
      cell += c;
      if (c !== " ") start = false;
    }
  }
  end();
  out.push(row);
  return out.filter((r) => r.some((x) => x.trim()));
}

const SEPARATORS = ["\t", ";", ",", " - ", " – ", " = ", ": "];
/** Turns pasted text, or a file from Anki, Quizlet or Excel, into cards. The separator is the first one that most lines have. */
export function readCards(text: string): { cards: Card[]; /** Lines with only one side. */ skipped: number } {
  let t = text.replace(/^\ufeff/, "").replace(/\r\n?/g, "\n");
  const html = /^#html:true$/m.test(t);
  // Anki writes a few lines about the file first.
  t = t.replace(/^(#(separator|html|tags|deck|notetype|guid|columns)[^\n]*\n)+/, "");
  const lines = t.split("\n").filter((l) => l.trim());
  if (!lines.length) return { cards: [], skipped: 0 };
  const sep = SEPARATORS.find((s) => rows(t, s).filter((r) => r.length > 1).length >= Math.max(1, rows(t, s).length * 0.6)) ?? "\t";
  const plain = (s: string) => (html ? s.replace(/<br\s*\/?>|<\/(div|p)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&") : s);
  const list = rows(t, sep);
  if (/^(question|front|term|word)$/i.test(list[0]?.[0]?.trim() ?? "") && /^(answer|back|definition|meaning)$/i.test(list[0]?.[1]?.trim() ?? "")) list.shift();
  const cards: Card[] = [];
  let skipped = 0;
  for (const [q = "", ...rest] of list) {
    // More separators belong to the answer, as in "Primary colours, red, yellow, blue".
    while (rest.length > 1 && !rest.at(-1)!.trim()) rest.pop();
    const c = newCard(plain(q), plain(rest.join(sep)));
    if (c.q && c.a) cards.push(c);
    else skipped++;
  }
  return { cards, skipped };
}

const cell = (s: string) => (/[",;\t\n]|^\s|\s$/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
/** For Excel, Anki and other flashcard apps. The mark at the start tells Excel about accents. */
export const writeCsv = (cards: Card[]) => `\ufeffQuestion,Answer\r\n${cards.map((c) => `${cell(c.q)},${cell(c.a)}\r\n`).join("")}`;

export const writeBackup = (decks: Deck[]) => JSON.stringify({ app: "devsam-flashcards", version: 1, decks }, null, 1);

/** Keeps only what makes sense, so a damaged or edited file can't break the page. */
export function checkDecks(value: unknown): Deck[] {
  if (!Array.isArray(value)) return [];
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return value.flatMap((d): Deck[] => {
    if (!d || typeof d !== "object" || !Array.isArray((d as Deck).cards)) return [];
    const cards = (d as Deck).cards.slice(0, MOST).flatMap((c): Card[] => {
      const card = newCard(text(c?.q), text(c?.a));
      if (!card.q || !card.a) return [];
      const level = Number.isInteger(c.level) && c.level >= 0 && c.level < GAPS.length ? c.level : 0;
      return [{ ...card, id: text(c.id) || card.id, level, due: /^\d{4}-\d\d-\d\d$/.test(text(c.due)) ? c.due : "" }];
    });
    return [{ id: text((d as Deck).id) || uid(), name: text((d as Deck).name).trim().slice(0, 80) || "Deck", cards }];
  });
}

/** Decks from a backup file, with new ids so they never replace a deck that's already here. */
export function readBackup(text: string): Deck[] | null {
  try {
    const v = JSON.parse(text) as { app?: string; decks?: unknown };
    if (v?.app !== "devsam-flashcards") return null;
    const decks = checkDecks(v.decks);
    return decks.length ? decks.map((d) => ({ ...d, id: uid(), cards: d.cards.map((c) => ({ ...c, id: uid() })) })) : null;
  } catch {
    return null;
  }
}

export const sample = (): Deck => ({
  id: uid(),
  name: "Capital cities (sample)",
  cards: [["Nigeria", "Abuja"], ["Kenya", "Nairobi"], ["Canada", "Ottawa"], ["Australia", "Canberra"], ["Brazil", "Brasília"], ["Turkey", "Ankara"], ["Switzerland", "Bern"], ["New Zealand", "Wellington"]].map(([c, a]) => newCard(`What is the capital of ${c}?`, a!)),
});
