// Run with: npm test -w apps/cv
import assert from "node:assert/strict";
import { test } from "node:test";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { emptyCv, lines, readCv, sampleCv, type Cv } from "../src/lib/model.ts";
import { cvFileName, renderCv, sectionOrder, type Look } from "../src/lib/render.ts";
import { sectionTitles, templates } from "../src/lib/templates.ts";

const look = (o: Partial<Look> = {}): Look => ({ template: "engineering", accent: "", paper: "a4", size: "normal", order: [], ...o });
const flat = (s: string[]) => s.join(" ").replace(/\s+/g, " ");

test("every template lists every section once", () => {
  for (const t of templates) assert.deepEqual([...t.order].sort(), Object.keys(sectionTitles).sort(), t.id);
});

for (const t of templates) {
  test(`${t.id}: the text in the PDF can be read back in full`, async () => {
    const r = await renderCv(sampleCv, look({ template: t.id }), diskFonts);
    const text = flat(await pdfText(r.bytes));
    for (const s of ["Adaeze Bello", "adaeze@example.com", "+234 800 000 0000", "Operations Coordinator, Example Logistics, Ibadan", "BSc Business Administration", "Mar 2023 – Present", "Excel, Google Sheets", "Supply Chain Foundations", "Yoruba"])
      assert.ok(text.includes(s) || text.includes(s.replace(", Example", " , Example")), `${t.id} lost "${s}" in: ${text.slice(0, 900)}`);
    assert.equal(r.pages, 1);
    assert.deepEqual(r.missing, []);
  });
}

test("Nigerian names keep every letter and tone mark in every font", async () => {
  const cv: Cv = { ...sampleCv, name: "Ọláṣubọ̀mí Adébáyọ̀", profile: "Ìbàdàn, Ẹ̀gbá, Ụmụahịa, Ɓauchi, ƙasa. Earned ₦500,000." };
  for (const t of templates) {
    const r = await renderCv(cv, look({ template: t.id }), diskFonts);
    const text = flat(await pdfText(r.bytes)).normalize("NFC");
    assert.deepEqual(r.missing, [], t.id);
    for (const w of ["Ọláṣubọ̀mí Adébáyọ̀", "Ẹ̀gbá", "Ụmụahịa", "Ɓauchi", "₦500,000"]) assert.ok(text.includes(w.normalize("NFC")), `${t.id} lost ${w}: ${text.slice(0, 200)}`);
  }
});

test("characters that can't be drawn are reported, not hidden", async () => {
  const r = await renderCv({ ...sampleCv, profile: "Ships 🚀 fast" }, look(), diskFonts);
  assert.deepEqual(r.missing, ["🚀"]);
});

test("a long CV runs on to more pages, and one page is only claimed when it fits", async () => {
  const job = sampleCv.experience[0]!;
  const long: Cv = { ...sampleCv, experience: Array.from({ length: 14 }, (_, i) => ({ ...job, id: String(i), org: `Company ${i}` })) };
  for (const t of templates) {
    const r = await renderCv(long, look({ template: t.id }), diskFonts);
    assert.ok(r.pages > 1, t.id);
    const text = flat(await pdfText(r.bytes));
    for (let i = 0; i < 14; i++) assert.ok(text.includes(`Company ${i}`), `${t.id} lost company ${i}`);
  }
  assert.equal((await renderCv(long, look({ size: "one" }), diskFonts)).fits, false);
  const four = { ...long, experience: long.experience.slice(0, 5) };
  assert.equal((await renderCv(four, look(), diskFonts)).pages, 2);
  const one = await renderCv(four, look({ size: "one" }), diskFonts);
  assert.ok(one.fits && one.pages === 1 && one.scale < 1);
});

test("an empty CV and a very long word don't break anything", async () => {
  for (const t of templates) {
    assert.equal((await renderCv(emptyCv, look({ template: t.id }), diskFonts)).pages, 1);
    await renderCv({ ...sampleCv, name: "A".repeat(90), links: "example.com/" + "x".repeat(300) }, look({ template: t.id }), diskFonts);
  }
});

test("empty sections are left out", async () => {
  const text = flat(await pdfText((await renderCv({ ...sampleCv, projects: [], awards: "", certificates: [] }, look(), diskFonts)).bytes));
  assert.ok(!text.includes("Selected projects") && !text.includes("Awards") && !text.includes("Certifications"));
});

test("a custom section order is used only when it's complete", () => {
  const own = templates[0]!.order;
  assert.deepEqual(sectionOrder(look({ order: [...own].reverse() })), [...own].reverse());
  assert.deepEqual(sectionOrder(look({ order: ["profile"] })), own);
});

test("bullets typed by hand aren't doubled, and bold marks survive", () => {
  assert.deepEqual(lines("- one\n• two\n\n**Bold:** three"), ["one", "two", "**Bold:** three"]);
});

test("saved drafts load, and other files are refused", () => {
  assert.deepEqual(flatIds(readCv(JSON.parse(JSON.stringify(sampleCv)))), flatIds(sampleCv));
  assert.throws(() => readCv({ hello: 1 }));
  assert.throws(() => readCv(null));
  assert.equal(readCv({ name: "A", experience: [null, { role: 5 }] }).experience[0]!.role, "");
});
const flatIds = (cv: Cv) => JSON.stringify(cv, (k, v) => (k === "id" ? undefined : v));

test("file names are safe", () => {
  assert.equal(cvFileName({ ...sampleCv, name: "Adé Ọlá / Jr." }), "Ade-Ola-Jr-CV.pdf");
  assert.equal(cvFileName(emptyCv), "CV.pdf");
});
