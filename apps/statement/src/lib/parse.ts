// Turns the positioned text of a bank statement into transactions, then checks the arithmetic.
// Money is held in kobo (integers) so the checks are exact.

/** One piece of text. x is the left edge; y grows down the page. */
export type Item = { text: string; x: number; y: number; w: number };
export type Page = Item[];

export type Check = "ok" | "mismatch" | "unchecked";
export type Txn = {
  page: number;
  /** ISO date, or "" when it couldn't be read. */
  date: string;
  time: string;
  description: string;
  reference: string;
  debit: number;
  credit: number;
  balance: number | null;
  check: Check;
};
/** One account table. Some statements hold several, such as a wallet and a savings account. */
export type Section = {
  txns: Txn[];
  hasBalance: boolean;
  newestFirst: boolean;
  opening: number | null;
  closing: number | null;
  totalDebit: number;
  totalCredit: number;
  /** The bank's own summary, and whether our totals agree with it. */
  stated: Stated;
  totals: "match" | "differ" | "unknown";
  mismatches: number;
};
export type Statement = { sections: Section[]; hasText: boolean };

type Kind = "date" | "valueDate" | "time" | "description" | "reference" | "debit" | "credit" | "amount" | "balance" | "type" | "other";
type Col = { kind: Kind; x0: number; x1: number };
type Line = { y: number; items: Item[] };

// ---------- Values ----------

