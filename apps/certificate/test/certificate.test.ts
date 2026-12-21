// Run with: npm test -w apps/certificate
import assert from "node:assert/strict";
import { test } from "node:test";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { certificateFile, designs, emptyCertificate, MOST, problems, renderCertificates, sampleCertificate, warnings, type Certificate } from "../src/lib/certificate.ts";
import { fillIn, numberAt, readPeople } from "../src/lib/people.ts";

const flat = (s: string) => s.normalize("NFC").replace(/\s+/g, "");
const names = (t: string) => readPeople(t).rows.map((r) => r.name);

test("lists of names are read as typed", () => {
  assert.deepEqual(names("Ada\n\n  Bola  \r\nChi"), ["Ada", "Bola", "Chi"]);
  assert.deepEqual(names("Okafor, Ngozi\nBello, Ada"), ["Okafor, Ngozi", "Bello, Ada"]);
  assert.deepEqual(names("Name\nAda\nBola"), ["Ada", "Bola"]);
  assert.deepEqual(names('"Okafor, Ngozi"\nAda'), ["Okafor, Ngozi", "Ada"]);
  assert.deepEqual(names(""), []);
});

test("tables from a spreadsheet keep their columns", () => {
  const p = readPeople('\uFEFFName\tCourse\tScore\nAda\tExcel\t91\nBola\tWord\t');
  assert.deepEqual(p.columns, ["name", "course", "score"]);
  assert.deepEqual(p.rows[0], { name: "Ada", course: "Excel", score: "91" });
  assert.deepEqual(readPeople('Full name,Award\n"Okafor, Ngozi","Best ""all-round"""').rows, [{ name: "Okafor, Ngozi", award: 'Best "all-round"' }]);
  assert.equal(fillIn("for {Course}, {name} {Other}", p.rows[0]!), "for Excel, Ada {Other}");
});

test("numbers count up and keep their zeros", () => {
  assert.equal(numberAt("CERT-007", 3), "CERT-010");
  assert.equal(numberAt("2026/099/A", 1), "2026/100/A");
  assert.equal(numberAt("Special", 4), "Special");
});

test("problems and warnings are explained", () => {
  assert.deepEqual(problems(sampleCertificate), []);
  assert.equal(problems(emptyCertificate).length, 1);
  assert.match(problems({ ...sampleCertificate, body: "for {grade}" })[0]!, /"grade"/);
  assert.match(problems({ ...sampleCertificate, names: "x\n".repeat(MOST + 1) })[0]!, /501/);
  assert.match(warnings({ ...sampleCertificate, names: "Ada\nBola\nada" })[0]!, /ada/);
  assert.match(warnings({ ...sampleCertificate, body: "{score}", names: "Name,Score\nAda,9\nBola," })[0]!, /Bola/);
});

const long: Partial<Certificate> = {
  org: "Example International Institute of Vocational Training and Community Development", title: "Certificate of Outstanding Achievement and Participation",
  body: "for completing the twelve-week programme in small business bookkeeping, stock control and customer service, and for helping other students throughout the course, with a final score of {score}.",
};

for (const { id } of designs)
  test(`${id}: everything is on the page, in place, with nothing overlapping`, async () => {
    for (const paper of ["a4", "letter"] as const) for (const extra of [{}, long]) {
      const c: Certificate = { ...sampleCertificate, ...extra, design: id, paper, names: "Name,Score\nOluwaseun Adébáyọ̀-Ọlátúnjí Chukwuemeka Example,91\nAda,88" };
      const b = await renderCertificates(c, 0, Infinity, diskFonts);
      assert.equal(b.pages, 2);
      assert.deepEqual(b.missing, []);
      const text = (await pdfText(b.bytes)).map(flat);
      for (const v of [c.org, c.title, c.intro, "Oluwaseun Adébáyọ̀-Ọlátúnjí Chukwuemeka Example", c.date, "ETC-001", "Ngozi Example", "Course Tutor", "Tunde Sample"]) assert.ok(text[0]!.includes(flat(v)), `lost ${v}`);
      assert.ok(text[1]!.includes("ETC-002") && text[1]!.includes("Ada"));
      if (extra === long) assert.ok(text[1]!.includes(flat("score of 88.")));
      const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
      const page = await (await getDocument({ data: b.bytes.slice(), verbosity: 0 }).promise).getPage(1);
      const [, , W, H] = page.view as [number, number, number, number];
      const list = (await page.getTextContent()).items.flatMap((t) => ("str" in t && t.str.trim() ? [{ s: t.str, x: t.transform[4] as number, y: H - t.transform[5], w: t.width, h: t.height }] : []));
      for (const t of list) assert.ok(t.x > 20 && t.x + t.w < W - 20 && t.y - t.h > 15 && t.y < H - 20, `outside: ${t.s}`);
      for (const [i, p] of list.entries()) for (const q of list.slice(i + 1)) assert.ok(p.x + p.w <= q.x + 0.5 || q.x + q.w <= p.x + 0.5 || p.y - p.h * 0.7 >= q.y + 0.5 || q.y - q.h * 0.7 >= p.y + 0.5 || p.y === q.y, `overlap: ${p.s} / ${q.s}`);
    }
  });

test("numbering carries on when pages are made one at a time", async () => {
  const c = { ...sampleCertificate, names: "Ada\nBola\nChi" };
  assert.match((await pdfText((await renderCertificates(c, 2, 3, diskFonts)).bytes))[0]!, /Chi[\s\S]*ETC-003|ETC-003[\s\S]*Chi/);
  assert.equal(certificateFile(c, "Ngọ́zi Example"), "Ngozi-Example-Certificate-of-Completion.pdf");
});
