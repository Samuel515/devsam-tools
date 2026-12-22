// Reads and writes .xlsx files, which are XML files in a ZIP. It runs in a worker, where there's no XML parser,
// so the few tags that matter are matched directly.
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { isDate, isNumber, Num, show, toTable, type Cell, type Table } from "./table.ts";

const DAY = 86_400_000;
const MAX_ROWS = 1_048_576, MAX_COLUMNS = 16_384, MAX_TEXT = 32_767;
/** Unpacked size. A small file can unpack into far more than a browser can hold. */
const MAX_UNPACKED = 400_000_000;

// ---------- Reading ----------

const decode = (s: string) => (/[&_\r]/.test(s) ? decodeAll(s) : s);
const decodeAll = (s: string) =>
  s
    .replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|quot|apos|amp));/gi, (_, hex, dec, name) =>
      hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" }[(name as string).toLowerCase()]!,
    )
    // Excel's own way of writing characters XML doesn't allow.
    .replace(/_x([0-9A-F]{4})_/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/\r\n?/g, "\n");
/** Made once for each name. With a million cells, making them again every time takes most of the work. */
const attrs = new Map<string, RegExp>();
const attr = (tag: string, name: string) => {
  let find = attrs.get(name);
  if (!find) attrs.set(name, (find = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`)));
  const m = find.exec(tag);
  return m ? decode(m[1] ?? m[2] ?? "") : undefined;
};
/** Some programs write <x:row> in place of <row>. */
const tags = (name: string) => new RegExp(`<(?:\\w+:)?${name}(\\s[^>]*?)?(?:/>|>([\\s\\S]*?)</(?:\\w+:)?${name}>)`, "g");
/** The text of a shared or inline string, without the pronunciation notes some languages add. */
const textOf = (xml: string) => [...xml.replace(tags("rPh"), "").matchAll(tags("t"))].map((m) => decode(m[2] ?? "")).join("");

const VALUE = /<(?:\w+:)?v(?:\s[^>]*)?>([^<]*)</;

type Kind = "" | "date" | "length";
const BUILT_IN: Record<number, Kind> = { 45: "length", 46: "length", 47: "length" };
for (const [a, b] of [[14, 22], [27, 36], [50, 58]] as const) for (let i = a; i <= b; i++) BUILT_IN[i] = "date";

/** Dates are stored as plain numbers. Only the cell's format says they're dates. */
export function kindOf(format: string): Kind {
  if (/\[(h+|m+|s+)\]/i.test(format)) return "length";
  const bare = format.split(";")[0]!.replace(/"[^"]*"|\\.|_.|\*.|\[[^\]]*\]/g, "");
  return !/general/i.test(bare) && /[ymdhs]/i.test(bare) ? "date" : "";
}

const two = (n: number) => String(n).padStart(2, "0");
export function dateText(serial: number, from1904: boolean): string {
  const total = Math.round(serial * 86_400);
  const days = Math.floor(total / 86_400), s = total - days * 86_400;
  const time = `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  if (!days) return time;
  // Excel counts a 29 February 1900 that never happened, so earlier days are one off.
  const base = from1904 ? Date.UTC(1904, 0, 1) : days < 60 ? Date.UTC(1899, 11, 31) : Date.UTC(1899, 11, 30);
  const d = new Date(base + days * DAY);
  if (serial < 0 || Number.isNaN(+d)) return String(serial);
  return d.toISOString().slice(0, 10) + (s ? ` ${time}` : "");
}
const lengthText = (serial: number) => {
  const s = Math.round(Math.abs(serial) * 86_400);
  return `${serial < 0 ? "-" : ""}${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};

/** "AB12" is column 27, counting from 0. */
const columnOf = (ref: string) => {
  let n = 0;
  for (const c of ref) {
    if (c < "A" || c > "Z") break;
    n = n * 26 + c.charCodeAt(0) - 64;
  }
  return n - 1;
};

export type Book = { sheets: string[]; read: (i: number, header: boolean) => Table };

export function openXlsx(bytes: Uint8Array): Book {
  // Old .xls files and ones with a password are both in this older container.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("This is an old .xls file, or it has a password. Open it in Excel, save it as .xlsx without a password, and add that.");
  let files: Record<string, Uint8Array>;
  try {
    let size = 0;
    files = unzipSync(bytes, {
      filter: (f) => {
        if (!/^\/?(xl\/|\[Content|_rels\/)/i.test(f.name) || /\/(media|drawings|charts|pivot\w*)\//i.test(f.name) || !/\.(xml|rels)$/i.test(f.name)) return false;
        size += f.originalSize;
        if (size > MAX_UNPACKED) throw new RangeError("big");
        return true;
      },
    });
  } catch (e) {
    throw new Error(e instanceof RangeError ? "This workbook is too large to open in a browser." : "This file is damaged, or it isn't an Excel workbook.");
  }
  const byName = new Map(Object.entries(files).map(([k, v]) => [k.replace(/^\//, "").toLowerCase(), v]));
  const get = (path: string) => {
    const f = byName.get(path.toLowerCase());
    return f ? strFromU8(f) : "";
  };
  const root = [...get("_rels/.rels").matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)].find((m) => /\/officeDocument$/.test(attr(m[1]!, "Type") ?? ""));
  const main = (root && attr(root[1]!, "Target")?.replace(/^\//, "")) || "xl/workbook.xml";
  const book = get(main);
  if (!book) throw new Error("This file is damaged, or it isn't an Excel workbook.");
  const dir = main.slice(0, main.lastIndexOf("/") + 1);
  const targets = new Map<string, { type: string; path: string }>();
  for (const m of get(`${dir}_rels/${main.slice(dir.length)}.rels`).matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)) {
    const to = attr(m[1]!, "Target") ?? "";
    targets.set(attr(m[1]!, "Id") ?? "", { type: attr(m[1]!, "Type") ?? "", path: to.startsWith("/") ? to.slice(1) : dir + to.replace(/^\.\//, "") });
  }
  const part = (type: string) => get([...targets.values()].find((t) => t.type.endsWith(`/${type}`))?.path ?? "");
  const sheets = [...book.matchAll(/<(?:\w+:)?sheet\s([^>]*)>/g)]
    .map((m) => ({ name: attr(m[1]!, "name") ?? "Sheet", target: targets.get(attr(m[1]!, "r:id") ?? attr(m[1]!, "\\w+:id") ?? "") }))
    .filter((s) => s.target?.type.endsWith("/worksheet"));
  if (!sheets.length) throw new Error("This workbook has no sheets with cells.");
  const from1904 = /<(?:\w+:)?workbookPr\s[^>]*date1904\s*=\s*["'](1|true)["']/.test(book);

  let strings: string[] | undefined, kinds: Kind[] | undefined;
  const shared = () => (strings ??= [...part("sharedStrings").matchAll(tags("si"))].map((m) => textOf(m[2] ?? "")));
  const formats = () => {
    if (kinds) return kinds;
    const xml = part("styles");
    const own = new Map([...xml.matchAll(/<(?:\w+:)?numFmt\s([^>]*)>/g)].map((m) => [Number(attr(m[1]!, "numFmtId")), kindOf(attr(m[1]!, "formatCode") ?? "")]));
    const list = tags("cellXfs").exec(xml)?.[2] ?? "";
    return (kinds = [...list.matchAll(/<(?:\w+:)?xf(\s[^>]*)?>/g)].map((m) => {
      const id = Number(attr(m[1] ?? "", "numFmtId") ?? 0);
      return own.get(id) ?? BUILT_IN[id] ?? "";
    }));
  };

  const value = (tag: string, inner: string): Cell => {
    const type = attr(tag, "t") ?? "n";
    if (type === "inlineStr") return textOf(inner);
    const v = VALUE.exec(inner)?.[1];
    if (v === undefined) return null;
    if (type === "s") return shared()[Number(v)] ?? "";
    if (type === "str") return decode(v);
    if (type === "b") return v.trim() === "1";
    if (type === "e") return decode(v);
    if (type === "d") return decode(v).replace("T", " ").replace(/(\.0+)?Z?$/, "").replace(/ 00:00:00$/, "");
    const n = Number(v);
    const kind = formats()[Number(attr(tag, "s") ?? 0)];
    if (kind === "date") return dateText(n, from1904);
    if (kind === "length") return lengthText(n);
    // 0.1 + 0.2 is stored as 0.30000000000000004. Excel shows 15 digits, so this does too.
    return new Num(v.length <= 15 && String(n) === v ? v : String(Number(n.toPrecision(15))));
  };

  return {
    sheets: sheets.map((s) => s.name),
    read(i, header) {
      const xml = get(sheets[i]!.target!.path);
      const rows: Cell[][] = [];
      let first = Infinity;
      for (const r of (tags("sheetData").exec(xml)?.[2] ?? "").matchAll(tags("row"))) {
        const row: Cell[] = [];
        let next = 0, any = false;
        for (const c of (r[2] ?? "").matchAll(tags("c"))) {
          const ref = attr(c[1] ?? "", "r");
          const at = ref ? columnOf(ref) : next;
          next = at + 1;
          const v = value(c[1] ?? "", c[2] ?? "");
          if (v === null || v === "") continue;
          while (row.length < at) row.push(null);
          row[at] = v;
          any = true;
          first = Math.min(first, at);
        }
        if (any) rows.push(row);
      }
      // Tables often start a few columns in.
      const cut = first && Number.isFinite(first) ? rows.map((r) => r.slice(first)) : rows;
      // Rows end at their last filled cell here, so they aren't really uneven.
      return { ...toTable(cut, header), uneven: 0 };
    },
  };
}

// ---------- Writing ----------

const esc = (s: string) => (/^[\x20-\x25\x27-\x3b\x3d\x3f-\x5e\x60-\x7e]*$/.test(s) ? s : escAll(s));
const escAll = (s: string) =>
  s
    // Text that happens to look like Excel's own code for a character.
    .replace(/_x(?=[0-9A-Fa-f]{4}_)/g, "_x005F_x")
    // XML doesn't allow these at all.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "\ufffd")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export const columnName = (i: number): string => (i >= 26 ? columnName(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));

/** Excel's rules: 31 characters at most, and none of []:*?/\ */
export const sheetName = (s: string) => s.replace(/[[\]:*?/\\\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 31).replace(/^'+|'+$/g, "").trim() || "Sheet1";

const decimals = (raw: string) => {
  const dot = raw.indexOf(".");
  return dot < 0 || /e/i.test(raw) ? 0 : raw.length - dot - 1;
};

export function writeXlsx(t: Table, name: string, dates: boolean): Uint8Array {
  const top = t.head ? 1 : 0;
  if (t.rows.length + top > MAX_ROWS) throw new Error(`Excel can only hold ${MAX_ROWS.toLocaleString("en")} rows. Save as CSV or JSON instead.`);
  if (t.width > MAX_COLUMNS) throw new Error(`Excel can only hold ${MAX_COLUMNS.toLocaleString("en")} columns. Save as CSV or JSON instead.`);

  // One format for each column: 0 general, 1 heading, 2 date, 3 whole number, then fixed decimals.
  const fixed: number[] = [];
  const widths: number[] = [];
  const styles = Array.from({ length: t.width }, (_, c) => {
    let wide = Math.min(60, (t.head?.[c]?.length ?? 0) + 3), date = dates, any = false, places = -1, same = true, long = false;
    for (const r of t.rows) {
      const v = r[c] ?? null;
      if (v === null || v === "") continue;
      if (typeof v === "string" ? !isDate(v) || v < "1900-03-01" : true) date = false;
      any = true;
      if (v instanceof Num) {
        const d = decimals(v.raw);
        if (places >= 0 && d !== places) same = false;
        places = Math.max(places, d);
        long ||= v.raw.length > 11;
      }
      const s = show(v);
      if (s.length > MAX_TEXT) throw new Error(`One value has ${s.length.toLocaleString("en")} characters. An Excel cell can hold ${MAX_TEXT.toLocaleString("en")}.`);
      if (wide < 60) wide = Math.max(wide, Math.min(60, s.length + 2));
    }
    widths.push(Math.max(8, wide));
    if (date && any) return 2;
    if (places > 0 && places <= 10 && same) {
      if (!fixed.includes(places)) fixed.push(places);
      return 4 + fixed.indexOf(places);
    }
    return places === 0 && long ? 3 : 0;
  });

  const cols = Array.from({ length: t.width }, (_, i) => columnName(i));
  const cell = (v: Cell, c: number, r: number, heading: boolean) => {
    if (v === null || v === "") return "";
    const at = `<c r="${cols[c]}${r}"`, s = heading ? 1 : styles[c]!;
    if (typeof v === "boolean") return `${at} t="b"><v>${v ? 1 : 0}</v></c>`;
    if (v instanceof Num && isNumber(v.raw)) return `${at}${s ? ` s="${s}"` : ""}><v>${v.raw}</v></c>`;
    if (v instanceof Num && Number.isFinite(Number(v.raw)) && String(Number(v.raw)).replace(/e.*|[-.]/gi, "").replace(/^0+/, "").length <= 15) return `${at}${s ? ` s="${s}"` : ""}><v>${Number(v.raw)}</v></c>`;
    const str = show(v);
    if (s === 2) return `${at} s="2"><v>${Date.parse(`${str}T00:00:00Z`) / DAY + 25_569}</v></c>`;
    return `${at} t="inlineStr"${heading ? ' s="1"' : ""}><is><t${/^\s|\s$|\n/.test(str) ? ' xml:space="preserve"' : ""}>${esc(str)}</t></is></c>`;
  };
  const row = (cells: Cell[], r: number, heading = false) => `<row r="${r}">${cells.map((v, c) => cell(v, c, r, heading)).join("")}</row>`;

  const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const chunks: Uint8Array[] = [];
  const add = (s: string) => chunks.push(strToU8(s));
  add(`${HEAD}<worksheet ${MAIN}>${t.head ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : ""}${t.width ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>` : ""}<sheetData>${t.head ? row(t.head, 1, true) : ""}`);
  for (let i = 0; i < t.rows.length; i += 5000) add(t.rows.slice(i, i + 5000).map((r, k) => row(r, i + k + 1 + top)).join(""));
  add("</sheetData></worksheet>");
  const sheet = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0));
  let at = 0;
  for (const c of chunks) {
    sheet.set(c, at);
    at += c.length;
  }

  const R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006";
  const T = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  return zipSync(
    {
      "[Content_Types].xml": strToU8(`${HEAD}<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${T}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}.styles+xml"/></Types>`),
      "_rels/.rels": strToU8(`${HEAD}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
      "xl/workbook.xml": strToU8(`${HEAD}<workbook ${MAIN} xmlns:r="${R}"><sheets><sheet name="${esc(sheetName(name)).replace(/"/g, "&quot;")}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
      "xl/_rels/workbook.xml.rels": strToU8(`${HEAD}<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`),
      "xl/styles.xml": strToU8(
        `${HEAD}<styleSheet ${MAIN}><numFmts count="${fixed.length + 1}"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/>${fixed.map((n, i) => `<numFmt numFmtId="${165 + i}" formatCode="0.${"0".repeat(n)}"/>`).join("")}</numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${fixed.length + 4}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>${fixed.map((_, i) => `<xf numFmtId="${165 + i}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`).join("")}</cellXfs></styleSheet>`,
      ),
      "xl/worksheets/sheet1.xml": sheet,
    },
    { level: 1 },
  );
}
