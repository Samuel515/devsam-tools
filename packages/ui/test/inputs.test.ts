// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
// @ts-ignore: a plain script
import { importsOf, inputs, update } from "../../../scripts/inputs.mjs";

const file = fileURLToPath(new URL("../src/lib/files.ts", import.meta.url));
const found = (text: string) => {
  const { files, packages } = importsOf(text, file);
  return [...files.map((f: string) => basename(f)), ...packages];
};

test("every tool's inputs.json is up to date (if not: npm run inputs)", () => {
  assert.deepEqual(update(false), []);
});

test("every way of importing a file is followed", () => {
  assert.deepEqual(found(`import { a,\n  b } from "./image";`), ["image.ts"]);
  assert.deepEqual(found(`import "../styles/base.css";`), ["base.css"]);
  assert.deepEqual(found(`export * from "@devsam/ui/react/ui";`), ["ui.tsx"]);
  assert.deepEqual(found(`const m = await import("./pdf");`), ["pdf.ts"]);
  assert.deepEqual(found(`new Worker(new URL("./bg.worker.ts", import.meta.url))`), ["bg.worker.ts"]);
  assert.deepEqual(found(`@import "@fontsource/anton";`), ["@fontsource/anton"]);
  assert.deepEqual(found(`import x from "pdfjs-dist/build/pdf.mjs?url";`), ["pdfjs-dist"]);
  assert.throws(() => found(`import "./gone";`), /can't find/);
  assert.throws(() => found(`import.meta.glob("./*.ts")`), /can't follow/);
});

test("a tool lists its own guide and shared code, and nobody else's", () => {
  const files = Object.keys(inputs("csv").files).map((f) => f.replace("packages/ui/src/", ""));
  for (const f of ["guides/csv.ts", "lib/decode.ts", "styles/base.css", "app/menu.ts"]) assert.ok(files.includes(f), f);
  for (const f of ["guides/cron.ts", "lib/video.ts"]) assert.ok(!files.includes(f), f);
  assert.ok(Object.keys(inputs("qr").files).some((f) => f.endsWith("guides/barcode.ts")));
});
