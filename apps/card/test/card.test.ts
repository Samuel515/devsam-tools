// Run with: npm test -w apps/card
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument } from "pdf-lib";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { cardFile, designs, emptyCard, problems, qrMatrix, qrText, renderCard, sampleCard, sizes, type Card, type Output } from "../src/lib/card.ts";

const draw = (c: Card, o: Output = "screen", paper: "a4" | "letter" = "a4") => renderCard(c, o, paper, diskFonts);
const flat = (s: string) => s.replace(/\s+/g, "");
const MM = 72 / 25.4;
// A 2×1 red PNG.
const logo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAADUlEQVR4nGP4z8AARAAH/gH/pBr3nQAAAABJRU5ErkJggg==";
const long: Card = {
  ...sampleCard,
  name: "Oluwaseun Adébáyọ̀-Ọlátúnjí Example", title: "Senior Regional Operations and Partnerships Coordinator", company: "Example International Logistics and Haulage Services Limited",
  tagline: "Delivered on time, everywhere, every day", email: "a.very.long.address.for.testing@subdomain.example.com", address: "Suite 14, Second Floor, 112 Sample Street, Off Example Avenue, Ibadan, Oyo State",
};

/** Every piece of text with its box, in points from the top left. */
async function boxes(bytes: Uint8Array, page = 1) {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const p = await (await getDocument({ data: bytes.slice(), verbosity: 0 }).promise).getPage(page);
  const h = p.view[3]!;
  return (await p.getTextContent()).items.flatMap((t) => ("str" in t && t.str.trim() ? [{ s: t.str, x: t.transform[4] as number, y: h - (t.transform[5] as number), w: t.width, size: t.height }] : []));
}

for (const { id } of designs) {
  test(`${id}: every detail is on the card and inside the safe area`, async () => {
    for (const size of ["eu", "us"] as const)
      for (const c of [sampleCard, long, { ...long, logo }]) {
        const b = await draw({ ...c, design: id, size });
        const text = flat((await pdfText(b.bytes)).join(""));
        for (const v of [c.name, c.title, c.company, c.tagline, c.phone, c.email, c.website, c.address]) assert.ok(text.includes(flat(v.normalize("NFC"))), `${size} lost ${v}`);
        assert.deepEqual(b.missing, []);
        const { w, h } = sizes[size];
        const list = await boxes(b.bytes);
        for (const t of list) assert.ok(t.x >= 4 * MM && t.x + t.w <= w - 4 * MM && t.y - t.size * 0.75 >= 4 * MM && t.y <= h - 4 * MM, `${size} outside: ${t.s} ${JSON.stringify(t)} of ${w}×${h}`);
        // Lines never sit on top of each other.
        for (const [i, p] of list.entries()) for (const q of list.slice(i + 1)) assert.ok(p.x + p.w <= q.x + 0.5 || q.x + q.w <= p.x + 0.5 || Math.abs(p.y - q.y) > Math.min(p.size, q.size) * 0.85 || p.y === q.y, `${size} overlap: ${p.s} / ${q.s}`);
      }
  });
}

test("ordinary details stay readable in every design", async () => {
  for (const { id } of designs) for (const size of ["eu", "us"] as const) assert.ok((await draw({ ...sampleCard, design: id, size })).smallest >= 6, `${id} ${size}`);
});

test("the print shop file has bleed and marks where to cut", async () => {
  for (const [size, w, h, bleed] of [["eu", 85, 55, 3], ["us", 88.9, 50.8, 3.175]] as const) {
    const doc = await PDFDocument.load((await draw({ ...sampleCard, size, back: "brand" }, "print")).bytes);
    assert.equal(doc.getPageCount(), 2);
    for (const p of doc.getPages()) {
      const t = p.getTrimBox();
      for (const [got, want] of [[t.width, w], [t.height, h], [t.x, bleed], [p.getWidth(), w + bleed * 2], [p.getHeight(), h + bleed * 2]] as const) assert.ok(Math.abs(got / MM - want) < 0.01, `${got / MM} ${want}`);
    }
  }
});

test("a sheet holds ten full-size cards, and metric cards always go on A4", async () => {
  const count = async (c: Card, paper: "a4" | "letter") => {
    const b = await draw(c, "sheet", paper);
    const p = (await PDFDocument.load(b.bytes)).getPage(0);
    return [flat((await pdfText(b.bytes))[0]!).split("AdaezeBello").length - 1, Math.round(p.getWidth())];
  };
  assert.deepEqual(await count(sampleCard, "letter"), [10, 595]);
  assert.deepEqual(await count({ ...sampleCard, size: "us" }, "letter"), [10, 612]);
});

test("the QR code holds the contact or the website", () => {
  const v = qrText({ ...sampleCard, back: "qr", company: "A; B, C" });
  for (const s of ["BEGIN:VCARD\nVERSION:3.0\nN:Bello;Adaeze;;;\nFN:Adaeze Bello", "ORG:A\\; B\\, C", "TEL;TYPE=CELL:+2348000000000", "URL:https://example.com", "END:VCARD"]) assert.ok(v.includes(s), s);
  assert.equal(qrText({ ...sampleCard, qr: "website" }), "https://example.com");
  assert.equal(qrText({ ...sampleCard, qr: "website", website: "not a site" }), "");
  const m = qrMatrix(v);
  assert.equal((m.length - 17) % 4, 0);
});

test("problems are explained", () => {
  assert.deepEqual(problems(sampleCard), []);
  assert.equal(problems(emptyCard).length, 1);
  assert.equal(problems({ ...sampleCard, back: "qr", qr: "website", website: "" }).length, 1);
  assert.equal(problems({ ...sampleCard, back: "qr", address: "x", company: "y".repeat(400) }).length, 1);
  assert.equal(cardFile(sampleCard, "print"), "Adaeze-Bello-card-print.pdf");
});
