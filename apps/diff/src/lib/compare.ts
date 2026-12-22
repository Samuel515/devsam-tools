// Compares two texts line by line, then word by word inside lines that changed.
import { diffArrays, diffWordsWithSpace } from "diff";

export type Part = { text: string; changed: boolean };
export type Side = { /** Line number, from 1. */ n: number; parts: Part[] };
/** One line of the result. "change" has both sides. */
export type Row = { kind: "same" | "change" | "add" | "remove"; left?: Side; right?: Side };
export type Options = { ignoreCase: boolean; ignoreSpace: boolean };
export type Result = { rows: Row[]; added: number; removed: number; changed: number; /** The texts are the same apart from what was ignored. */ same: boolean; endings: boolean };

export const linesOf = (text: string) => (text === "" ? [] : text.split(/\r\n|\r|\n/));

/** Comparing stops after this long, so two huge unrelated texts can't run forever. */
const LIMIT = 8000;
/** Words in very long lines, such as minified code, aren't compared. */
const LONG_LINE = 5000;

const whole = (n: number, text: string, changed: boolean): Side => ({ n, parts: [{ text, changed }] });

/** Marks the words that differ, or the whole line if the two have little in common. */
export function words(a: string, b: string, ignoreCase: boolean): [Part[], Part[]] {
  const all: [Part[], Part[]] = [[{ text: a, changed: true }], [{ text: b, changed: true }]];
  if (a.length + b.length > LONG_LINE) return all;
  const left: Part[] = [], right: Part[] = [];
  let shared = 0, from = 0;
  const push = (to: Part[], text: string, changed: boolean) => {
    const last = to.at(-1);
    if (last?.changed === changed) last.text += text;
    else if (text) to.push({ text, changed });
  };
  for (const c of diffWordsWithSpace(a, b, { ignoreCase })) {
    if (c.added) push(right, c.value, true);
    else {
      // With ignoreCase the library gives the new text for shared parts, so the old text is read from the source.
      const old = a.slice(from, from + c.value.length);
      from += c.value.length;
      push(left, old, !!c.removed);
      if (!c.removed) {
        push(right, c.value, false);
        shared += c.value.trim().length;
      }
    }
  }
  return shared * 4 < Math.max(a.trim().length, b.trim().length) ? all : [left, right];
}

export function compare(a: string, b: string, o: Options): Result | null {
  const left = linesOf(a), right = linesOf(b);
  const key = (s: string) => {
    if (o.ignoreSpace) s = s.trim().replace(/\s+/g, " ");
    return o.ignoreCase ? s.toLowerCase() : s;
  };
  const parts = diffArrays(left.map(key), right.map(key), { timeout: LIMIT });
  if (!parts) return null;
  const rows: Row[] = [];
  let i = 0, j = 0, added = 0, removed = 0, changed = 0;
  for (let p = 0; p < parts.length; p++) {
    const part = parts[p]!;
    if (!part.added && !part.removed) {
      for (let k = 0; k < part.value.length; k++, i++, j++) rows.push({ kind: "same", left: whole(i + 1, left[i]!, false), right: whole(j + 1, right[j]!, false) });
      continue;
    }
    // A removed block next to an added one is a change. The library can give them in either order.
    const next = parts[p + 1];
    const pair = next && !!next.added !== !!part.added && !!next.removed !== !!part.removed ? next : undefined;
    if (pair) p++;
    const out = (part.removed ? part.value.length : 0) + (pair?.removed ? pair.value.length : 0);
    const into = (part.added ? part.value.length : 0) + (pair?.added ? pair.value.length : 0);
    for (let k = 0; k < Math.max(out, into); k++) {
      const l = k < out ? left[i]! : undefined, r = k < into ? right[j]! : undefined;
      if (l !== undefined && r !== undefined) {
        const [x, y] = words(l, r, o.ignoreCase);
        rows.push({ kind: "change", left: { n: ++i, parts: x }, right: { n: ++j, parts: y } });
        changed++;
      } else if (l !== undefined) {
        rows.push({ kind: "remove", left: whole(++i, l, true) });
        removed++;
      } else {
        rows.push({ kind: "add", right: whole(++j, r!, true) });
        added++;
      }
    }
  }
  const crlf = (s: string) => /\r\n/.test(s);
  return { rows, added, removed, changed, same: !added && !removed && !changed, endings: a !== "" && b !== "" && /\n/.test(a) && /\n/.test(b) && crlf(a) !== crlf(b) };
}

export type Block = { hidden: false; rows: Row[] } | { hidden: true; rows: Row[]; id: number };
/** Folds long stretches of unchanged lines, leaving a few around each change. */
export function fold(rows: Row[], around = 3): Block[] {
  const near = new Uint8Array(rows.length);
  rows.forEach((r, i) => {
    if (r.kind !== "same") near.fill(1, Math.max(0, i - around), i + around + 1);
  });
  const out: Block[] = [];
  for (let i = 0; i < rows.length; ) {
    let end = i;
    while (end < rows.length && near[end] === near[i]) end++;
    const part = rows.slice(i, end);
    // Folding one or two lines would save no space.
    if (!near[i] && part.length > 3) out.push({ hidden: true, rows: part, id: i });
    else if (out.at(-1)?.hidden === false) out.at(-1)!.rows.push(...part);
    else out.push({ hidden: false, rows: part });
    i = end;
  }
  return out;
}
