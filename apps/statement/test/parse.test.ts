// Run with: npm test -w apps/statement. Every statement here is made up.
import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { parseMoney, parseStatement, type Page } from "../src/lib/parse.ts";
import { toCsv, toXlsx } from "../src/lib/export.ts";

const W = 5; // width of one character
type Spec = [text: string, x: number, align?: "r"];
const page = (rows: [y: number, ...Spec[]][]): Page =>
  rows.flatMap(([y, ...cells]) => cells.map(([text, x, align]) => ({ text, y, w: text.length * W, x: align ? x - text.length * W : x })));

const bankHeader: Spec[] = [["Trans Date", 30], ["Value Date", 95], ["Narration", 160], ["Debit", 400, "r"], ["Credit", 470, "r"], ["Balance", 550, "r"]];

test("money", () => {
  assert.equal(parseMoney("₦1,234.50"), 123450);
  assert.equal(parseMoney("-₦50.00"), -5000);
  assert.equal(parseMoney("(1,000.00)"), -100000);
  assert.equal(parseMoney("250.00 DR"), -25000);
  assert.equal(parseMoney("0.29"), 29);
  assert.equal(parseMoney("POS 1234"), null);
  assert.equal(parseMoney("12-Jan-2026"), null);
});

test("bank table: wrapped text, opening balance, page break, totals", () => {
  const st = parseStatement([
    page([
      [10, ["Example Bank", 30]],
      [100, ...bankHeader],
      [115, ["Opening Balance", 160], ["10,000.00", 550, "r"]],
      [130, ["02-Jan-2026", 30], ["02-Jan-2026", 95], ["POS PURCHASE", 160], ["2,500.00", 400, "r"], ["7,500.00", 550, "r"]],
      [142, ["SHOP LAGOS", 160]],
      [160, ["03-Jan-2026", 30], ["03-Jan-2026", 95], ["TRANSFER FROM A CUSTOMER", 160], ["50,000.00", 470, "r"], ["57,500.00", 550, "r"]],
      [780, ["Page 1 of 2", 30]],
    ]),
    page([
      [100, ...bankHeader],
      [130, ["04-Jan-2026", 30], ["04-Jan-2026", 95], ["STAMP DUTY", 160], ["50.00", 400, "r"], ["57,450.00", 550, "r"]],
      [150, ["Total", 160], ["2,550.00", 400, "r"], ["50,000.00", 470, "r"]],
    ]),
  ]);
  assert.equal(st.sections.length, 1);
  const s = st.sections[0]!;
  assert.deepEqual(s.txns.map((t) => [t.date, t.description, t.debit, t.credit, t.balance, t.check]), [
    ["2026-01-02", "POS PURCHASE SHOP LAGOS", 250000, 0, 750000, "ok"],
    ["2026-01-03", "TRANSFER FROM A CUSTOMER", 0, 5000000, 5750000, "ok"],
    ["2026-01-04", "STAMP DUTY", 5000, 0, 5745000, "ok"],
  ]);
  assert.deepEqual([s.opening, s.closing, s.totalDebit, s.totalCredit, s.mismatches], [1000000, 5745000, 255000, 5000000, 0]);
});

test("a wrong figure or a missing row is flagged", () => {
  const st = parseStatement([
    page([
      [100, ...bankHeader],
      [130, ["02-Jan-2026", 30], ["A", 160], ["100.00", 470, "r"], ["100.00", 550, "r"]],
      [150, ["03-Jan-2026", 30], ["B", 160], ["50.00", 470, "r"], ["170.00", 550, "r"]],
      [170, ["04-Jan-2026", 30], ["C", 160], ["70.00", 400, "r"], ["100.00", 550, "r"]],
    ]),
  ]);
  assert.deepEqual(st.sections[0]!.txns.map((t) => t.check), ["unchecked", "mismatch", "ok"]);
});

