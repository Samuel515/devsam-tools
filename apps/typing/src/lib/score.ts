// Scoring for the typing test. Everything comes from the words to type and the text typed so far.
/** Phones turn quotes and dashes into curly ones. Both sides are made plain, so they count as the same key. */
export const plain = (s: string) =>
  s.replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/\s+/g, " ").normalize("NFC");
/** What the box may hold: single spaces, and none at the start. */
export const tidy = (s: string) => plain(s).trimStart();
export const toWords = (s: string) => plain(s).trim().split(" ").filter(Boolean);

export type Score = {
  /** Characters in words typed without a mistake, with the space after each. The last word counts as far as it's right. */
  right: number;
  /** Every character typed. */
  all: number;
  words: number;
  wrongWords: number;
};

export function score(words: string[], typed: string): Score {
  const parts = typed.split(" ");
  const s: Score = { right: 0, all: typed.length, words: 0, wrongWords: 0 };
  parts.forEach((p, i) => {
    const want = words[i] ?? "";
    if (i < parts.length - 1) {
      s.words++;
      if (p === want) s.right += p.length + 1;
      else s.wrongWords++;
    } else if (want.startsWith(p)) s.right += p.length;
  });
  return s;
}

/** Words per minute, where a word is five characters. */
export const wpm = (chars: number, ms: number) => (ms > 0 ? chars / 5 / (ms / 60_000) : 0);

export type Keys = { right: number; wrong: number; missed: Record<string, number> };
export const noKeys = (): Keys => ({ right: 0, wrong: 0, missed: {} });

/** Counts the characters just added. Mistakes stay counted after they're fixed. Works for whole words from phone keyboards too. */
export function count(keys: Keys, words: string[], before: string, after: string): Keys {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  if (same === after.length) return keys;
  const next = { ...keys, missed: { ...keys.missed } };
  const head = after.slice(0, same);
  let word = head.split(" ").length - 1;
  let at = head.length - (head.lastIndexOf(" ") + 1);
  for (const ch of after.slice(same)) {
    const want = words[word]?.[at] ?? " ";
    if (ch === want) next.right++;
    else {
      next.wrong++;
      next.missed[want] = (next.missed[want] ?? 0) + 1;
    }
    if (ch === " ") {
      word++;
      at = 0;
    } else at++;
  }
  return next;
}

export const accuracy = (k: Keys) => (k.right + k.wrong ? (k.right / (k.right + k.wrong)) * 100 : 100);

/** A text of set length is done once its last word is right, or a space follows it. */
export function finished(words: string[], typed: string): boolean {
  const parts = typed.split(" ");
  return parts.length > words.length || (parts.length === words.length && parts.at(-1) === words.at(-1));
}

/** The keys missed most, with how often. */
export const worst = (k: Keys, n = 5) => Object.entries(k.missed).sort((a, b) => b[1] - a[1]).slice(0, n);
