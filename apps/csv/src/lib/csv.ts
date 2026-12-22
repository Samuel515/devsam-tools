// Reads and writes CSV, following RFC 4180 and what spreadsheets do in practice.
import { show, type Cell, type Table } from "./table.ts";

export const DELIMITERS = [",", ";", "\t", "|"] as const;

/** Splits text into rows. Stops after `most` rows. */
export function parseCsv(text: string, delimiter: string, most = Infinity): { rows: string[][]; /** Line of a quote that's never closed. */ open: number } {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", at = 0, open = 0, quoted = false;
  const end = text.length;
  const finish = () => {
    row.push(cell);
    // Empty lines aren't rows.
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
    cell = "";
    quoted = false;
  };
  while (at < end && rows.length < most) {
    if (text[at] === '"' && cell === "") {
      const from = at++;
      quoted = true;
      for (;;) {
        const q = text.indexOf('"', at);
        if (q < 0) {
          open = text.slice(0, from).split(/\r\n|\r|\n/).length;
          cell += text.slice(at);
          at = end;
          break;
        }
        cell += text.slice(at, q);
        at = q + 1;
        if (text[at] !== '"') break;
        cell += '"';
        at++;
      }
      // A quoted empty value on its own line is still a row.
      if (cell === "" && row.length === 0 && (at >= end || text[at] === "\n" || text[at] === "\r")) {
        rows.push([""]);
        quoted = false;
        if (text[at] === "\r") at++;
        if (text[at] === "\n") at++;
        continue;
      }
    }
    let to = at;
    while (to < end && text[to] !== delimiter && text[to] !== "\n" && text[to] !== "\r") to++;
    cell += text.slice(at, to);
    at = to;
    if (at >= end) break;
    if (text[at] === delimiter) {
      row.push(cell);
      cell = "";
      quoted = false;
      at++;
      if (at >= end) row.push("");
    } else {
      if (text[at] === "\r" && text[at + 1] === "\n") at++;
      at++;
      finish();
    }
  }
  if (rows.length < most) {
    // The last value can be empty and in quotes, with no line break after it.
    if (cell !== "" || quoted) finish();
    else if (row.length) rows.push(row);
  }
  return { rows, open };
}

/** Picks the separator that splits the first rows into the most columns, evenly. */
export function sniff(text: string): string {
  const start = text.slice(0, 100_000);
  let best = ",", score = 0;
  for (const d of DELIMITERS) {
    const { rows } = parseCsv(start, d, 30);
    // The last row may have been cut off.
    const sample = rows.length > 2 && start.length < text.length ? rows.slice(0, -1) : rows;
    const width = sample[0]?.length ?? 0;
    if (width < 2) continue;
    const even = sample.filter((r) => r.length === width).length / sample.length;
    const s = even * even * Math.min(width, 50);
    if (s > score) [best, score] = [d, s];
  }
  return best;
}

export function readCsv(text: string, delimiter?: string): { rows: string[][]; delimiter: string; open: number } {
  text = text.replace(/^\ufeff/, "");
  // Excel's own way of naming the separator.
  const named = /^"?sep=(.)"?(\r\n|\r|\n)/i.exec(text);
  if (named) text = text.slice(named[0].length);
  const d = delimiter ?? named?.[1] ?? sniff(text);
  return { ...parseCsv(text, d), delimiter: d };
}

/** Gives the text in pieces, because one string can't hold very large files. */
export function writeCsv(t: Table, delimiter: string): string[] {
  const risky = new RegExp(`["\\r\\n${delimiter === "\t" ? "\\t" : `\\${delimiter}`}]|^\\s|\\s$`);
  const line = (r: Cell[]) => {
    const out = r.map((c) => {
      const s = show(c);
      return risky.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
    });
    // Otherwise a row holding one empty value would be an empty line, and get lost.
    return out.length === 1 && out[0] === "" ? '""' : out.join(delimiter);
  };
  const all = t.head ? [t.head, ...t.rows] : t.rows;
  const parts: string[] = [];
  for (let i = 0; i < all.length; i += 5000) parts.push(all.slice(i, i + 5000).map(line).join("\r\n") + "\r\n");
  return parts;
}
