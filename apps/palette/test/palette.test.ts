import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, exportAs, fromHex, fromLab, mainColours, textOn, toHex, toHsl, toLab, write, type Rgb } from "../src/lib/palette.ts";

const picture = (...parts: [Rgb, number, number?][]) => new Uint8ClampedArray(parts.flatMap(([c, n, a = 255]) => Array.from({ length: n }, () => [...c, a]).flat()));

test("finds flat colours exactly, largest first", () => {
  const got = mainColours(picture([[200, 30, 40], 100], [[20, 60, 200], 300], [[250, 220, 60], 50]), 3);
  assert.deepEqual(got.map((c) => c.hex), ["#143cc8", "#c81e28", "#fadc3c"]);
  assert.ok(Math.abs(got[0]!.share - 300 / 450) < 1e-9);
});

test("a small bright colour isn't lost among many shades of grey", () => {
  const greys = Array.from({ length: 60 }, (_, i): [Rgb, number] => [[90 + i, 90 + i, 90 + i], 40]);
  assert.ok(mainColours(picture(...greys, [[255, 0, 0], 60]), 4).some((c) => c.rgb[0] > 240 && c.rgb[1] < 30));
});

test("clear pixels, empty pictures and few colours", () => {
  assert.deepEqual(mainColours(picture([[255, 0, 0], 50, 0]), 5), []);
  assert.deepEqual(mainColours(picture([[1, 2, 3], 9]), 5).map((c) => c.hex), ["#010203"]);
});

test("a few mixed pixels along an edge aren't main colours", () => {
  const got = mainColours(picture([[31, 79, 216], 6000], [[255, 225, 77], 3000], [[17, 17, 17], 900], [[143, 152, 146], 8]), 6);
  assert.deepEqual(got.map((c) => c.hex), ["#1f4fd8", "#ffe14d", "#111111"]);
});

test("colour conversions", () => {
  for (const h of ["#000000", "#ffffff", "#1f4fd8", "#ffe14d", "#00ff00"]) assert.equal(toHex(fromLab(toLab(fromHex(h)))), h);
  assert.equal(toHsl([255, 0, 0]), "hsl(0, 100%, 50%)");
  assert.equal(toHsl([31, 79, 216]), "hsl(224, 75%, 48%)");
  assert.equal(toHsl([128, 128, 128]), "hsl(0, 0%, 50%)");
  assert.equal(Math.round(contrast([0, 0, 0], [255, 255, 255])), 21);
  assert.equal(textOn([255, 225, 77]), "#000000");
  assert.equal(write([1, 171, 255], "hex"), "#01ABFF");
});

test("exports", () => {
  assert.equal(exportAs([[255, 0, 0]], "css", "hex"), ":root {\n  --colour-1: #FF0000;\n}");
  assert.deepEqual(JSON.parse(exportAs([[255, 0, 0], [0, 0, 0]], "json", "rgb")), ["rgb(255, 0, 0)", "rgb(0, 0, 0)"]);
});
