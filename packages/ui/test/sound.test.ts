// Run with: npm test -w packages/ui. The parts that need a browser's sound decoder aren't covered here.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fadeAt, overlap, partsOf } from "../src/lib/sound.ts";
import { BlobWriter, loudness, stampedName, stopwatch } from "../src/lib/capture.ts";
import { firstVoice, readingSeconds, sortVoices, splitSentences } from "../src/lib/speech.ts";

test("pieces are cut to the sample, and neighbours neither overlap nor leave a gap", () => {
  assert.deepEqual(overlap(1, 1000, 1000, 1.25, 1.5), [250, 500]);
  assert.deepEqual(overlap(1, 1000, 1000, 0, 9), [0, 1000]);
  assert.deepEqual(overlap(1, 1000, 1000, 5, 9), [1000, 1000]);
  const [, a] = overlap(0, 48000, 48000, 0, 0.33333);
  const [b] = overlap(0, 48000, 48000, 0.33333, 1);
  assert.equal(a, b);
});

test("keeping a part and cutting it out cover the whole file between them", () => {
  assert.deepEqual(partsOf(10, { start: 2, end: 5 }, "keep"), [{ start: 2, end: 5 }]);
  assert.deepEqual(partsOf(10, { start: 2, end: 5 }, "remove"), [{ start: 0, end: 2 }, { start: 5, end: 10 }]);
  assert.deepEqual(partsOf(10, { start: 0, end: 5 }, "remove"), [{ start: 5, end: 10 }]);
  assert.deepEqual(partsOf(10, { start: 0, end: 10 }, "remove"), []);
});

test("fades start and end in silence, and leave the middle alone", () => {
  assert.equal(fadeAt(0, 10, 2, 2), 0);
  assert.equal(fadeAt(1, 10, 2, 2), 0.5);
  assert.equal(fadeAt(5, 10, 2, 2), 1);
  assert.equal(fadeAt(10, 10, 2, 2), 0);
  assert.equal(fadeAt(0, 10, 0, 0), 1);
});

test("recorded files are put together in order, with late changes to earlier parts", async () => {
  const w = new BlobWriter();
  const bytes = (...n: number[]) => new Uint8Array(n);
  w.write({ position: 0, data: bytes(1, 2, 3, 4) });
  w.write({ position: 4, data: bytes(5, 6) });
  w.write({ position: 1, data: bytes(9, 9) });
  w.write({ position: 5, data: bytes(7, 8) });
  const b = w.finish("video/mp4");
  assert.equal(b.type, "video/mp4");
  assert.deepEqual([...new Uint8Array(await b.arrayBuffer())], [1, 9, 9, 4, 5, 7, 8]);
  assert.throws(() => w.write({ position: 50, data: bytes(1) }));
});

test("the clock leaves out pauses", () => {
  let t = 0;
  const c = stopwatch(() => t);
  t = 5000;
  c.pause();
  t = 60000;
  assert.equal(c.seconds(), 5);
  c.pause();
  c.resume();
  c.resume();
  t = 62000;
  assert.equal(c.seconds(), 7);
});

test("levels and names", () => {
  assert.equal(loudness(0), 0);
  assert.equal(loudness(1), 1);
  assert.ok(loudness(0.1) > 0.6 && loudness(0.1) < 0.7);
  assert.equal(stampedName("Screen", new Date(2026, 0, 5, 9, 7)), "Screen 2026-01-05 09.07");
});

test("sentences keep their place in the text", () => {
  const text = "Title without a stop\n\nHello there. How are you?\n  - An item\n***\n";
  const s = splitSentences(text, "en");
  assert.deepEqual(s.map((x) => x.text), ["Title without a stop", "Hello there.", "How are you?", "- An item"]);
  for (const x of s) assert.equal(text.slice(x.start, x.end), x.text);
});

test("long sentences are split without losing words, in any script", () => {
  for (const text of ["word ".repeat(300).trim(), `${"one two three, ".repeat(40)}end.`, "字".repeat(700)]) {
    const s = splitSentences(text);
    assert.ok(s.length > 1 && s.every((x) => x.text.length <= 221));
    assert.equal(s.map((x) => x.text).join("").replace(/\s/g, ""), text.replace(/\s/g, ""));
  }
  assert.deepEqual(splitSentences(" \n ... \n"), []);
  assert.equal(splitSentences("Hi.", "not a language!").length, 1);
});

const v = (name: string, lang: string, localService: boolean, isDefault = false) => ({ voiceURI: name, name, lang, localService, default: isDefault });

test("an online voice is never the first choice", () => {
  const list = sortVoices([v("Online", "en-NG", false, true), v("French", "fr-FR", true), v("British", "en_GB", true)], ["en-NG"]);
  assert.deepEqual(list.map((x) => x.name), ["Online", "British", "French"]);
  assert.equal(firstVoice(list, ["en-NG"])?.name, "British");
  assert.equal(firstVoice([v("Online", "en-NG", false, true)], ["en-NG"]), null);
  assert.equal(firstVoice(list, ["yo"])?.name, "British");
});

test("reading time falls as the speed goes up", () => {
  assert.equal(readingSeconds("word ".repeat(165), 1), 60);
  assert.equal(readingSeconds("word ".repeat(165), 2), 30);
});
