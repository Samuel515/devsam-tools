// Run with: npm test -w apps/statement. Every statement here is made up.
import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { parseMoney, parseStatement, type Page } from "../src/lib/parse.ts";
import { toCsv, toCsvMany, toXlsx, toXlsxMany } from "../src/lib/export.ts";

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

test("a date wrapped over four lines, unknown columns, and a row cut by a page break", () => {
  const row = (y: number, day: string, text: string, out: string, into: string, bal: string): [number, ...Spec[]][] => [
    [y, ["2026-", 47]],
    [y + 13, ["01-", 47], [text, 600]],
    [y + 19, ["Example", 87], ["5.00", 200], [out, 260], [into, 320], ["99.00", 380], [bal, 440], ["1234567890", 520]],
    [y + 25, [`${day}T10:`, 47]],
    [y + 38, ["30:15", 47]],
  ];
  const cut = row(500, "07", "C", "0.00", "20.00", "80.00");
  const st = parseStatement([
    page([
      [20, ["Opening Balance", 400], ["100.00", 520]],
      [32, ["Total Debits 40.00", 400]],
      [44, ["Total Credits 20.00", 400]],
      [56, ["Closing Balance", 400], ["80.00", 520]],
      [100, ["Account", 87], ["Transaction", 200], ["Settlement", 260], ["Settlement", 320], ["Balance", 380], ["Balance", 440]],
      [106, ["Date", 47], ["Source", 520], ["Narration", 600]],
      [113, ["Name", 87], ["Amount", 200], ["Debit", 260], ["Credit", 320], ["Before", 380], ["After", 440]],
      ...row(150, "05", "A", "10.00", "0.00", "90.00"),
      ...row(244, "06", "B", "30.00", "0.00", "60.00"),
      ...cut.slice(0, 2),
    ]),
    page(cut.slice(2).map(([y, ...c]) => [y - 480, ...c])),
  ]);
  const s = st.sections[0]!;
  assert.deepEqual(s.txns.map((t) => [t.date, t.time, t.description, t.debit, t.credit, t.balance, t.check]), [
    ["2026-01-05", "10:30:15", "A", 1000, 0, 9000, "ok"],
    ["2026-01-06", "10:30:15", "B", 3000, 0, 6000, "ok"],
    ["2026-01-07", "10:30:15", "C", 0, 2000, 8000, "ok"],
  ]);
  assert.equal(s.totals, "match");
});

test("a date with the year on its own line", () => {
  const st = parseStatement([
    page([
      [60, ["Debits: 10.00", 72]],
      [72, ["Credits: 500", 72]],
      [100, ["TRANS DATE", 72], ["VALUE DATE", 172], ["NARRATION", 271], ["CHQ. NO", 371], ["DEBIT", 471], ["CREDIT", 570], ["BALANCE", 670]],
      [125, ["September 1st", 72], ["September 1st", 172], ["TRANSFER", 271], ["-", 371], ["-", 471], ["500", 570], ["500.00", 670]],
      [139, ["2026", 72], ["2026", 172], ["FROM A", 271]],
      [163, ["September 12th", 72], ["September 12th", 172], ["SMS", 271], ["-", 371], ["10.00", 471], ["-", 570], ["490.00", 670]],
      [177, ["2026", 72], ["2026", 172]],
    ]),
  ]);
  const s = st.sections[0]!;
  assert.deepEqual(s.txns.map((t) => [t.date, t.description, t.debit, t.credit]), [["2026-09-01", "TRANSFER FROM A", 0, 50000], ["2026-09-12", "SMS", 1000, 0]]);
  assert.equal(s.totals, "match");
});

const walletHead: Spec[] = [["Trans. Time", 20], ["Description", 140], ["Debit", 330], ["(₦)", 356], ["Credit", 400], ["(₦)", 431], ["Balance After", 470], ["(₦)", 536]];

