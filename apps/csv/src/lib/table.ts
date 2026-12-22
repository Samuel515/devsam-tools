// The shape every format is read into and written from.

/** A number kept exactly as it was written, so 12.50 doesn't turn into 12.5. */
export class Num {
  readonly raw: string;
  constructor(raw: string) {
    this.raw = raw;
  }
}
export type Cell = string | boolean | Num | null;
/** `head` is null when the first row is data. Every row is as long as the widest one. */
export type Table = { head: string[] | null; rows: Cell[][]; width: number; /** Rows that were shorter or longer than the rest. */ uneven: number };

export const show = (c: Cell): string => (c === null ? "" : c instanceof Num ? c.raw : String(c));

export function toTable(rows: Cell[][], header: boolean): Table {
  let width = 0;
  for (const r of rows) width = Math.max(width, r.length);
  const usual = rows[0]?.length ?? 0;
  let uneven = 0;
  const full = rows.map((r) => {
    if (r.length !== usual) uneven++;
    return r.length === width ? r : [...r, ...Array<Cell>(width - r.length).fill(null)];
  });
  return header && full.length ? { head: full[0]!.map(show), rows: full.slice(1), width, uneven } : { head: null, rows: full, width, uneven };
}

/** Column names that are never blank and never repeat, which JSON needs. */
export function names(head: string[]): string[] {
  const used = new Set<string>();
  return head.map((h, i) => {
    const base = h.trim() || `Column ${i + 1}`;
    let name = base;
    for (let n = 2; used.has(name); n++) name = `${base} ${n}`;
    used.add(name);
    return name;
  });
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?$/;
/** Spreadsheets keep 15 digits. Longer whole numbers, such as card and account numbers, would be changed. */
export const isNumber = (s: string) => NUMBER.test(s) && (s.length <= 15 || s.replace("-", "").split(".")[0]!.length <= 15);

export function isDate(s: string): boolean {
  if (s.length !== 10 || !/^\d{4}-\d\d-\d\d$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  // JavaScript turns 30 February into 2 March, so the parts are compared.
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
}

/**
 * Turns text into numbers and true or false. A column only changes if every value in it fits,
 * so a list of phone numbers or postcodes stays text even if some of them look like numbers.
 */
export function recognise(t: Table): Table {
  const kind = Array.from({ length: t.width }, (_, c) => {
    let number = true, yes = true, any = false;
    for (const r of t.rows) {
      const v = r[c];
      if (v === null || v === undefined || v === "") continue;
      any = true;
      if (typeof v !== "string") return "";
      number &&= isNumber(v);
      yes &&= /^(true|false)$/i.test(v);
      if (!number && !yes) return "";
    }
    return any ? (number ? "number" : "yes") : "";
  });
  if (!kind.some(Boolean)) return t;
  const rows = t.rows.map((r) =>
    r.map((v, c) => {
      if (!kind[c] || typeof v !== "string") return v;
      if (v === "") return null;
      return kind[c] === "number" ? new Num(v) : v.toLowerCase() === "true";
    }),
  );
  return { ...t, rows };
}
