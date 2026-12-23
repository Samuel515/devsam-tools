import assert from "node:assert/strict";
import { test } from "node:test";
import { designs, fileName, fontFor, occasions, palettes, place, sizes, START, wordsOf, type Measure, type OccasionId, type SizeId } from "../src/lib/invite.ts";

const measure: Measure = (t, _f, _w, size) => [...t].length * size * 0.5;
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number]; return (x + 0.05) / (y + 0.05); };

test("every design, size and sample fits its space", () => {
  for (const d of designs) for (const size of Object.keys(sizes) as SizeId[]) for (const occasion of Object.keys(occasions) as OccasionId[]) {
    const r = place({ ...START, design: d.id, size, occasion }, measure), s = sizes[size], at = `${d.id} ${size} ${occasion}`;
    assert.ok(!r.tight && !r.missing.length, at);
    for (const l of r.lines) {
      assert.ok(measure(l.text, l.font, l.weight, l.size) <= s.w * (1 - d.safe.x * 2) + 0.01, at);
      assert.ok(l.y > s.h * d.safe.top && l.y < s.h * (1 - d.safe.bottom), at);
    }
  }
});
test("long wording shrinks and is never cut", () => {
  const title = "Oluwaseun-Abiodun-Christopher & Chukwuemeka-Nnamdi", text = "word ".repeat(120).trim();
  const r = place({ ...START, title, text }, measure);
  assert.equal(r.lines.map((l) => l.text).join(" "), `${title} ${text}`);
  assert.ok(r.tight);
  assert.ok(r.lines.every((l) => l.y < sizes.post.h * 0.87));
});
test("no word is left alone on the last line", () => {
  const r = place({ ...START, text: "invites you to the naming ceremony of our little son" }, measure).lines.map((l) => l.text.length);
  assert.ok(r.length === 2 && Math.abs(r[0]! - r[1]!) < 12, String(r));
});
test("the sample goes away once something is typed", () => {
  assert.equal(wordsOf(START).title, "Adaeze & Tunde");
  assert.deepEqual(place({ ...START, title: "Us" }, measure).lines.map((l) => l.text), ["Us"]);
});
test("letters a font lacks move the line to one that has them", () => {
  assert.deepEqual(fontFor("Ọlá Ṣadé", "dancing-script"), { font: "great-vibes", missing: [] });
  assert.deepEqual(fontFor("₦5,000 Ṣadé", "playfair-display"), { font: "montserrat", missing: [] });
  assert.deepEqual(fontFor("Ada", "pinyon-script"), { font: "pinyon-script", missing: [] });
  assert.deepEqual(fontFor("ƙarfe ɗaya", "baloo-2").font, "montserrat");
  assert.deepEqual(fontFor("Party 🎉", "baloo-2").missing, ["🎉"]);
});
test("colours are easy to read", () => {
  for (const p of palettes) {
    assert.ok(contrast(p.bg, p.ink) >= 7, p.id);
    assert.ok(contrast(p.bg, p.accent) >= 4.5, `${p.id} ${contrast(p.bg, p.accent)}`);
  }
});
test("file names", () => {
  assert.equal(fileName({ ...START, title: "Adá & Tunde!" }, "png"), "adá-tunde-invitation.png");
  assert.equal(fileName(START, "pdf"), "invitation.pdf");
});
