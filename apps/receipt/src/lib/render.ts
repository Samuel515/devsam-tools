// Draws the receipt: a full page (A4 or A5) or a narrow slip as long as it needs to be.
import type { PDFDocument } from "pdf-lib";
import { A4, buildPdf, fileName, Flow, inkOn, mm, type Built, type FontLoader, type TextStyle } from "@devsam/ui/lib/pdfdoc";
import { longDate, money, totals, unitPrice, type Receipt, type Totals } from "./receipt.ts";

export type Layout = "classic" | "bold" | "slip";
export type Look = { layout: Layout; paper: "a5" | "a4"; accent: string };

const GREY = "#555555";
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const contactOf = (r: Receipt) => [...lines(r.address), r.phone.trim()].filter(Boolean).join("\n");
const titleOf = (r: Receipt) => `Receipt ${r.number}`.trim();

export function renderReceipt(r: Receipt, look: Look, load?: FontLoader): Promise<Built> {
  return look.layout === "slip" ? slip(r, look, load) : page(r, look, load);
}

async function logoOf(doc: PDFDocument, url: string) {
  if (!url) return null;
  return url.startsWith("data:image/png") ? doc.embedPng(url) : doc.embedJpg(url);
}

function page(r: Receipt, look: Look, load?: FontLoader): Promise<Built> {
  const size: [number, number] = look.paper === "a4" ? A4 : [mm(148), mm(210)];
  const k = look.paper === "a4" ? 1.2 : 1;
  const pad = 32 * k;
  const bold = look.layout === "bold";
  const c = look.accent;
  const onC = inkOn(c);
  const body: TextStyle = { size: 9.4 * k, leading: 1.4, color: "#111111" };
  const small: TextStyle = { ...body, size: 8.2 * k, color: GREY };
  const t = totals(r);
  const m = (n: bigint) => money(n, r.currency);

  return buildPdf({ family: "lato", size, top: pad, bottom: pad, title: titleOf(r), author: r.business.trim() || undefined, load }, async (sheet) => {
    const f = new Flow(sheet, pad, size[0] - pad * 2);
    const logo = await logoOf(sheet.doc, r.logo);
    const contact = contactOf(r);

    // Header: seller on the left, the word "Receipt" on the right.
    const logoW = logo ? 46 * k : 0;
    const rightW = 100 * k;
    const leftX = pad + (logo ? logoW + 12 * k : 0);
    const leftW = f.width - rightW - (leftX - pad) - 8;
    const nameStyle: TextStyle = { ...body, size: 15 * k, bold: true, leading: 1.2, color: bold ? onC : c };
    const contactStyle: TextStyle = { ...small, color: bold ? onC : GREY };
    const name = r.business.trim() || "Your business";
    const h = Math.max(sheet.heightOf(name, nameStyle, leftW) + (contact ? sheet.heightOf(contact, contactStyle, leftW) + 2 : 0), logoW, 40 * k);
    if (bold) sheet.rect(0, 0, 0, size[0], pad + h + 16 * k, c);
    if (logo) {
      if (bold) sheet.rect(0, pad - 3, pad - 3, logoW + 6, logoW + 6, "#ffffff");
      sheet.image(0, logo, pad, pad, logoW, logoW, "center");
    }
    const y = sheet.text(0, name, leftX, pad, leftW, nameStyle);
    if (contact) sheet.text(0, contact, leftX, y + 2, leftW, contactStyle);
    const y2 = sheet.text(0, "RECEIPT", pad, pad, f.width, { ...body, size: 13 * k, bold: true, align: "right", color: bold ? onC : "#111111" });
    if (r.number.trim()) sheet.text(0, `No. ${r.number.trim()}`, pad + f.width - rightW, y2 + 1, rightW, { ...contactStyle, align: "right" });
    f.y = pad + h + 16 * k;
    if (!bold) f.rule(c, 1.4);
    f.y += 12 * k;

    // Who paid, when and how.
    const facts = [["Received from", r.customer.trim()], ["Date", longDate(r.date)], ["Paid by", r.method.trim()]].filter((x) => x[1]);
    if (facts.length) {
      const w = f.width / facts.length;
      const top = f.y;
      facts.forEach(([a, b], i) => {
        const yy = sheet.text(0, a!, pad + i * w, top, w - 8, small);
        f.y = Math.max(f.y, sheet.text(0, b!, pad + i * w, yy, w - 8, { ...body, bold: true }));
      });
      f.y += 14 * k;
    }

    // Items.
    const cols = [0.44, 0.1, 0.23, 0.23].map((n) => n * f.width);
    const xs = cols.map((_, i) => pad + cols.slice(0, i).reduce((n, v) => n + v, 0));
    const head = () => {
      const hh = 18 * k;
      sheet.rect(f.page, pad, f.y, f.width, hh, bold ? "#eeeeee" : c);
      const s: TextStyle = { ...body, size: 8.4 * k, bold: true, color: bold ? "#111111" : onC };
      const ty = f.y + (hh - sheet.lineHeight(s)) / 2;
      sheet.text(f.page, "Item", xs[0]! + 6, ty, cols[0]! - 6, s);
      ["Qty", "Price", "Amount"].forEach((l, i) => sheet.text(f.page, l, xs[i + 1]!, ty, cols[i + 1]! - 6, { ...s, align: "right" }));
      f.y += hh;
    };
    head();
    for (const { item, total } of t.lines) {
      const cells = [item.name.trim(), item.qty.trim(), unitPrice(item.price, r.currency), m(total)];
      const rowH = sheet.heightOf(cells[0]!, body, cols[0]! - 12) + 9 * k;
      const before = f.page;
      f.need(rowH);
      if (f.page !== before) head();
      const ty = f.y + 4.5 * k;
      sheet.text(f.page, cells[0]!, xs[0]! + 6, ty, cols[0]! - 12, body);
      for (let i = 1; i < 4; i++) sheet.fitText(f.page, cells[i]!, xs[i]!, ty, cols[i]! - 6, { ...body, align: "right" });
      f.y += rowH;
      f.rule("#dddddd", 0.6);
    }
    f.y += 8 * k;

    // Totals.
    const boxW = f.width * 0.56, boxX = pad + f.width - boxW;
    const row = (a: string, b: string, s: TextStyle = body) => {
      f.need(sheet.lineHeight(s) + 3);
      sheet.text(f.page, a, boxX, f.y, boxW * 0.5, s);
      sheet.fitText(f.page, b, boxX + boxW * 0.5, f.y, boxW * 0.5 - 6, { ...s, align: "right" });
      f.y += sheet.lineHeight(s) + 3;
    };
    for (const [a, b] of summary(r, t)) row(a, b);
    const big: TextStyle = { ...body, size: 12 * k, bold: true, color: onC };
    const bh = sheet.lineHeight(big) + 8 * k;
    f.need(bh + 40 * k);
    f.y += 3 * k;
    sheet.rect(f.page, boxX - 8, f.y, boxW + 8, bh, c);
    sheet.text(f.page, "Total", boxX, f.y + 4 * k, boxW * 0.3, big);
    sheet.fitText(f.page, m(t.total), boxX + boxW * 0.3, f.y + 4 * k, boxW * 0.7 - 6, { ...big, align: "right" });
    f.y += bh + 5 * k;
    for (const [a, b] of settled(r, t)) row(a, b, { ...body, bold: a !== "Amount paid" });

    if (r.note.trim()) {
      f.y += 16 * k;
      f.text(r.note.trim(), { ...body, color: GREY, align: "center" });
    }
  });
}

