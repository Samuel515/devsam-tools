// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { PDFDocument, PDFName, PDFRawStream, decodePDFRawStream } from "pdf-lib";
import { A4, buildPdf, fileName, fontkit, inkOn, marked, webLink, type Family } from "../src/lib/pdfdoc.ts";
import { diskFonts, pdfText } from "./fonts.ts";

const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;()|@/%+-–•&'₦£€éáàèìòùúóíẹọṣẸỌṢịụỊỤɓɗƙ";
const families: Family[] = ["carlito", "lato", "fira", "gentium"];
const shape = (g: { path: { toSVG(): string } }) => g.path.toSVG();

for (const family of families) {
  test(`${family}: letters keep their shape in the PDF, build after build`, async () => {
    const bytes = await diskFonts(family);
    const original = fontkit.create((await diskFonts(family)).regular);
    // The same font bytes are reused for every rebuild of the preview, so check more than one.
    for (let round = 0; round < 2; round++) {
      const built = await buildPdf({ family, size: A4, top: 40, bottom: 40, title: "t", load: async () => bytes }, (s) => void s.text(0, chars, 40, 40, 500, { size: 12 }));
      assert.deepEqual(built.missing, []);
      const doc = await PDFDocument.load(built.bytes);
      let checked = 0;
      for (const [, o] of doc.context.enumerateIndirectObjects()) {
        if (!(o instanceof PDFRawStream) || !o.dict.has(PDFName.of("Length")) || o.dict.has(PDFName.of("Type"))) continue;
        const data = decodePDFRawStream(o).decode();
        if (data[0] !== 0 && String.fromCharCode(...data.slice(0, 4)) !== "true") continue;
        if (data.length < 5000) continue;
        const sub = fontkit.create(data);
        // Glyphs are numbered in order of first use, after the empty glyph 0.
        [...new Set(original.layout(chars, { liga: false, clig: false, dlig: false }).glyphs.map((g) => g.id))].forEach((gid, i) => {
          assert.equal(shape(sub.getGlyph(i + 1)), shape(original.getGlyph(gid)), `glyph ${i + 1} (${gid})`);
          checked++;
        });
      }
      assert.ok(checked >= 90, `only ${checked} glyphs checked`);
    }
  });
}

test("text wraps inside its width and long words break", async () => {
  await buildPdf({ family: "lato", size: A4, top: 40, bottom: 40, title: "t", load: diskFonts }, (s) => {
    for (const l of s.layout(`one two three four five ${"x".repeat(200)} end`, { size: 12 }, 100)) assert.ok(l.width <= 100.1, `${l.width}`);
    assert.equal(s.layout("a\n\nb", { size: 12 }, 100).length, 3);
    assert.equal(s.layout("", { size: 12 }, 100).length, 1);
  });
});

test("words split across styles stay together and keep their spaces", async () => {
  const r = await buildPdf({ family: "lato", size: A4, top: 40, bottom: 40, title: "t", load: diskFonts }, (s) => void s.text(0, marked("**CTO**, Acme and **more** here"), 40, 40, 400, { size: 12 }));
  assert.equal((await pdfText(r.bytes))[0], "CTO, Acme and more here");
});

test("web addresses become links and other text doesn't", () => {
  assert.equal(webLink("devsamtools.com/cv"), "https://devsamtools.com/cv");
  assert.equal(webLink("http://a.b"), "http://a.b");
  assert.equal(webLink("not a link"), undefined);
  assert.equal(webLink("javascript:alert(1)"), undefined);
});

test("text on a colour uses the more readable of black and white", () => {
  assert.equal(inkOn("#111111"), "#ffffff");
  assert.equal(inkOn("#ffe14d"), "#111111");
  assert.equal(inkOn("#1f3a5f"), "#ffffff");
});

test("file names drop accents and symbols", () => assert.equal(fileName("Ṣọlá & Co.", "receipt 12"), "Sola-Co-receipt-12"));

test("accents on capitals are lifted clear of the letter, and the name still copies as typed", async () => {
  const name = "Ẹ̀bùn Ọ́lá";
  const b = await buildPdf({ family: "gentium", size: A4, top: 40, bottom: 40, title: "t", load: diskFonts }, (s) => void s.text(0, name, 40, 40, 400, { size: 40 }));
  assert.equal((await pdfText(b.bytes)).join("").normalize("NFC").trim(), name.normalize("NFC"));
  const doc = await PDFDocument.load(b.bytes);
  const refs = doc.getPage(0).node.Contents() as unknown as { asArray(): unknown[] };
  const code = refs.asArray().map((r) => new TextDecoder().decode(decodePDFRawStream(doc.context.lookup(r as never) as PDFRawStream).decode())).join("\n");
  const heights = [...code.matchAll(/([\d.]+) ([\d.]+) Tm/g)].map((m) => Number(m[2]));
  assert.ok(Math.max(...heights) - Math.min(...heights) > 5, "no accent was lifted");
});
