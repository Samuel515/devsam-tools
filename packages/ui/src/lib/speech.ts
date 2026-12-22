// Splitting text for the browser's built-in voices, and sorting those voices.

export type Sentence = { text: string; start: number; end: number };

/** Long pieces make some voices stop part way, so they're split further at commas and spaces. */
const LONGEST = 220;

/** Sentences with their place in the text. Blank ones are left out. */
export function splitSentences(text: string, locale?: string): Sentence[] {
  const out: Sentence[] = [];
  const add = (start: number, end: number) => {
    const raw = text.slice(start, end);
    const lead = raw.length - raw.trimStart().length;
    const t = raw.trim();
    // Something to say: a letter or number in any script.
    if (/[\p{L}\p{N}]/u.test(t)) out.push({ text: t, start: start + lead, end: start + lead + t.length });
  };
  const split = (start: number, end: number) => {
    while (end - start > LONGEST) {
      const piece = text.slice(start, start + LONGEST);
      const comma = Math.max(piece.lastIndexOf(", "), piece.lastIndexOf("; "), piece.lastIndexOf(": "), piece.lastIndexOf("、"), piece.lastIndexOf("،"));
      const cut = comma > LONGEST / 3 ? comma + 1 : piece.lastIndexOf(" ") > 0 ? piece.lastIndexOf(" ") : LONGEST;
      add(start, start + cut);
      start += cut;
    }
    add(start, end);
  };
  let segmenter: Intl.Segmenter;
  try {
    segmenter = new Intl.Segmenter(locale, { granularity: "sentence" });
  } catch {
    segmenter = new Intl.Segmenter(undefined, { granularity: "sentence" });
  }
  // Headings and list items often have no full stop, so every line is read on its own.
  for (const line of text.matchAll(/[^\n]+/g)) for (const s of segmenter.segment(line[0])) split(line.index + s.index, line.index + s.index + s.segment.length);
  return out;
}

export type VoiceInfo = { voiceURI: string; name: string; lang: string; localService: boolean; default: boolean };

const lang = (v: VoiceInfo) => v.lang.replace("_", "-").toLowerCase();

/** The visitor's languages first, and voices on the device before online ones. */
export function sortVoices<T extends VoiceInfo>(voices: T[], languages: readonly string[]): T[] {
  const mine = languages.map((l) => l.toLowerCase());
  const rank = (v: T) => {
    const exact = mine.indexOf(lang(v));
    if (exact >= 0) return exact;
    const near = mine.findIndex((l) => l.split("-")[0] === lang(v).split("-")[0]);
    return near >= 0 ? mine.length + near : 2 * mine.length;
  };
  return [...voices].sort((a, b) => rank(a) - rank(b) || Number(b.localService) - Number(a.localService) || lang(a).localeCompare(lang(b)) || a.name.localeCompare(b.name));
}

/** The voice to begin with. Never an online one, because those send the text away. */
export function firstVoice<T extends VoiceInfo>(sorted: T[], languages: readonly string[]): T | null {
  const local = sorted.filter((v) => v.localService);
  const mine = languages.map((l) => l.split("-")[0]!.toLowerCase());
  return local.find((v) => mine.includes(lang(v).split("-")[0]!)) ?? local.find((v) => v.default) ?? local[0] ?? null;
}

/** About how long it takes to read, in seconds. Most voices say around 165 words a minute at normal speed. */
export const readingSeconds = (text: string, rate: number) => ((text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0) / 165 / rate) * 60;
