import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanFolder, htmlTags, ICONS, manifest, place, wrapSvg, type Setup } from "../src/lib/favicon.ts";

const setup: Setup = { name: 'Ada & "Sons"', background: "", padding: 0, corners: 0, theme: "#1f4fd8", folder: "/" };

test("the tags and the manifest only name files that are made", () => {
  const made = new Set(["favicon.ico", "favicon.svg", "site.webmanifest", ...ICONS.map((i) => i.file)]);
  for (const folder of ["/", "icons", "https://example.com/a b/icons/"]) {
    const s = { ...setup, folder }, f = cleanFolder(folder);
    const named = [...htmlTags(s, true).matchAll(/href="([^"]+)"/g)].map((m) => m[1]!).concat(JSON.parse(manifest(s)).icons.map((i: { src: string }) => i.src));
    for (const n of named) {
      assert.ok(n.startsWith(f), n);
      assert.ok(made.has(n.slice(f.length)), n);
    }
    assert.equal(new Set(named).size, made.size);
  }
  assert.equal(cleanFolder("https://example.com/a b/icons/"), "/a%20b/icons/");
  assert.equal(cleanFolder("../x"), "/x/");
});

test("names are safe in HTML, and SVG is left out when there isn't one", () => {
  assert.match(htmlTags(setup, false), /content="Ada &amp; &quot;Sons&quot;"/);
  assert.doesNotMatch(htmlTags(setup, false), /svg/);
  assert.doesNotMatch(htmlTags({ ...setup, name: " " }, false), /title/);
  assert.equal(JSON.parse(manifest(setup)).name, 'Ada & "Sons"');
});

test("logos keep their shape and stay inside the safe circle", () => {
  assert.deepEqual(place({ width: 200, height: 100 }, 100, 0), { x: 0, y: 25, w: 100, h: 50 });
  assert.deepEqual(place({ width: 10, height: 10 }, 100, 10), { x: 10, y: 10, w: 80, h: 80 });
  for (const logo of [{ width: 1, height: 1 }, { width: 5, height: 1 }, { width: 1, height: 3 }]) {
    const p = place(logo, 512, 0, true);
    assert.ok(Math.hypot(p.w, p.h) <= 512 * 0.8 + 1e-6);
  }
});

test("SVG icons", () => {
  const s = wrapSvg("data:image/svg+xml;base64,AA", { width: 2, height: 1 }, { ...setup, background: "#fff", corners: 20 });
  assert.match(s, /rx="20" fill="#fff"/);
  assert.match(s, /y="25" width="100" height="50" clip-path/);
});