test("wallet: signed amounts, centred cells, newest first, date and time", () => {
  const head: Spec[] = [["Trans. Time", 20], ["Description", 130], ["Amount (₦)", 330], ["Balance After (₦)", 420], ["Transaction Reference", 530]];
  const st = parseStatement([
    page([
      [100, ...head],
      [124, ["Transfer to", 130]],
      [130, ["2026 Feb 03 14:05:09", 20], ["-1,000.00", 330], ["4,500.00", 420], ["2602030001", 530]],
      [136, ["EXAMPLE PERSON", 130]],
      [164, ["Airtime", 130]],
      [170, ["2026 Feb 02 09:00:00", 20], ["-500.00", 330], ["5,500.00", 420], ["2602020001", 530]],
      [176, ["MTN", 130]],
      [210, ["2026 Feb 01 08:00:00", 20], ["Deposit", 130], ["+6,000.00", 330], ["6,000.00", 420], ["2602010001", 530]],
    ]),
  ]);
  const s = st.sections[0]!;
  assert.equal(s.newestFirst, true);
  assert.deepEqual(s.txns.map((t) => [t.date, t.time, t.description, t.debit, t.credit, t.reference]), [
    ["2026-02-03", "14:05:09", "Transfer to EXAMPLE PERSON", 100000, 0, "2602030001"],
    ["2026-02-02", "09:00:00", "Airtime MTN", 50000, 0, "2602020001"],
    ["2026-02-01", "08:00:00", "Deposit", 0, 600000, "2602010001"],
  ]);
  assert.deepEqual([s.mismatches, s.opening, s.closing], [0, 0, 450000]);
});

test("money in / money out without a balance: month-first dates, nothing claimed as checked", () => {
  const st = parseStatement([
    page([
      [100, ["Transaction Date", 20], ["Transaction Detail", 150], ["Money In (NGN)", 300], ["Money Out (NGN)", 400], ["Transaction ID", 500]],
      [120, ["01/05/2026 10:22:33 PM", 20], ["Received from X", 150], ["+700.00", 300], ["abc1", 500]],
      [140, ["01/15/2026 08:00:00 AM", 20], ["Send to Y", 150], ["-200.00", 400], ["abc2", 500]],
    ]),
  ]);
  const s = st.sections[0]!;
  assert.deepEqual(s.txns.map((t) => [t.date, t.time, t.debit, t.credit, t.check]), [
    ["2026-01-05", "22:22:33", 0, 70000, "unchecked"],
    ["2026-01-15", "08:00:00", 20000, 0, "unchecked"],
  ]);
  assert.equal(s.hasBalance, false);
});

test("two accounts in one file stay separate", () => {
  const st = parseStatement([
    page([
      [100, ...bankHeader],
      [120, ["02-Jan-2026", 30], ["A", 160], ["100.00", 470, "r"], ["100.00", 550, "r"]],
      [300, ["Savings account", 30]],
      [320, ...bankHeader],
      [340, ["02-Jan-2026", 30], ["B", 160], ["900.00", 470, "r"], ["900.00", 550, "r"]],
    ]),
  ]);
  assert.deepEqual(st.sections.map((s) => s.txns.map((t) => t.description)), [["A"], ["B"]]);
});

test("wrapped heading, and a scan with no text", () => {
  const st = parseStatement([
    page([
      [100, ["Trans", 30], ["Value", 95]],
      [110, ["Date", 30], ["Date", 95], ["Remarks", 160], ["Debit", 400, "r"], ["Credit", 470, "r"], ["Balance", 550, "r"]],
      [130, ["02/01/2026", 30], ["02/01/2026", 95], ["A", 160], ["100.00", 470, "r"], ["100.00", 550, "r"]],
    ]),
  ]);
  assert.deepEqual(st.sections[0]!.txns.map((t) => [t.date, t.description, t.credit]), [["2026-01-02", "A", 10000]]);
  assert.deepEqual(parseStatement([[]]), { sections: [], hasText: false });
});

test("exports keep numbers as numbers and text as text", () => {
  const st = parseStatement([
    page([
      [100, ...bankHeader],
      [120, ["02-Jan-2026", 30], ["=HYPERLINK(1) <A&B>", 160], ["1,100.25", 470, "r"], ["1,100.25", 550, "r"]],
    ]),
  ]);
  const xml = strFromU8(unzipSync(toXlsx(st))["xl/worksheets/sheet1.xml"]!);
  assert.match(xml, /<v>46024<\/v>/);
  assert.match(xml, /<v>1100.25<\/v>/);
  assert.match(xml, /=HYPERLINK\(1\) &lt;A&amp;B&gt;/);
  assert.match(toCsv(st), /2026-01-02,,"'=HYPERLINK\(1\) <A&B>","",,1100\.25,1100\.25,/);
});
