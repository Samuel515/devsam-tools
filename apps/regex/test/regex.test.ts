import assert from "node:assert/strict";
import { test } from "node:test";
import { literal, MOST, pieces, run, unwrap } from "../src/lib/regex.ts";

test("finds matches, groups and names", () => {
  const { matches } = run("(?<year>\\d{4})-(\\d\\d)(x)?", "g", "2026-12 and 1999-01");
  assert.deepEqual(matches.map((m) => [m.index, m.text, m.groups]), [[0, "2026-12", ["2026", "12", undefined]], [12, "1999-01", ["1999", "01", undefined]]]);
  assert.equal(matches[0]!.names.year, "2026");
});

test("without g there's one match, and y starts at the beginning", () => {
  assert.equal(run("a", "", "aaa").matches.length, 1);
  assert.equal(run("b", "y", "ab").matches.length, 0);
  assert.equal(run("a", "gy", "aab").matches.length, 2);
});

test("replacing follows JavaScript's rules", () => {
  assert.equal(run("(\\w+) (\\w+)", "", "Ada Obi, Ada Obi", "$2 $1").replaced, "Obi Ada, Ada Obi");
  assert.equal(run("a", "g", "banana", "").replaced, "bnn");
  assert.equal(run("a", "g", "a").replaced, undefined);
});

test("empty matches don't loop for ever, and pieces give the text back", () => {
  const text = "héllo 😀 world\nline";
  for (const [p, f] of [["", "g"], ["\\b", "g"], ["o", "g"], ["zzz", "g"], [".", "gu"], ["^", "gm"]] as const) {
    const r = run(p, f, text);
    assert.equal(pieces(text, r.matches).map((x) => x.text).join(""), text);
  }
  assert.equal(run("", "g", "ab").matches.length, 3);
});

test("very many matches are cut short, but replacing covers all", () => {
  const r = run("a", "g", "a".repeat(MOST + 5), "b");
  assert.deepEqual([r.matches.length, r.more, r.replaced], [MOST, true, "b".repeat(MOST + 5)]);
});

test("pasted expressions and code", () => {
  assert.deepEqual(unwrap("/a\\/b/gi"), { pattern: "a\\/b", flags: "gi" });
  assert.equal(unwrap("a/b"), null);
  assert.equal(unwrap("/a/gg"), null);
  assert.equal(literal("a/b", "g"), "/a\\/b/g");
  assert.equal(literal("(", "g"), "");
  assert.throws(() => run("(", "", "x"), SyntaxError);
});
