// Run with: npm test -w apps/receipt
import assert from "node:assert/strict";
import { test } from "node:test";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { currencies, emptyReceipt, isNumber, lineTotal, longDate, money, nextNumber, problems, sampleReceipt, toMinor, totals, unitPrice, type Receipt } from "../src/lib/receipt.ts";
import { receiptFile, renderReceipt, type Layout } from "../src/lib/render.ts";

const r = (o: Partial<Receipt>): Receipt => ({ ...emptyReceipt, ...o });
const item = (qty: string, price: string, name = "x") => ({ id: name + qty + price, name, qty, price });

test("sums are exact where ordinary decimals drift", () => {
  assert.equal(lineTotal(item("3", "0.1"), 2), 30n);
  assert.equal(lineTotal(item("1.005", "1000"), 2), 100500n);
  assert.equal(lineTotal(item("3", "1.115"), 2), 335n); // 3.345 rounds up
  assert.equal(totals(r({ items: [item("1", "0.1"), item("1", "0.2")] })).total, 30n);
  assert.equal(money(totals(r({ items: [item("999999", "99999999.99")] })).total, "NGN"), "₦99,999,899,990,000.01");
});

test("the sample adds up", () => {
  const t = totals(sampleReceipt);
  // 25,000 + 28,000 + 3,150 = 56,150; less 1,500; plus 2,000
  assert.deepEqual([t.subtotal, t.discount, t.delivery, t.total, t.balance], [5615000n, 150000n, 200000n, 5665000n, 0n]);
});

test("tax comes after the discount and leaves delivery alone", () => {
  const t = totals(r({ items: [item("1", "1000")], discount: "10", discountType: "percent", tax: "7.5", delivery: "500" }));
  assert.deepEqual([t.discount, t.tax, t.total], [10000n, 6750n, 146750n]);
});

test("part payment leaves a balance and overpayment gives change", () => {
  assert.equal(totals(r({ items: [item("1", "1000")], paid: "400" })).balance, 60000n);
  assert.equal(totals(r({ items: [item("1", "1000")], paid: "0" })).balance, 100000n);
  assert.equal(totals(r({ items: [item("1", "1000")], paid: "1,500" })).change, 50000n);
});

test("a discount can't make the total negative, and too much is flagged", () => {
  const x = r({ items: [item("1", "100")], discount: "500" });
  assert.equal(totals(x).total, 0n);
  assert.equal(problems(x).length, 1);
  assert.equal(problems({ ...x, discountType: "percent", discount: "100" }).length, 0);
  assert.equal(problems({ ...x, discountType: "percent", discount: "100.5" }).length, 1);
});

test("typed numbers: commas are fine, anything else is flagged", () => {
  assert.ok(isNumber("12,500.50"));
  for (const s of ["", "abc", "-5", "1e5", "1.2.3", "₦500"]) assert.ok(!isNumber(s), s);
  assert.equal(toMinor("12,500.5", 2), 1250050n);
  assert.deepEqual(problems(r({ items: [item("two", "500")] })), ["Item 1 needs a quantity and a price in numbers."]);
  assert.deepEqual(problems(r({ items: [item("1", "500", "")] })), ["Item 1 needs a name."]);
  assert.deepEqual(problems(emptyReceipt), []);
  assert.deepEqual(problems(sampleReceipt), []);
});

test("money and unit prices are written properly", () => {
  assert.equal(money(1500n, "XOF"), "CFA 1,500");
  assert.equal(lineTotal(item("1", "10.5"), 0), 11n);
  assert.equal(money(5n, "NGN"), "₦0.05");
  assert.deepEqual(["12500", "0.125", "007.5", ".5", "1,000.00"].map((p) => unitPrice(p, "NGN")), ["₦12,500.00", "₦0.125", "₦7.50", "₦0.50", "₦1,000.00"]);
  assert.equal(unitPrice("1500", "XOF"), "CFA 1,500");
});

test("receipt numbers count up", () => {
  assert.deepEqual(["001", "099", "999", "A-07", "2026/12b", "abc", ""].map(nextNumber), ["002", "100", "1000", "A-08", "2026/13b", "abc-2", "001"]);
});

test("dates read the same in every time zone", () => {
  assert.equal(longDate("2026-01-01"), "1 January 2026");
  assert.equal(longDate(""), "");
});

for (const layout of ["classic", "bold", "slip"] as Layout[]) {
  test(`${layout}: everything typed is on the receipt`, async () => {
    await Promise.all(
      currencies.filter((c) => layout === "classic" || ["NGN", "GHS", "XOF"].includes(c.code)).map(async (c) => {
        const x = { ...sampleReceipt, currency: c.code, date: "2026-12-21", tax: "7.5", paid: "20000" };
        const built = await renderReceipt(x, { layout, paper: "a5", accent: "#1b5e3b" }, diskFonts);
        const text = (await pdfText(built.bytes)).join(" ").replace(/\s+/g, " ");
        const t = totals(x);
        assert.deepEqual(built.missing, []);
        assert.equal(built.pages, 1);
        for (const s of ["Example Fabrics", "Ngozi A.", "21 December 2026", "Ankara fabric (6 yards)", "3.5", money(t.total, c.code), money(t.tax, c.code), money(t.balance, c.code), "Balance due"])
          assert.ok(text.includes(s), `${layout} ${c.code} lost ${s}: ${text}`);
      }),
    );
  });

  test(`${layout}: a long list keeps every item`, async () => {
    const items = Array.from({ length: 70 }, (_, i) => item("1", "100", `Product ${i} with a fairly long description to wrap`));
    const built = await renderReceipt({ ...sampleReceipt, items }, { layout, paper: "a5", accent: "#111111" }, diskFonts);
    const text = (await pdfText(built.bytes)).join(" ");
    for (let i = 0; i < 70; i++) assert.ok(text.includes(`Product ${i} `), `${i}`);
    assert.equal(built.pages > 1, layout !== "slip");
  });
}

test("file names", () => assert.equal(receiptFile(sampleReceipt, "pdf"), "Example-Fabrics-receipt-001.pdf"));
