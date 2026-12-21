// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { listOffline } from "../src/offline.ts";

const bytes = (s: string) => new TextEncoder().encode(s);
const build = (o: Record<string, string> = {}) =>
  new Map(Object.entries({ "index.html": "home", "404.html": "x", "merge/index.html": "merge", "sitemap.xml": "today", "_astro/a.js": "a", "_astro/w/avif_enc.x.wasm": "big", "_astro/ort-wasm-simd.wasm": "y", ...o }).map(([k, v]) => [k, bytes(v)]));

test("pages, files and large files are sorted into their lists", () => {
  const l = listOffline(build(), "/pdf-toolkit/");
  assert.deepEqual(l.pages, ["/pdf-toolkit/", "/pdf-toolkit/merge/"]);
  assert.deepEqual(l.files, ["a.js"]);
  assert.deepEqual(l.later, ["w/avif_enc.x.wasm"]);
});

test("the version changes with what's served, and only then", () => {
  const v = (o?: Record<string, string>) => listOffline(build(o), "/x/").version;
  assert.equal(v(), v());
  assert.equal(v({ "sitemap.xml": "tomorrow" }), v());
  assert.notEqual(v({ "merge/index.html": "new" }), v());
  assert.notEqual(v({ "_astro/a.js": "new" }), v());
  assert.notEqual(listOffline(build(), "/", { tools: ["/new/"] }).version, listOffline(build(), "/", { tools: [] }).version);
});

test("a listed file that's missing from the build stops it", () => {
  assert.throws(() => listOffline(build(), "/", { extra: ["/app-192.png"] }), /app-192/);
});
