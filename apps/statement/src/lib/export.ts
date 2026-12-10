// Excel and CSV output. The .xlsx is written by hand: a few XML parts in a ZIP.
import { strToU8, zipSync } from "fflate";
import type { Statement, Txn } from "./parse.ts";

type Cell = string | { n: number; s: number } | null;

const esc = (s: string) =>
  s
    // XML 1.0 doesn't allow control characters.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const colName = (i: number) => String.fromCharCode(65 + i);
const DATE = 1;
const MONEY = 2;
const HEAD = 3;
const FLAG = 4;

const money = (kobo: number | null): Cell => (kobo === null ? null : { n: kobo / 100, s: MONEY });
/** Excel stores dates as days since 1899-12-30. */
const serial = (iso: string): Cell => (iso ? { n: Date.parse(iso + "T00:00:00Z") / 86_400_000 + 25_569, s: DATE } : null);

function sheet(rows: { cells: Cell[]; style?: number }[], widths: number[], table: boolean): string {
  const body = rows
    .map(({ cells, style }, r) => {
      const xml = cells
        .map((c, i) => {
          if (c === null || c === "") return "";
          const ref = `${colName(i)}${r + 1}`;
          if (typeof c !== "string") return `<c r="${ref}" s="${c.s}"><v>${c.n}</v></c>`;
          return `<c r="${ref}" t="inlineStr"${style ? ` s="${style}"` : ""}><is><t xml:space="preserve">${esc(c)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r + 1}">${xml}</row>`;
    })
    .join("");
  const cols = widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("");
  const view = table ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` : "";
  const filter = table ? `<autoFilter ref="A1:${colName(widths.length - 1)}${rows.length}"/>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${view}<cols>${cols}</cols><sheetData>${body}</sheetData>${filter}</worksheet>`;
}

const HEADINGS = ["Date", "Time", "Description", "Reference", "Money out", "Money in", "Balance", "Check"];
const checkText = (t: Txn) => (t.check === "ok" ? "OK" : t.check === "mismatch" ? `Check against page ${t.page}` : "");

export const sectionName = (st: Statement, i: number) => (st.sections.length > 1 ? `Account ${i + 1}` : "Transactions");

export function toXlsx(st: Statement): Uint8Array {
  const sheets: { name: string; xml: string }[] = st.sections.map((s, i) => ({
    name: sectionName(st, i),
    xml: sheet(
      [
        { cells: HEADINGS, style: HEAD },
        ...s.txns.map((t) => ({
          cells: [
            serial(t.date),
            t.time,
            t.description,
            t.reference,
            t.debit ? money(t.debit) : null,
            t.credit ? money(t.credit) : null,
            money(t.balance),
            checkText(t),
          ],
          style: t.check === "mismatch" ? FLAG : undefined,
        })),
      ],
      [12, 10, 60, 30, 16, 16, 16, 22],
      true,
    ),
  }));
  sheets.push({
    name: "Summary",
    xml: sheet(
      st.sections.flatMap((s, i) => [
        { cells: [sectionName(st, i)], style: HEAD },
        { cells: ["Transactions", { n: s.txns.length, s: 0 }] },
        { cells: ["Opening balance", money(s.opening)] },
        { cells: ["Money in", money(s.totalCredit)] },
        { cells: ["Money out", money(s.totalDebit)] },
        { cells: ["Closing balance", money(s.closing)] },
        { cells: ["Rows to check", { n: s.mismatches, s: 0 }] },
        { cells: ["Bank's own totals", s.totals === "match" ? "Match" : s.totals === "differ" ? "Don't match" : "Not found"] },
        { cells: [] },
      ]),
      [22, 20],
      false,
    ),
  });

  const ns = "http://schemas.openxmlformats.org";
  const xml = (s: string) => strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${s}`);
  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": xml(
      `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`,
    ),
    "_rels/.rels": xml(
      `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    ),
    "xl/workbook.xml": xml(
      `<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`,
    ),
    "xl/_rels/workbook.xml.rels": xml(
      `<Relationships xmlns="${ns}/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    ),
    // Cell styles, in order: plain, date, money, heading, flagged.
    "xl/styles.xml": xml(
      `<styleSheet xmlns="${ns}/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE8A3"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="5"><xf/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="4" applyNumberFormat="1"/><xf fontId="1" applyFont="1"/><xf fillId="2" applyFill="1"/></cellXfs></styleSheet>`,
    ),
  };
  sheets.forEach((s, i) => (files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(s.xml)));
  return zipSync(files);
}

export function toCsv(st: Statement): string {
  const many = st.sections.length > 1;
  // A leading = + - @ would run as a formula when the CSV is opened in Excel.
  const text = (s: string) => `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  const num = (k: number | null) => (k === null ? "" : (k / 100).toFixed(2));
  const lines = [[...(many ? ["Account"] : []), ...HEADINGS].join(",")];
  st.sections.forEach((s, i) => {
    for (const t of s.txns) {
      lines.push(
        [
          ...(many ? [sectionName(st, i)] : []),
          t.date,
          t.time,
          text(t.description),
          text(t.reference),
          t.debit ? num(t.debit) : "",
          t.credit ? num(t.credit) : "",
          num(t.balance),
          checkText(t),
        ].join(","),
      );
    }
  });
  // The byte order mark makes Excel read the file as UTF-8.
  return "﻿" + lines.join("\r\n") + "\r\n";
}
