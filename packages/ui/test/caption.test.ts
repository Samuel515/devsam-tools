// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { fitText, LINE, wrapText } from "../src/lib/caption.ts";

// Every letter is half as wide as the text size.
const at100 = (s: string) => s.length * 50;

test("wraps at spaces, keeps line breaks and breaks only words that can't fit", () => {
  assert.deepEqual(wrapText("one two three", 400, at100), { lines: ["one two", "three"], broken: false });
  assert.deepEqual(wrapText("a\n\nb", 400, at100).lines, ["a", "", "b"]);
  assert.deepEqual(wrapText("abcdefghij", 200, at100), { lines: ["abcd", "efgh", "ij"], broken: true });
});

test("text is as large as the box allows, and never larger than asked", () => {
  assert.equal(fitText("Hi", 1000, 1000, 80, at100).size, 80);
  const f = fitText("when the code works the first time", 300, 100, 200, at100);
  assert.ok(f.lines.length * f.size * LINE <= 100.01);
  assert.ok(f.lines.every((l) => (l.length * f.size) / 2 <= 300.01));
  assert.ok(f.size > 20, String(f.size));
  assert.equal(f.lines.join(" "), "when the code works the first time");
});
