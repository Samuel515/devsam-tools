// Run with: npm test -w apps/flash
import assert from "node:assert/strict";
import { test } from "node:test";
import { diskFonts, pdfText } from "../../../packages/ui/test/fonts.ts";
import { answer, begin, checkDecks, dayOf, grade, isDue, later, newCard, readBackup, readCards, sample, shuffle, writeBackup, writeCsv, type Card } from "../src/lib/cards.ts";
import { renderCards } from "../src/lib/print.ts";

const pairs = (t: string) => readCards(t).cards.map((c) => [c.q, c.a]);

test("levels and days", () => {
  let c = newCard("q", "a");
  assert.ok(isDue(c, "2026-12-23"));
  const days: string[] = [];
  for (let i = 0; i < 6; i++) {
    c = grade(c, true, c.due || "2026-12-23");
    days.push(c.due);
  }
  assert.deepEqual(days, ["2026-12-24", "2026-12-27", "2027-01-03", "2027-01-19", "2027-02-23", "2027-03-30"]);
  // Studying ahead of time doesn't count twice.
  assert.equal(grade(c, true, "2027-03-01"), c);
  assert.deepEqual([grade(c, false, "2027-03-01").level, grade(c, false, "2027-03-01").due], [0, "2027-03-01"]);
  assert.equal(later("2028-02-28", 1), "2028-02-29");
  assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
});

test("a missed card comes back after three others", () => {
  let s = begin(["a", "b", "c", "d", "e"]);
  s = answer(s, false);
  assert.deepEqual(s.queue, ["b", "c", "d", "a", "e"]);
  for (let i = 0; i < 4; i++) s = answer(s, true);
  s = answer(s, false);
  assert.deepEqual(s.queue, ["e"]);
  s = answer(s, false);
  s = answer(s, true);
  assert.deepEqual([s.queue.length, s.done, s.total, s.missed.join()], [0, 5, 5, "a,e"]);
  assert.equal(answer(s, true), s);
});

test("pasted lists", () => {
  assert.deepEqual(pairs("cat\tchat\ndog\tchien, m.\n"), [["cat", "chat"], ["dog", "chien, m."]]);
  assert.deepEqual(pairs("Primary colours, red, yellow, blue\nOne, two"), [["Primary colours", "red, yellow, blue"], ["One", "two"]]);
  assert.deepEqual(pairs("photosynthesis - how plants make food\ncell - the smallest unit of life, by far"), [["photosynthesis", "how plants make food"], ["cell", "the smallest unit of life, by far"]]);
  assert.deepEqual(pairs("H2O = water\nNaCl = salt"), [["H2O", "water"], ["NaCl", "salt"]]);
  assert.deepEqual(pairs('\ufeffQuestion,Answer\r\n"Say ""hi"", then?","one\r\ntwo"\r\nb,c\r\n'), [['Say "hi", then?', "one\ntwo"], ["b", "c"]]);
  assert.deepEqual(pairs('5" pipe\tfive inches'), [['5" pipe', "five inches"]]);
  assert.deepEqual(pairs("#separator:tab\n#html:true\na<br>b\t<b>c</b> &amp; d\t\n"), [["a\nb", "c & d"]]);
  const r = readCards("a\tb\nlonely\nc\td");
  assert.deepEqual([r.cards.length, r.skipped], [2, 1]);
  assert.deepEqual(readCards(" \n"), { cards: [], skipped: 0 });
});

test("files go out and come back the same", () => {
  const cards = [newCard('a "b", c', "one\ntwo; three"), newCard("Ẹ̀kọ́", "=1+1")];
  assert.deepEqual(pairs(writeCsv(cards)), cards.map((c) => [c.q, c.a]));
  const deck = { id: "x", name: "Test", cards: cards.map((c): Card => ({ ...c, level: 3, due: "2027-01-01" })) };
  const back = readBackup(writeBackup([deck]))!;
  assert.deepEqual([back[0]!.name, back[0]!.cards[0]!.q, back[0]!.cards[0]!.level, back[0]!.cards[0]!.due], ["Test", 'a "b", c', 3, "2027-01-01"]);
  assert.notEqual(back[0]!.id, "x");
  assert.equal(readBackup("{"), null);
  assert.equal(readBackup('{"app":"other","decks":[]}'), null);
  assert.deepEqual(checkDecks([null, { cards: 1 }, { cards: [null, { q: 1, a: "x" }, { q: "ok", a: "yes", level: 99, due: "soon" }] }]).map((d) => [d.name, d.cards.map((c) => [c.q, c.level, c.due])]), [["Deck", [["ok", 0, ""]]]]);
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

test("backs land behind their fronts", async () => {
  const deck = { id: "x", name: "Test", cards: Array.from({ length: 9 }, (_, i) => newCard(`Front${i}`, `Back${i}`)) };
  const { bytes, pages, cut } = await renderCards(deck, "both", "a4", diskFonts);
  assert.deepEqual([pages, cut], [4, 0]);
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const spots = async (n: number) =>
    Object.fromEntries((await (await doc.getPage(n)).getTextContent()).items.flatMap((t) => ("str" in t && t.str.trim() ? [[t.str, [t.transform[4] + t.width / 2, t.transform[5]] as [number, number]]] : [])));
  for (const [front, first] of [[1, 0], [3, 8]] as const) {
    const f = await spots(front), b = await spots(front + 1);
    for (let i = first; i < Math.min(first + 8, 9); i++) {
      // Turned over the long side: the same height, and the same distance from the other edge.
      assert.ok(Math.abs(f[`Front${i}`]![0] + b[`Back${i}`]![0] - 595.28) < 0.5, `card ${i}`);
      assert.ok(Math.abs(f[`Front${i}`]![1] - b[`Back${i}`]![1]) < 0.5);
    }
  }
});

test("long text shrinks, and is counted when it still doesn't fit", async () => {
  const deck = { ...sample(), cards: [newCard("word ".repeat(60), "Ẹ̀kọ́ 漢字"), newCard("word ".repeat(200), "b")] };
  const r = await renderCards(deck, "fold", "letter", diskFonts);
  assert.equal(r.pages, 1);
  assert.equal(r.cut, 0);
  assert.ok(r.missing.includes("漢"));
  assert.equal((await pdfText(r.bytes))[0]!.match(/word/g)!.length, 260);
  assert.equal((await renderCards({ ...deck, cards: [newCard("a\n".repeat(60), "b")] }, "fold", "letter", diskFonts)).cut, 1);
});