const MONEY = /^[+\-−–]?\s*(?:₦|NGN|N)?\s*[+\-−–]?\s*\(?\s*(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?\s*\)?\s*(?:CR|DR)?$/i;

/** "₦1,234.50" -> 123450. Brackets, a minus sign and DR are negative. Null when it isn't money. */
export function parseMoney(s: string): number | null {
  const t = s.trim();
  if (!MONEY.test(t)) return null;
  const [whole = "0", frac = ""] = t.replace(/[^\d.]/g, "").split(".");
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return /[-−–(]|DR$/i.test(t) && kobo ? -kobo : kobo;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const DATE =
  /(\d{4})[-/. ]+(\d{1,2}|[A-Za-z]{3,9})[-/. ]+(\d{1,2})(?!\d)|(\d{1,2})(?:st|nd|rd|th)?[-/. ]*([A-Za-z]{3,9})[-/., ]*(\d{4}|\d{2})(?!\d)|([A-Za-z]{3,9})[. ]+(\d{1,2})(?:st|nd|rd|th)?,? +(\d{4})(?!\d)|(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})(?!\d)/;
const TIME = /(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)?/i;

type RawDate = { y: number; a: number; b: number; numeric: boolean };

function readDate(s: string): RawDate | null {
  const m = DATE.exec(s);
  if (!m || m.index > 0) return null;
  const month = (t: string) => (/^\d/.test(t) ? Number(t) : MONTHS.indexOf(t.slice(0, 3).toLowerCase()) + 1);
  const year = (t: string) => (t.length === 2 ? 2000 + Number(t) : Number(t));
  let r: RawDate;
  // Named months and year-first dates are unambiguous: a = day, b = month.
  if (m[1]) r = { y: Number(m[1]), a: Number(m[3]), b: month(m[2]!), numeric: false };
  else if (m[4]) r = { y: year(m[6]!), a: Number(m[4]), b: month(m[5]!), numeric: false };
  else if (m[7]) r = { y: Number(m[9]), a: Number(m[8]), b: month(m[7]), numeric: false };
  else r = { y: year(m[12]!), a: Number(m[10]), b: Number(m[11]), numeric: true };
  const [lo, hi] = [Math.min(r.a, r.b), Math.max(r.a, r.b)];
  if (lo < 1 || lo > 12 || hi > 31 || r.y < 1990 || r.y > 2100 || (!r.numeric && r.b > 12) || r.b < 1) return null;
  return r;
}

const iso = (r: RawDate, monthFirst: boolean) => {
  const [d, m] = r.numeric && monthFirst ? [r.b, r.a] : [r.a, r.b];
  const date = new Date(Date.UTC(r.y, m - 1, d));
  return date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? date.toISOString().slice(0, 10) : "";
};

function readTime(s: string): string {
  const m = TIME.exec(s);
  if (!m) return "";
  let h = Number(m[1]);
  if (m[4]) h = (h % 12) + (m[4].toUpperCase() === "PM" ? 12 : 0);
  return h < 24 && Number(m[2]) < 60 ? `${String(h).padStart(2, "0")}:${m[2]}:${m[3] ?? "00"}` : "";
}

/** 03/04 can be March or April. Use a day above 12 to decide, then whichever keeps the list in order. */
function isMonthFirst(dates: RawDate[]): boolean {
  const n = dates.filter((d) => d.numeric);
  if (n.some((d) => d.a > 12)) return false;
  if (n.some((d) => d.b > 12)) return true;
  const turns = (mf: boolean) => {
    let up = 0;
    let down = 0;
    for (let i = 1; i < n.length; i++) {
      const [p, c] = [iso(n[i - 1]!, mf), iso(n[i]!, mf)];
      if (c > p) up++;
      if (c < p) down++;
    }
    return Math.min(up, down);
  };
  return turns(true) < turns(false);
}

// ---------- Layout ----------

const centre = (i: { x: number; w: number }) => i.x + i.w / 2;
const textOf = (items: Item[]) => items.map((i) => i.text).join(" ").replace(/\s+/g, " ").trim();

function toLines(page: Page): Line[] {
  const lines: Line[] = [];
  for (const i of [...page].filter((p) => p.text.trim()).sort((a, b) => a.y - b.y || a.x - b.x)) {
    const last = lines.at(-1);
    if (last && i.y - last.y <= 2.5) last.items.push(i);
    else lines.push({ y: i.y, items: [i] });
  }
  for (const l of lines) l.items.sort((a, b) => a.x - b.x);
  return lines;
}

const HEADERS: [Kind, RegExp][] = [
  ["valueDate", /^(value|val|effective|posting|post)\.? ?date$/],
  ["date", /^((trans(action)?|txn|tran|entry)\.? ?)?date( ?(&|and|\/)? ?time)?$|^trans(action)?\.? ?time$/],
  ["time", /^time$/],
  ["debit", /^((?:settlement )?debits?|withdrawals?|money out|paid out|debit amount|dr)( ?\(.*\))?$/],
  ["credit", /^((?:settlement )?credits?|deposits?|lodge?ments?|money in|paid in|credit amount|cr)( ?\(.*\))?$/],
  ["balance", /^((running|closing|available|ledger|account|current) )?balance( after( transaction)?)?( ?\(.*\))?$/],
  ["amount", /^((transaction|trans\.?) )?amount( ?\(.*\))?$/],
  ["reference", /^((transaction|trans\.?|txn|payment|session) ?)?(reference|ref\.?|id)( ?(no|number|id)\.?)?$/],
  ["description", /^((transaction|trans\.?) )?(descriptions?|narrations?|particulars|remarks?|details?)$/],
  ["type", /^(dr ?\/ ?cr|cr ?\/ ?dr|((transaction|trans\.?) )?type)$/],
  ["other", /^(channels?|cheque( no\.?)?|chq( no\.?)?|status|counterparty|branch( code)?|originating branch|s\/?n|instrument( no\.?)?)$/],
];

const kindOf = (label: string) => HEADERS.find(([, re]) => re.test(label.toLowerCase().trim()))?.[0];

/** Reads a table header from a line, joining words that were drawn separately ("Value" "Date"). */
function headerFrom(items: Item[]): Col[] | null {
  const cols: Col[] = [];
  for (let i = 0; i < items.length; ) {
    let hit: { kind: Kind; to: number } | null = null;
    for (let j = i; j < Math.min(items.length, i + 4); j++) {
      const prev = items[j - 1];
      if (j > i && prev && items[j]!.x - (prev.x + prev.w) > 12) break;
      const kind = kindOf(textOf(items.slice(i, j + 1)));
      if (kind) hit = { kind, to: j };
    }
    if (hit) {
      const end = items[hit.to]!;
      cols.push({ kind: hit.kind, x0: items[i]!.x, x1: end.x + end.w });
      i = hit.to + 1;
    } else {
      // An unknown heading still marks out a column, so its contents stay out of the ones we read.
      cols.push({ kind: "other", x0: items[i]!.x, x1: items[i]!.x + items[i]!.w });
      i++;
    }
  }
  const has = (k: Kind) => cols.some((c) => c.kind === k);
  if (!has("date") && has("valueDate")) cols.find((c) => c.kind === "valueDate")!.kind = "date";
  if (has("debit") && has("credit")) for (const c of cols) if (c.kind === "amount") c.kind = "other";
  return has("date") && (has("amount") || (has("debit") && has("credit"))) ? cols : null;
}

/** A header can wrap onto two or three lines ("Trans." above "Date"). Returns the columns and lines used. */
function headerAt(lines: Line[], i: number): { cols: Col[]; used: number } | null {
  let best: { cols: Col[]; used: number } | null = null;
  for (let n = 1; n <= 3 && i + n <= lines.length; n++) {
    const group = lines.slice(i, i + n);
    if (n > 1 && group[n - 1]!.y - group[n - 2]!.y > 16) break;
    if (n > 1 && group[n - 1]!.items.some((x) => readDate(x.text) || /\d/.test(x.text))) break;
    const stacks: Item[] = [];
    for (const item of group.flatMap((l) => l.items)) {
      const over = n > 1 && stacks.find((s) => item.x < s.x + s.w && s.x < item.x + item.w && s.y < item.y - 2);
      if (over) {
        const right = Math.max(over.x + over.w, item.x + item.w);
        over.x = Math.min(over.x, item.x);
        over.w = right - over.x;
        over.text += " " + item.text;
        over.y = item.y;
      } else stacks.push({ ...item });
    }
    const cols = headerFrom(stacks.sort((a, b) => a.x - b.x));
    const known = (c: Col[]) => c.filter((x) => x.kind !== "other").length;
    if (cols && (!best || known(cols) > known(best.cols))) best = { cols, used: n };
  }
  return best;
}

const MONEY_KINDS: Kind[] = ["debit", "credit", "amount", "balance"];

/** The column an item sits in. Overlap with the heading wins, then the closest heading. */
function columnFor(item: Item, cols: Col[], only?: Kind[]): Col | null {
  let best: Col | null = null;
  let score = Infinity;
  for (const c of cols) {
    if (only && !only.includes(c.kind)) continue;
    const overlap = Math.min(item.x + item.w, c.x1) - Math.max(item.x, c.x0);
    const d = overlap > 0 ? -overlap : Math.min(Math.abs(item.x - c.x0), Math.abs(item.x + item.w - c.x1), Math.abs(centre(item) - (c.x0 + c.x1) / 2));
    if (d < score) {
      score = d;
      best = c;
    }
  }
  return best;
}

/** Text is left-aligned, so it belongs to the last heading that starts at or before it. */
function textColumn(item: Item, cols: Col[]): Col {
  const overlapping = cols.filter((c) => item.x < c.x1 && c.x0 < item.x + item.w && Math.abs(c.x0 - item.x) < 6);
  return overlapping[0] ?? [...cols].reverse().find((c) => c.x0 <= item.x + 6) ?? cols[0]!;
}

// ---------- Rows ----------

type Cells = Partial<Record<Kind, Item[]>>;
type Row = { page: number; raw: RawDate; cells: Cells };
/** Figures the bank prints in its own summary. */
export type Stated = { opening?: number; closing?: number; debit?: number; credit?: number };
type Table = {
  rows: Row[];
  cols: Col[];
  opening: number | null;
  stated: Stated;
  /** Line gaps seen inside and between rows, and whether cells are centred (text above the date line). */
  inner: number[];
  outer: number[];
  centred: boolean;
  /** Text at the foot of a page that belongs to the first row of the next. */
  carry: Line[];
};

const FOOTER = /^(page \d+|\d+ of \d+|printed (on|by)|generated (on|by)|this is (a|an) |disclaimer|thank you|for enquiries|for more information)/i;
const SUMMARY = /^(grand )?(sub)?totals?\b|^(opening|closing) balance\b|^balance (b\/?f|c\/?f|brought|carried)/i;

function place(line: Line, cols: Col[], cells: Cells) {
  for (const item of line.items) {
    const money = parseMoney(item.text);
    const dash = /^[-–—]+$/.test(item.text.trim());
    const byMoney = money !== null || dash ? columnFor(item, cols) : null;
    const col = byMoney && MONEY_KINDS.includes(byMoney.kind) ? byMoney : textColumn(item, cols);
    if (dash && MONEY_KINDS.includes(col.kind)) continue;
    // Long text can run under a money heading. Keep it with the description.
    const kind = MONEY_KINDS.includes(col.kind) && money === null ? "description" : col.kind;
    (cells[kind] ??= []).push(item);
  }
}

const dateText = (line: Line, cols: Col[]) => textOf(line.items.filter((i) => textColumn(i, cols).kind === "date"));
const DATE_START = /^(\d{4}[-/.]|\d{1,2}(st|nd|rd|th)?[-/. ]|\d{1,2}$|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b)/i;

/** The date starting on a line. Narrow columns wrap it ("2026-" "01-" "05T10:"), so it can take up to four lines. */
function dateAt(lines: Line[], i: number, cols: Col[]): { raw: RawDate; to: number } | null {
  let text = dateText(lines[i]!, cols);
  if (!text) return null;
  const whole = readDate(text);
  if (whole) return { raw: whole, to: i };
  if (!DATE_START.test(text)) return null;
  let parts = 1;
  let y = lines[i]!.y;
  for (let j = i + 1; j < lines.length && parts < 4 && lines[j]!.y - y <= 20; j++) {
    const more = dateText(lines[j]!, cols);
    if (!more) continue;
    if (readDate(more)) return null;
    text += " " + more;
    parts++;
    y = lines[j]!.y;
    const raw = readDate(text);
    if (raw) return { raw, to: j };
  }
  return null;
}

/** When a page break cuts through a wrapped date, moves the start of that row onto the next page. */
function joinSplitRows(pages: Line[][], p: number, cols: Col[]) {
  const [lines, next] = [pages[p]!, pages[p + 1]];
  const top = next?.find((l) => dateText(l, cols));
  if (!next || !top || top.y - next[0]!.y > 20 || !/^\d{1,2}([-T:]|$)/.test(dateText(top, cols)) || readDate(dateText(top, cols))) return;
  if (dateAt(next, next.indexOf(top), cols)) return;
  let start = lines.length - 1;
  while (start >= 0 && !/^\d{4}[-/.]/.test(dateText(lines[start]!, cols))) start--;
  if (start < 0 || lines.at(-1)!.y - lines[start]!.y > 60) return;
  // Text in other columns can start just above the date.
  while (start > 0 && lines[start]!.y - lines[start - 1]!.y < 10 && !dateText(lines[start - 1]!, cols)) start--;
  const moved = lines.splice(start);
  const shift = next[0]!.y - 6 - moved.at(-1)!.y;
  next.unshift(...moved.map((l) => ({ y: l.y + shift, items: l.items })));
}

const STATED: [keyof Stated, RegExp][] = [
  ["opening", /^opening balance:?/i],
  ["closing", /^closing balance:?/i],
  ["debit", /^(total (debits?|money out|withdrawals?)|debits:):?/i],
  ["credit", /^(total (credits?|money in|deposits?|lodge?ments?)|credits:):?/i],
];

/** Reads the summary above a table. A value follows its label, on the same line or just below. */
function readStated(lines: Line[]): Stated {
  const out: Stated = {};
  lines.forEach((line, i) => {
    line.items.forEach((item, k) => {
      const hit = STATED.find(([, re]) => re.test(item.text.trim()));
      if (!hit) return;
      const rest = item.text.trim().replace(hit[1], "").trim();
      const money = (items: Item[]) => {
        const text = textOf(items);
        return items.length && /\d/.test(text) ? parseMoney(text) : null;
      };
      const right = line.items.slice(k + 1, k + 3);
      const below = lines[i + 1];
      const under = below && below.y - line.y <= 18 ? below.items.filter((b) => b.x >= item.x - 3 && b.x < item.x + Math.max(item.w, 40)) : [];
      const value = rest ? parseMoney(rest) : (money(right.slice(0, 1)) ?? money(right) ?? money(under));
      if (value !== null) out[hit[0]] = value;
    });
  });
  return out;
}

function readRows(pages: Page[]): Table[] {
  const tables: Table[] = [];
  const all = pages.map(toLines);
  let cols: Col[] | null = null;
  let seen: Line[] = [];

  all.forEach((lines, p) => {
    let rowsOnPage = 0;
    let top = true;
    for (let i = 0; i < lines.length; ) {
      const h = headerAt(lines, i);
      if (h) {
        const same = cols && cols.length === h.cols.length && cols.every((c, k) => c.kind === h.cols[k]!.kind);
        // A repeated heading at the top of a page continues the table. Part-way down, it starts another account.
        if (!same || rowsOnPage > 0) {
          tables.push({ rows: [], cols: h.cols, opening: null, stated: readStated(seen), inner: [], outer: [], centred: false, carry: [] });
        }
        seen = [];
        cols = h.cols;
        i += h.used;
      }
      if (!cols) {
        seen.push(lines[i]!);
        i++;
        continue;
      }
      let end = i;
      while (end < lines.length && !headerAt(lines, end)) end++;
      if (end === lines.length) {
        joinSplitRows(all, p, cols);
        end = lines.length;
      }
      const block = lines.slice(i, end);
      seen.push(...block);
      // Lines above a repeated heading are the bank's letterhead, not the end of the last row.
      rowsOnPage += readBlock(block, cols, p + 1, tables.at(-1)!, top && !h && end === lines.length);
      top = false;
      i = Math.max(end, i + (h ? 0 : 1));
    }
  });
  return tables.filter((t) => t.rows.length);
}

/** Groups the lines under a heading into rows. Each row has one date; the rest is wrapped text. */
function readBlock(all: Line[], cols: Col[], page: number, table: Table, continues: boolean): number {
  const lines = all.filter((line) => {
    const text = textOf(line.items);
    if (dateText(line, cols) && readDate(dateText(line, cols))) return true;
    if (/^(opening balance|balance (b\/?f|brought))/i.test(text) && table.opening === null && !table.rows.length) {
      const v = [...line.items].reverse().map((x) => parseMoney(x.text)).find((x) => x !== null);
      if (v !== undefined) table.opening = v;
    }
    return !SUMMARY.test(text) && !FOOTER.test(text);
  });

  const anchors: { from: number; to: number; row: Row }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const d = dateAt(lines, i, cols);
    if (!d) continue;
    anchors.push({ from: i, to: d.to, row: { page, raw: d.raw, cells: {} } });
    i = d.to;
  }
  if (!anchors.length) return 0;

  const gap = (i: number) => lines[i]!.y - lines[i - 1]!.y;
  const first = anchors[0]!;
  const last = anchors.at(-1)!;
  const dateLine = first.from;
  // Rows are further apart than the lines inside them, so each row ends at the widest gap before the next date.
  // When the gaps are equal, the text belongs to the date above it.
  anchors.slice(1).forEach((next, k) => {
    const prev = anchors[k]!;
    const [a, b] = [prev.to, next.from];
    let cut = b;
    for (let i = b - 1; i > a; i--) if (gap(i) > gap(cut) + 1) cut = i;
    for (let i = a + 1; i <= b; i++) if (i !== cut) table.inner.push(gap(i));
    table.outer.push(gap(cut));
    if (cut < b) table.centred = true;
    prev.to = cut - 1;
    next.from = cut;
  });

  const sorted = [...table.inner].sort((a, b) => a - b);
  const reach = sorted.length ? sorted[Math.floor((sorted.length - 1) * 0.9)]! * 1.25 + 1 : 14;
  while (last.to + 1 < lines.length && gap(last.to + 1) <= reach) last.to++;
  if (table.centred) while (first.from > 0 && gap(first.from) <= reach) first.from--;
  // What's left at the top of a page finishes the last row of the page before.
  const before = table.rows.at(-1);
  if (continues && before) {
    for (let i = 0; i < (table.centred ? first.from : dateLine); i++) {
      if (i > 0 && gap(i) > reach) break;
      place(lines[i]!, cols, before.cells);
    }
  }

  // A centred row can start with text at the foot of one page and have its date on the next.
  for (const line of table.carry) place(line, cols, first.row.cells);
  table.carry = [];
  const tail = lines.slice(last.to + 1);
  const between = [...table.outer].sort((a, b) => a - b)[Math.floor(table.outer.length / 2)] ?? 0;
  const isText = (l: Line) => l.items.every((i) => textColumn(i, cols).kind === "description");
  if (table.centred && tail.length && tail.every(isText) && tail.every((_, i) => gap(last.to + 1 + i) <= (i ? reach : between * 1.2))) table.carry = tail;

  for (const { from, to, row } of anchors) {
    for (const line of lines.slice(from, to + 1)) place(line, cols, row.cells);
    table.rows.push(row);
  }
  return anchors.length;
}

// ---------- Transactions ----------

const moneyIn = (items?: Item[]) => {
  for (const i of items ?? []) {
    const v = parseMoney(i.text);
    if (v !== null) return v;
  }
  return null;
};

/** Rows this many seconds apart may be listed out of order. */
const BURST = 120;

function toSection(table: Table): Section {
  const { rows, cols } = table;
  const monthFirst = isMonthFirst(rows.map((r) => r.raw));
  const hasBalance = cols.some((c) => c.kind === "balance");
  let opening = table.opening;
  const unsigned = new Set<Txn>();

  const txns: Txn[] = [];
  for (const r of rows) {
    const { cells } = r;
    const description = textOf(cells.description ?? []);
    const balance = moneyIn(cells.balance);
    let debit = Math.abs(moneyIn(cells.debit) ?? 0);
    let credit = Math.abs(moneyIn(cells.credit) ?? 0);
    const amount = moneyIn(cells.amount);
    // A dated "Opening balance" line is a starting point, not a transaction.
    if (!debit && !credit && !amount) {
      if (/opening balance|balance (b\/?f|brought)/i.test(description)) {
        opening ??= balance;
        continue;
      }
      if (/closing balance|balance (c\/?f|carried)/i.test(description)) continue;
    }
    const t: Txn = {
      page: r.page,
      date: iso(r.raw, monthFirst),
      // A wrapped time reads "10: 30:15".
      time: readTime(textOf([...(cells.date ?? []), ...(cells.time ?? [])]).replace(/: +/g, ":")),
      description,
      reference: (cells.reference ?? []).map((i) => i.text.trim()).join(""),
      debit,
      credit,
      balance,
      check: "unchecked",
    };
    if (amount !== null) {
      const raw = textOf(cells.amount ?? []);
      const type = textOf(cells.type ?? []);
      if (amount < 0 || /^(dr|debit|money out)$/i.test(type)) debit = Math.abs(amount);
      else if (/^\s*(₦|NGN|N)?\s*\+|CR$/i.test(raw) || /^(cr|credit|money in)$/i.test(type)) credit = amount;
      else {
        credit = amount;
        unsigned.add(t);
      }
      Object.assign(t, { debit, credit });
    }
    txns.push(t);
  }

  const newestFirst = isNewestFirst(txns);
  const order = newestFirst ? [...txns].reverse() : txns;
  // With signs elsewhere in the column, a bare amount is money in. With none, the balance decides.
  const signsKnown = txns.some((t) => t.debit > 0 && !unsigned.has(t));
  const either = (t: Txn) => unsigned.has(t) && !signsKnown;
  opening ??= table.stated.opening ?? null;

  const chain = inBalanceOrder(order, opening, either);
  let prev = opening;
  for (const t of chain) {
    if (t.balance === null) {
      prev = null;
      continue;
    }
    if (prev !== null) {
      if (either(t) && prev - t.credit === t.balance) {
        t.debit = t.credit;
        t.credit = 0;
      }
      t.check = prev + t.credit - t.debit === t.balance ? "ok" : "mismatch";
    }
    prev = t.balance;
  }
  for (const t of txns) if (!t.date || (!t.debit && !t.credit)) t.check = "mismatch";

  const start = chain[0];
  const totalDebit = txns.reduce((s, t) => s + t.debit, 0);
  const totalCredit = txns.reduce((s, t) => s + t.credit, 0);
  const closing = chain.at(-1)?.balance ?? null;
  const { stated } = table;
  const pairs: [number | undefined, number | null][] = [
    [stated.debit === undefined ? undefined : Math.abs(stated.debit), totalDebit],
    [stated.credit, totalCredit],
    [stated.closing, hasBalance ? closing : null],
  ];
  const known = pairs.filter(([a, b]) => a !== undefined && b !== null);
  return {
    txns,
    hasBalance,
    newestFirst,
    opening: opening ?? (start && start.balance !== null ? start.balance - start.credit + start.debit : null),
    closing,
    totalDebit,
    totalCredit,
    stated,
    // Both totals are needed before saying the statement agrees.
    totals: known.some(([a, b]) => a !== b) ? "differ" : stated.debit !== undefined && stated.credit !== undefined ? "match" : "unknown",
    mismatches: txns.filter((t) => t.check === "mismatch").length,
  };
}

const seconds = (t: Txn) => Date.parse(`${t.date}T${t.time || "00:00:00"}Z`) / 1000;

type Follows = (prev: number | null, t: Txn) => boolean;

/** Orders a few rows so each follows from the one before, staying close to the printed order. Null if it can't. */
function arrange(group: Txn[], start: number | null, follows: Follows): Txn[] | null {
  const picked: Txn[] = [];
  const used = new Set<Txn>();
  let tries = 5000;
  const search = (from: number | null): boolean => {
    if (picked.length === group.length) return true;
    for (const t of group) {
      if (used.has(t) || !follows(from, t)) continue;
      if (--tries < 0) return false;
      used.add(t);
      picked.push(t);
      if (search(t.balance)) return true;
      picked.pop();
      used.delete(t);
    }
    return false;
  };
  return search(start) ? picked : null;
}

/**
 * Some banks list transactions made moments apart in the wrong order. Within each burst (or each day, when
 * there are no times), finds an order where every balance follows from the last. If there isn't one, it tries
 * again with a few more rows from the same day.
 */
function inBalanceOrder(txns: Txn[], opening: number | null, either: (t: Txn) => boolean): Txn[] {
  const follows: Follows = (prev, t) =>
    prev === null || (t.balance !== null && (prev + t.credit - t.debit === t.balance || (either(t) && prev - t.credit === t.balance)));
  const out: Txn[] = [];
  let prev = opening;
  for (let i = 0; i < txns.length; ) {
    let end = i + 1;
    while (end < txns.length && Math.abs(seconds(txns[end]!) - seconds(txns[end - 1]!)) <= BURST) end++;
    let picked: Txn[] | null = null;
    for (let more = end; !picked && more <= Math.min(txns.length, end + 8); more++) {
      if (more > end && txns[more - 1]!.date !== txns[end - 1]!.date) break;
      picked = arrange(txns.slice(i, more), prev, follows);
      if (picked) end = more;
    }
    if (!picked) {
      // Something is wrong in here. Keep the printed order except where a later row is the one that follows.
      picked = [];
      const left = txns.slice(i, end);
      let at = prev;
      while (left.length) {
        const k = Math.max(0, left.findIndex((t) => follows(at, t)));
        const [t] = left.splice(k, 1);
        picked.push(t!);
        at = t!.balance;
      }
    }
    out.push(...picked);
    prev = picked.at(-1)!.balance;
    i = end;
  }
  return out;
}

/** Dates decide. When they're all the same, the balances do. */
function isNewestFirst(txns: Txn[]): boolean {
  let down = 0;
  let up = 0;
  for (let i = 1; i < txns.length; i++) {
    const d = seconds(txns[i]!) - seconds(txns[i - 1]!);
    if (d > 0) up++;
    if (d < 0) down++;
  }
  if (up !== down) return down > up;
  for (let i = 1; i < txns.length; i++) {
    const [a, b] = [txns[i - 1]!, txns[i]!];
    if (a.balance === null || b.balance === null) continue;
    if (a.balance + b.credit - b.debit === b.balance) up++;
    if (b.balance + a.credit - a.debit === a.balance) down++;
  }
  return down > up;
}

export function parseStatement(pages: Page[]): Statement {
  return {
    sections: readRows(pages).map(toSection).filter((s) => s.txns.length),
    hasText: pages.some((p) => p.some((i) => i.text.trim())),
  };
}
