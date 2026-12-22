// Runs a regular expression with the browser's own engine.
export type Match = { index: number; text: string; /** In order. undefined means the group took no part. */ groups: (string | undefined)[]; names: Record<string, string | undefined> };
export type Result = { matches: Match[]; /** There were more than the page shows. */ more: boolean; replaced?: string };

/** Enough to read. More would only slow the page down. */
export const MOST = 2000;

export function run(pattern: string, flags: string, text: string, replacement?: string): Result {
  const re = new RegExp(pattern, flags);
  const matches: Match[] = [];
  let more = false;
  const add = (m: RegExpExecArray) => matches.push({ index: m.index, text: m[0], groups: m.slice(1), names: { ...m.groups } });
  if (re.global) {
    for (const m of text.matchAll(re)) {
      if (matches.length === MOST) {
        more = true;
        break;
      }
      add(m);
    }
  } else {
    const m = re.exec(text);
    if (m) add(m);
  }
  re.lastIndex = 0;
  return { matches, more, replaced: replacement === undefined ? undefined : text.replace(re, replacement) };
}

/** A longer text is only shown up to here, because drawing all of it is slow. */
export const SHOWN = 50_000;

export type Piece = { text: string; /** Which match this is part of, or -1. */ match: number };
/** Cuts the text into matched and unmatched pieces. Empty matches get an empty piece. */
export function pieces(text: string, matches: Match[]): Piece[] {
  const out: Piece[] = [];
  let at = 0;
  matches.forEach((m, i) => {
    if (m.index > at) out.push({ text: text.slice(at, m.index), match: -1 });
    out.push({ text: m.text, match: i });
    at = m.index + m.text.length;
  });
  if (at < text.length) out.push({ text: text.slice(at), match: -1 });
  return out;
}

/** People often paste a whole expression, such as /abc/gi. */
export function unwrap(value: string): { pattern: string; flags: string } | null {
  const m = value.trim().match(/^\/([\s\S]+)\/([dgimsuvy]*)$/);
  return m && new Set(m[2]).size === m[2]!.length ? { pattern: m[1]!, flags: m[2]! } : null;
}

/** The expression as it's written in code. */
export const literal = (pattern: string, flags: string) => {
  try {
    return `/${new RegExp(pattern, flags).source}/${flags}`;
  } catch {
    return "";
  }
};
