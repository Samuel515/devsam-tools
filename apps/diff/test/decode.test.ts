import assert from "node:assert/strict";
import { test } from "node:test";
import { decode } from "../src/lib/decode.ts";

test("reads UTF-8, UTF-16 and older Windows files", () => {
  const text = "Café ọjà\nline 2";
  assert.equal(decode(new TextEncoder().encode(text)), text);
  assert.equal(decode(new Uint8Array([0xef, 0xbb, 0xbf, 0x61])), "a");
  const wide = [...text].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]);
  assert.equal(decode(new Uint8Array([0xff, 0xfe, ...wide])), text);
  assert.equal(decode(new Uint8Array([0xfe, 0xff, 0x1e, 0xcd])), "ọ");
  assert.equal(decode(new Uint8Array([0x43, 0x61, 0x66, 0xe9])), "Café");
  assert.equal(decode(new Uint8Array(0)), "");
});

test("pictures and Word files aren't text", () => {
  assert.equal(decode(new Uint8Array([0x50, 0x4b, 3, 4, 0, 0, 8])), null);
});
