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
  ["debit", /^(debits?|withdrawals?|money out|paid out|debit amount|dr)( ?\(.*\))?$/],
  ["credit", /^(credits?|deposits?|lodge?ments?|money in|paid in|credit amount|cr)( ?\(.*\))?$/],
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
    } else i++;
  }
  const has = (k: Kind) => cols.some((c) => c.kind === k);
  if (!has("date") && has("valueDate")) cols.find((c) => c.kind === "valueDate")!.kind = "date";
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
    if (cols && (!best || cols.length > best.cols.length)) best = { cols, used: n };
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
type Row = { page: number; y: number; raw: RawDate; cells: Cells };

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

function dateIn(line: Line, cols: Col[]): RawDate | null {
  const items = line.items.filter((i) => textColumn(i, cols).kind === "date");
  return items.length ? readDate(textOf(items)) : null;
}

function readRows(pages: Page[]): { rows: Row[]; cols: Col[]; opening: number | null }[] {
  const tables: { rows: Row[]; cols: Col[]; opening: number | null }[] = [];
  let cols: Col[] | null = null;

  pages.forEach((page, p) => {
    const lines = toLines(page);
    let rowsOnPage = 0;
    for (let i = 0; i < lines.length; ) {
      const h = headerAt(lines, i);
      if (h) {
        const same = cols && cols.length === h.cols.length && cols.every((c, k) => c.kind === h.cols[k]!.kind);
        // A repeated heading at the top of a page continues the table. Part-way down, it starts another account.
        if (!same || rowsOnPage > 0) tables.push({ rows: [], cols: h.cols, opening: null });
        cols = h.cols;
        i += h.used;
      }
      if (!cols) {
        i++;
        continue;
      }
      let end = i;
      while (end < lines.length && !headerAt(lines, end)) end++;
      const table = tables.at(-1)!;
      rowsOnPage += readBlock(lines.slice(i, end), cols, p + 1, table);
      i = Math.max(end, i + (h ? 0 : 1));
    }
  });
  return tables.filter((t) => t.rows.length);
}

/** Groups the lines under a heading into rows. Each row has one dated line; the rest is wrapped text. */
function readBlock(lines: Line[], cols: Col[], page: number, table: { rows: Row[]; opening: number | null }): number {
  const anchors: { i: number; row: Row }[] = [];
  lines.forEach((line, i) => {
    const raw = dateIn(line, cols);
    if (!raw) return;
    anchors.push({ i, row: { page, y: line.y, raw, cells: {} } });
  });

  const gaps = lines.slice(1).map((l, i) => l.y - lines[i]!.y).sort((a, b) => a - b);
  const step = gaps[Math.floor(gaps.length / 2)] ?? 12;
  const usable = (l: Line) => !FOOTER.test(textOf(l.items)) && !SUMMARY.test(textOf(l.items));
  // Text above the first date means cells are centred vertically, so wrapped text sits on both sides of the date.
  const first = anchors[0];
  const above = first && first.i > 0 ? lines[first.i - 1]! : null;
  const centred = Boolean(first && above && usable(above) && first.row.y - above.y <= step * 1.3 && table.rows.length === 0);

  const parts = new Map<Row, Line[]>(anchors.map((a) => [a.row, [lines[a.i]!]]));
  lines.forEach((line, i) => {
    if (anchors.some((a) => a.i === i)) return;
    const text = textOf(line.items);
    if (SUMMARY.test(text)) {
      if (/^(opening balance|balance (b\/?f|brought))/i.test(text) && table.opening === null && !table.rows.length) {
        const v = [...line.items].reverse().map((x) => parseMoney(x.text)).find((x) => x !== null);
        if (v !== undefined) table.opening = v;
      }
      return;
    }
    if (!usable(line)) return;
    const before = [...anchors].reverse().find((a) => a.i < i);
    const after = anchors.find((a) => a.i > i);
    let owner = before;
    if (centred && after && (!before || after.row.y - line.y < line.y - before.row.y)) owner = after;
    if (!owner) return;
    // Wrapped text is tightly spaced. A large gap means the table has ended.
    const near = parts.get(owner.row)!.some((l) => Math.abs(l.y - line.y) <= Math.max(step * 1.6, 14));
    if (near) parts.get(owner.row)!.push(line);
  });

  for (const { row } of anchors) {
    for (const line of parts.get(row)!.sort((a, b) => a.y - b.y)) place(line, cols, row.cells);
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

function toSection(table: { rows: Row[]; cols: Col[]; opening: number | null }): Section {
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
      time: readTime(textOf([...(cells.date ?? []), ...(cells.time ?? [])])),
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

  let prev = opening;
  for (const t of order) {
    if (t.balance === null) {
      prev = null;
      continue;
    }
    if (prev !== null) {
      if (unsigned.has(t) && !signsKnown && prev - t.credit === t.balance) {
        t.debit = t.credit;
        t.credit = 0;
      }
      t.check = prev + t.credit - t.debit === t.balance ? "ok" : "mismatch";
    }
    prev = t.balance;
  }
  for (const t of txns) if (!t.date || (!t.debit && !t.credit)) t.check = "mismatch";

  const first = order[0];
  return {
    txns,
    hasBalance,
    newestFirst,
    opening: opening ?? (first && first.balance !== null ? first.balance - first.credit + first.debit : null),
    closing: order.at(-1)?.balance ?? null,
    totalDebit: txns.reduce((s, t) => s + t.debit, 0),
    totalCredit: txns.reduce((s, t) => s + t.credit, 0),
    mismatches: txns.filter((t) => t.check === "mismatch").length,
  };
}

/** Dates can tie on a one-day statement, so let the balances decide and fall back to dates. */
function isNewestFirst(txns: Txn[]): boolean {
  let down = 0;
  let up = 0;
  for (let i = 1; i < txns.length; i++) {
    const [a, b] = [txns[i - 1]!, txns[i]!];
    if (a.balance === null || b.balance === null) continue;
    if (a.balance + b.credit - b.debit === b.balance) up++;
    if (b.balance + a.credit - a.debit === a.balance) down++;
  }
  if (up !== down) return down > up;
  const key = (t?: Txn) => (t ? t.date + t.time : "");
  return key(txns[0]) > key(txns.at(-1));
}

export function parseStatement(pages: Page[]): Statement {
  return {
    sections: readRows(pages).map(toSection).filter((s) => s.txns.length),
    hasText: pages.some((p) => p.some((i) => i.text.trim())),
  };
}
