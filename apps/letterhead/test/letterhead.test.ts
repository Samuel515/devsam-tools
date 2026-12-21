// Run with: npm test -w apps/letterhead
import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { picture, renderDocx } from "../src/lib/docx.ts";
import { boldRuns, contacts, emptyLetterhead, letterheadFile, paragraphs, renderPdf, sampleLetterhead, type Layout, type Letterhead } from "../src/lib/letterhead.ts";

const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAADUlEQVR4nGP4z8AARAAH/gH/pBr3nQAAAABJRU5ErkJggg==";
const layouts: Layout[] = ["left", "centred", "split", "band"];
const flat = (s: string) => s.normalize("NFC").replace(/\s+/g, "");
const l: Letterhead = { ...sampleLetterhead, company: "Ọlá & Sons <Ltd>", logo: png };

for (const layout of layouts) {
  test(`${layout}: the PDF has every detail`, async () => {
    for (const paper of ["a4", "letter"] as const) for (const logo of ["", png]) {
      const b = await renderPdf({ ...l, layout, paper, logo }, diskFonts);
      const text = flat((await pdfText(b.bytes)).join(""));
      for (const v of [l.company, l.tagline, ...contacts(l), l.footer, "Dear Sir or Madam", "Operations Coordinator"]) assert.ok(text.includes(flat(v)), `lost ${v}`);
      assert.equal(b.pages, 1);
    }
  });

  test(`${layout}: the Word file is well formed and has every detail`, () => {
    for (const logo of ["", png]) {
      const z = unzipSync(renderDocx({ ...l, layout, logo }));
      const xml = Object.entries(z).filter(([n]) => /\.(xml|rels)$/.test(n)).map(([n, v]) => [n, strFromU8(v)] as const);
      for (const [n, s] of xml) {
        const stack: string[] = [];
        for (const m of s.matchAll(/<(\/?)([\w:]+)[^>]*?(\/?)>/g)) { if (m[1]) assert.equal(stack.pop(), m[2], n); else if (!m[3]) stack.push(m[2]!); }
        assert.deepEqual(stack, [], n);
        assert.ok(!/&(?!amp;|lt;|gt;|quot;)/.test(s), n);
      }
      const head = strFromU8(z["word/header1.xml"]!);
      for (const v of ["Ọlá &amp; Sons &lt;Ltd&gt;", l.tagline, "example.com"]) assert.ok(head.includes(v), v);
      assert.ok(strFromU8(z["word/footer1.xml"]!).includes("RC 0000000"));
      assert.equal(!!z["word/media/logo.png"], !!logo);
    }
  });
}

test("a long letter runs on, with the letterhead on every page", async () => {
  const b = await renderPdf({ ...l, letter: Array.from({ length: 60 }, (_, i) => `Paragraph ${i + 1} has enough words in it to fill a line of the page and spill over onto the next one.`).join("\n") }, diskFonts);
  const text = await pdfText(b.bytes);
  assert.ok(b.pages > 1);
  for (const p of text) assert.ok(flat(p).includes(flat(l.company)) && flat(p).includes("RC0000000"));
  assert.ok(text.at(-1)!.includes("Paragraph 60"));
});

test("text helpers", () => {
  assert.deepEqual(paragraphs("\n\na\n\nb\n\n"), ["a", "", "b"]);
  assert.deepEqual(boldRuns("a **b** c").map((r) => r.bold), [false, true, false]);
  assert.deepEqual(contacts({ ...emptyLetterhead, address: "1 A St\nLagos", website: "https://x.com/" }), ["1 A St, Lagos", "x.com"]);
  assert.equal(letterheadFile(emptyLetterhead, "docx"), "letterhead.docx");
  assert.deepEqual([picture(png)?.width, picture(png)?.height, picture("nope")], [2, 1, null]);
});

test("the band in Word starts at the edge of the page and is as wide as the page", () => {
  const xml = strFromU8(unzipSync(renderDocx({ ...l, layout: "band" }))["word/header1.xml"]!);
  const cells = [...xml.matchAll(/<w:gridCol w:w="(\d+)"/g)].reduce((n, m) => n + Number(m[1]), 0);
  assert.ok(Math.abs(cells - 595.28 * 20) < 5, `${cells}`);
  // Word moves the whole table left by the first cell's left margin, so it has to be zero.
  assert.match(xml, /<w:tcMar><w:top[^>]*\/><w:left w:w="0"/);
});