test("rows listed out of order still add up, and a wrong one doesn't", () => {
  const read = (amount: string) =>
    parseStatement([
      page([
        [40, ["Opening Balance", 20], ["Total Debit", 200], ["Total Credit", 330]],
        [50, ["₦", 20], ["0.00", 26], ["₦", 200], ["80.00", 206], ["₦", 330], ["80.00", 336]],
        [100, ...walletHead],
        [115, ["01 Oct 2026 10:00:01", 20], ["Card", 140], [amount, 330], ["--", 400], ["0.00", 470]],
        [130, ["01 Oct 2026 10:00:05", 20], ["From savings", 140], ["--", 330], ["50.00", 400], ["50.00", 470]],
        [145, ["02 Oct 2026 08:00:00", 20], ["Deposit", 140], ["--", 330], ["30.00", 400], ["30.00", 470]],
        [160, ["02 Oct 2026 08:00:09", 20], ["To savings", 140], ["30.00", 330], ["--", 400], ["0.00", 470]],
      ]),
    ]).sections[0]!;
  const good = read("50.00");
  assert.deepEqual([good.mismatches, good.totals, good.newestFirst, good.txns[0]!.description], [0, "match", false, "Card"]);
  const bad = read("51.00");
  assert.deepEqual([bad.txns[0]!.check, bad.totals], ["mismatch", "differ"]);
});

test("centred text goes with its own row, even when the first row has one line or a page breaks inside it", () => {
  const st = parseStatement([
    page([
      [100, ...walletHead],
      [115, ["01 Oct 2026 10:00:00", 20], ["Deposit", 140], ["--", 330], ["90.00", 400], ["90.00", 470]],
      [130, ["Transfer to", 140]],
      [134, ["02 Oct 2026 10:00:00", 20], ["10.00", 330], ["--", 400], ["80.00", 470]],
      [139, ["A", 140]],
      [154, ["Transfer to", 140]],
    ]),
    page([
      [42, ["03 Oct 2026 10:00:00", 20], ["B", 140], ["10.00", 330], ["--", 400], ["70.00", 470]],
      [57, ["04 Oct 2026 10:00:00", 20], ["Airtime", 140], ["10.00", 330], ["--", 400], ["60.00", 470]],
    ]),
  ]);
  assert.deepEqual(st.sections[0]!.txns.map((t) => t.description), ["Deposit", "Transfer to A", "Transfer to B", "Airtime"]);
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

test("several files make one workbook, merged by date, with safe sheet names", () => {
  const one = (date: string, text: string, amount: string, balance: string) =>
    parseStatement([page([[100, ...bankHeader], [120, [date, 30], [text, 160], [amount, 470, "r"], [balance, 550, "r"]]])]);
  const sources = [
    { name: "OPay: March?.pdf", st: one("05-Mar-2026", "LATER", "50.00", "50.00") },
    { name: "UBA & Co.pdf", st: one("01-Mar-2026", "EARLIER", "20.00", "20.00") },
    { name: "OPay: March?.pdf", st: one("09-Mar-2026", "SAME NAME", "10.00", "10.00") },
  ];
  const zip = unzipSync(toXlsxMany(sources));
  assert.match(strFromU8(zip["xl/workbook.xml"]!), /name="All transactions".*name="OPay March".*name="UBA &amp; Co".*name="OPay March 2".*name="Summary"/);
  const all = strFromU8(zip["xl/worksheets/sheet1.xml"]!);
  assert.ok(all.indexOf("EARLIER") < all.indexOf("LATER") && all.indexOf("LATER") < all.indexOf("SAME NAME"));
  const csv = toCsvMany(sources).split("\r\n");
  assert.equal(csv[0], "﻿Account,Date,Time,Description,Reference,Money out,Money in,Balance,Check");
  assert.deepEqual(csv.slice(1, 4).map((l) => l.split(",")[0]), ['"UBA & Co"', '"OPay March"', '"OPay March 2"']);
  // One file still gives the same layout as before.
  assert.equal(Object.keys(unzipSync(toXlsx(sources[0]!.st))).filter((k) => k.startsWith("xl/worksheets/")).length, 2);
  assert.equal(toCsv(sources[0]!.st).split("\r\n")[0], "﻿Date,Time,Description,Reference,Money out,Money in,Balance,Check");
});
