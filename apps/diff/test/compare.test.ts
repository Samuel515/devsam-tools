import assert from "node:assert/strict";
import { test } from "node:test";
import { compare, fold, linesOf, words, type Row } from "../src/lib/compare.ts";

const strict = { ignoreCase: false, ignoreSpace: false };
const run = (a: string, b: string, o = strict) => compare(a, b, o)!;
const text = (r: Row, side: "left" | "right") => r[side]?.parts.map((p) => p.text).join("");
const back = (rows: Row[], side: "left" | "right") => rows.filter((r) => r[side]).map((r) => text(r, side));

test("every line of both texts is kept, in order", () => {
  let seed = 7;
  const rand = (n: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % n;
  const make = () => Array.from({ length: 5 + rand(30) }, () => ["alpha one", "Beta  two", "gamma", "", "x = 1;", "beta two"][rand(6)]).join("\n");
  for (let i = 0; i < 200; i++) {
    const a = make(), b = make();
    for (const o of [strict, { ignoreCase: true, ignoreSpace: true }]) {
      const { rows } = run(a, b, o);
      assert.deepEqual(back(rows, "left"), linesOf(a));
      assert.deepEqual(back(rows, "right"), linesOf(b));
      let l = 0, r = 0;
      for (const x of rows) {
        if (x.left) assert.equal(x.left.n, ++l);
        if (x.right) assert.equal(x.right.n, ++r);
      }
    }
  }
});

test("counts added, removed and changed lines", () => {
  const r = run("one\ntwo\nthree\nfour", "one\n2 two\nthree\nfour\nfive");
  assert.deepEqual([r.added, r.removed, r.changed], [1, 0, 1]);
  assert.deepEqual([run("a\nb", "a", strict).removed, run("", "a\nb").added, run("", "").same], [1, 2, true]);
});

test("only the changed words are marked", () => {
  const [a, b] = words("the price is 500 naira", "the price is 650 naira", false);
  assert.deepEqual([a.filter((p) => p.changed), b.filter((p) => p.changed)], [[{ text: "500", changed: true }], [{ text: "650", changed: true }]]);
  assert.equal(words("completely different", "nothing shared here at all", false)[0].length, 1);
});

test("ignoring capitals and spaces shows each side's own text", () => {
  const r = run("Hello   World\nx", "hello world\ny", { ignoreCase: true, ignoreSpace: true });
  assert.deepEqual([r.rows[0]!.kind, text(r.rows[0]!, "left"), text(r.rows[0]!, "right")], ["same", "Hello   World", "hello world"]);
  const [a, b] = words("Big RED car", "big red van", true);
  assert.deepEqual([a.map((p) => p.text).join(""), b.map((p) => p.text).join("")], ["Big RED car", "big red van"]);
});

test("Windows and Mac line endings aren't shown as changes", () => {
  const r = run("a\r\nb\r\n", "a\nb\n");
  assert.deepEqual([r.same, r.endings], [true, true]);
});

test("long unchanged parts are folded and nothing is lost", () => {
  const a = Array.from({ length: 100 }, (_, i) => `line ${i}`);
  const b = a.slice();
  b[50] = "changed";
  const { rows } = run(a.join("\n"), b.join("\n"));
  const blocks = fold(rows);
  assert.deepEqual(blocks.map((x) => [x.hidden, x.rows.length]), [[true, 47], [false, 7], [true, 46]]);
  assert.deepEqual(blocks.flatMap((x) => x.rows), rows);
});