/** The lines between the items and the total, only when there's something to show. */
function summary(r: Receipt, t: Totals): [string, string][] {
  const m = (n: bigint) => money(n, r.currency);
  const out: [string, string][] = [];
  if (t.discount || t.tax || t.delivery) out.push(["Subtotal", m(t.subtotal)]);
  if (t.discount) out.push([r.discountType === "percent" ? `Discount (${r.discount.trim()}%)` : "Discount", `-${m(t.discount)}`]);
  if (t.tax) out.push([`${r.taxName.trim() || "Tax"} (${r.tax.trim()}%)`, m(t.tax)]);
  if (t.delivery) out.push(["Delivery", m(t.delivery)]);
  return out;
}

function settled(r: Receipt, t: Totals): [string, string][] {
  const m = (n: bigint) => money(n, r.currency);
  const out: [string, string][] = [["Amount paid", m(t.paid)]];
  if (t.balance) out.push(["Balance due", m(t.balance)]);
  if (t.change) out.push(["Change", m(t.change)]);
  return out;
}

async function slip(r: Receipt, look: Look, load?: FontLoader): Promise<Built> {
  const width = mm(80), pad = 14;
  const t = totals(r);
  const m = (n: bigint) => money(n, r.currency);
  const body: TextStyle = { size: 8.6, leading: 1.4, color: "#111111" };
  const mid: TextStyle = { ...body, align: "center" };

  const make = (height: number, done: (y: number) => void) =>
    buildPdf({ family: "lato", size: [width, height], top: pad, bottom: 0, title: titleOf(r), author: r.business.trim() || undefined, load }, async (sheet) => {
      const f = new Flow(sheet, pad, width - pad * 2);
      const logo = await logoOf(sheet.doc, r.logo);
      const dash = () => {
        f.y += 6;
        f.rule("#777777", 0.7, [3, 2.5]);
        f.y += 6;
      };
      const pair = (a: string, b: string, s: TextStyle = body) => {
        const half = f.width / 2;
        const y = sheet.text(0, a, pad, f.y, half, s);
        f.y = Math.max(y, sheet.fitText(0, b, pad + half, f.y, half, { ...s, align: "right" })) + 1.5;
      };
      if (logo) f.y += sheet.image(0, logo, pad, f.y, f.width, 44, "center").height + 6;
      f.text(r.business.trim() || "Your business", { ...mid, size: 13, bold: true, leading: 1.2, color: look.accent });
      const contact = contactOf(r);
      if (contact) f.text(contact, { ...mid, size: 7.8, color: GREY });
      dash();
      for (const [a, b] of [["Receipt no.", r.number.trim()], ["Date", longDate(r.date)], ["Customer", r.customer.trim()], ["Paid by", r.method.trim()]]) if (b) pair(a!, b);
      dash();
      for (const { item, total } of t.lines) {
        f.text(item.name.trim(), { ...body, bold: true });
        pair(`${item.qty.trim()} × ${unitPrice(item.price, r.currency)}`, m(total));
        f.y += 2;
      }
      dash();
      for (const [a, b] of summary(r, t)) pair(a, b);
      pair("Total", m(t.total), { ...body, size: 12, bold: true });
      for (const [a, b] of settled(r, t)) pair(a, b, { ...body, bold: a !== "Amount paid" });
      if (r.note.trim()) {
        dash();
        f.text(r.note.trim(), { ...mid, color: GREY });
      }
      done(f.y + pad);
    });

  // Measure on a very tall page, then draw again at the right length. 14,400 points is the PDF limit.
  let height = 0;
  await make(14_400, (y) => (height = Math.min(14_400, Math.ceil(y))));
  return make(height, () => {});
}

export const receiptFile = (r: Receipt, ext: string) => `${fileName(r.business, "receipt", r.number)}.${ext}`;
