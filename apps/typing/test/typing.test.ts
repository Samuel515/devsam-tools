import assert from "node:assert/strict";
import { test } from "node:test";
import { accuracy, count, finished, noKeys, score, tidy, toWords, worst, wpm } from "../src/lib/score.ts";
import { more, SENTENCES, WORDS } from "../src/lib/text.ts";

const words = ["the", "cat", "sat"];
const type = (steps: string[], target = words) => steps.reduce((s, now) => ({ keys: count(s.keys, target, s.at, now), at: now }), { keys: noKeys(), at: "" }).keys;
const letters = (s: string) => [...s].map((_, i) => s.slice(0, i + 1));

test("speed counts right characters, five to a word", () => {
  assert.deepEqual(score(words, "the cat sat"), { right: 11, all: 11, words: 2, wrongWords: 0 });
  assert.equal(wpm(250, 60_000), 50);
  assert.equal(wpm(250, 30_000), 100);
  assert.equal(wpm(5, 0), 0);
});

test("one wrong word doesn't spoil the next", () => {
  assert.deepEqual(score(words, "teh cat s"), { right: 5, all: 9, words: 2, wrongWords: 1 });
  assert.deepEqual(score(words, "the ca sat"), { right: 7, all: 10, words: 2, wrongWords: 1 });
  assert.equal(score(words, "the cax").right, 4);
});

test("accuracy keeps mistakes that were fixed", () => {
  const k = type(["t", "th", "thw", "th", "the"]);
  assert.deepEqual(k, { right: 3, wrong: 1, missed: { e: 1 } });
  assert.equal(accuracy(k), 75);
  assert.equal(accuracy(noKeys()), 100);
});

test("a space too early or too late is a mistake", () => {
  assert.deepEqual(type(letters("th cat")).missed, { e: 1 });
  assert.deepEqual(type(letters("thee")).missed, { " ": 1 });
  assert.deepEqual(worst(type(letters("xhx xat"))), [["t", 1], ["e", 1], ["c", 1]]);
});

test("whole words from a phone keyboard, and words it changes", () => {
  assert.equal(type(["the", "the cat"]).right, 7);
  const k = type(["the", "the car", "the cat"]);
  assert.deepEqual([k.right, k.wrong], [7, 1]);
});

test("the end of a set text", () => {
  assert.equal(finished(words, "the cat sa"), false);
  assert.equal(finished(words, "the cat sat"), true);
  assert.equal(finished(words, "the cat sax"), false);
  assert.equal(finished(words, "the cat sax "), true);
});

test("curly quotes and extra spaces", () => {
  assert.equal(tidy("  it’s  “so”\n"), `it's "so" `);
  assert.deepEqual(toWords(" a\n\tb  c "), ["a", "b", "c"]);
});

test("texts are plain, long enough and never repeat a word at once", () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  for (const s of SENTENCES) assert.match(s, /^[\w ,.;:']+$/);
  for (const source of ["words", "sentences"] as const) assert.ok(more(source, 700).length >= 700);
  const w = more("words", 3000);
  assert.ok(w.every((x, i) => x !== w[i - 1]));
});
