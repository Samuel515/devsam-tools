import assert from "node:assert/strict";
import { test } from "node:test";
import { formats, hand, handFor, layout, left, linesPerPage, MOST_PAGES, parts, random, START, whole, type Measure } from "../src/lib/layout.ts";

const measure: Measure = (t, _h, size) => parts(t).length * size * 0.4;
const calm = { ...START, mess: 0 };

test("text wraps inside the page, and nothing is lost", () => {
  const text = Array.from({ length: 700 }, (_, i) => `word${i}`).join(" ");
  const r = layout(text, START, measure);
  assert.equal(r.pages.flat().map((w) => w.text).join(" "), text);
  assert.ok(r.pages.length > 1);
  for (const w of r.pages.flat()) {
    assert.ok(w.x >= left(START) - 0.5 && w.x + measure(w.text, w.hand, w.size) < formats.a4.w - 9, w.text);
    assert.ok(w.y < formats.a4.h - 10);
  }
});
test("blank lines, leading spaces and long words are kept", () => {
  const r = layout("a\n\n  b", calm, measure);
  assert.deepEqual(r.pages[0]!.map((w) => [w.text, w.y]), [["a", 26], ["b", 42]]);
  assert.ok(r.pages[0]![1]!.x > r.pages[0]![0]!.x);
  const long = "x".repeat(400);
  assert.equal(layout(long, calm, measure).pages.flat().map((w) => w.text).join(""), long);
});
test("a full page starts a new one, and there's a limit", () => {
  const n = linesPerPage(calm);
  assert.equal(layout(Array(n).fill("a").join("\n"), calm, measure).pages.length, 1);
  assert.equal(layout(Array(n + 1).fill("a").join("\n"), calm, measure).pages.length, 2);
  const much = layout("a\n".repeat(n * 40), calm, measure);
  assert.ok(much.cut && much.pages.length <= MOST_PAGES);
});
test("the same seed writes the same page, another one doesn't", () => {
  const a = layout("hello there", START, measure), b = layout("hello there", START, measure), c = layout("hello there", { ...START, seed: 2 }, measure);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.pages, c.pages);
  assert.equal(random(5)(), random(5)());
});
test("words with letters the hand lacks move to the spare hand", () => {
  const q = hand("caveat");
  assert.equal(handFor("hello", q).hand.id, "caveat");
  assert.deepEqual([handFor("Ọlọ́run", q).hand.id, handFor("ṣé", q).missing], ["mali", []]);
  assert.deepEqual(handFor("ƙasa", q).missing, ["ƙ"]);
  assert.deepEqual(layout("hi 😀 漢", START, measure).missing, ["😀", "漢"]);
});
test("letters keep their accents, and joined scripts stay whole", () => {
  assert.deepEqual(parts("ọ́kà"), ["ọ́", "k", "à"]);
  assert.ok(whole("سلام") && !whole("naïve!"));
});
