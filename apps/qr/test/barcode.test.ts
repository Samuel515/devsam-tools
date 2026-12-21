// Run with: npm test -w apps/qr
import assert from "node:assert/strict";
import { test } from "node:test";
import zxing from "@zxing/library";
import { barcodeSize, barcodeSvg, checkDigit, code128, encode, startLook, type Barcode, type Symbology } from "../src/lib/barcode.ts";

const { BarcodeFormat, BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatReader, RGBLuminanceSource } = zxing;
const formats: Record<Symbology, number> = { ean13: BarcodeFormat.EAN_13, ean8: BarcodeFormat.EAN_8, upca: BarcodeFormat.UPC_A, code128: BarcodeFormat.CODE_128 };

/** Draws the bars as pixels and reads them with a separate library. */
function scan(b: Barcode, only = formats[b.type]) {
  const k = 3, w = (b.left + b.bits.length + b.right) * k, h = 60;
  const px = new Uint8ClampedArray(w * h).fill(255);
  for (let y = 0; y < h; y++) for (let i = 0; i < b.bits.length * k; i++) if (b.bits[Math.floor(i / k)] === "1") px[y * w + b.left * k + i] = 0;
  const reader = new MultiFormatReader();
  reader.setHints(new Map<number, unknown>([[DecodeHintType.POSSIBLE_FORMATS, [only]], [DecodeHintType.TRY_HARDER, true]]) as never);
  return reader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(px, w, h)))).getText();
}

test("check digits match published examples", () => {
  assert.equal(checkDigit("400638133393"), "1"); // EAN-13
  assert.equal(checkDigit("03600029145"), "2"); // UPC-A
  assert.equal(checkDigit("7351353"), "7"); // EAN-8
});

test("retail codes read back correctly for every first digit", () => {
  for (let d = 0; d < 10; d++) {
    const b = encode("ean13", `${d}90123456789`);
    assert.equal(b.bits.length, 95);
    // A leading zero is the same bars as UPC-A.
    assert.equal(scan(b).padStart(13, "0"), b.value);
  }
  for (const v of ["03600029145", "12345678901", "98765432109"]) assert.equal(scan(encode("upca", v)).padStart(12, "0"), encode("upca", v).value);
  for (const v of ["7351353", "0000000", "9638507"]) assert.equal(scan(encode("ean8", v)), encode("ean8", v).value);
});

test("Code 128 reads back every character and every mix of digits and letters", () => {
  const all = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join("");
  for (let i = 0; i < 95; i += 19) {
    const s = `x${all.slice(i, i + 19)}x`;
    assert.equal(scan(encode("code128", s)), s);
  }
  for (const s of ["A", "7", "42", "123", "1234", "12345", "123456", "SKU-001", "AB123456CD", "AB1234567CD", "AB12345", "1234AB5678", "12345AB", "LOT 20261221/7"]) assert.equal(scan(encode("code128", s)), s);
});

test("long digits are packed in pairs", () => {
  assert.deepEqual(code128("123456").slice(0, 4), [105, 12, 34, 56]);
  assert.ok(encode("code128", "12345678901234567890").bits.length < encode("code128", "abcdefghijklmnopqrst").bits.length * 0.65);
});

test("wrong numbers are refused with a reason", () => {
  assert.throws(() => encode("ean13", "4006381333932"), /should be 1/);
  assert.throws(() => encode("ean13", "12345"), /has 5/);
  assert.throws(() => encode("upca", "12345678901A"), /digits only/);
  assert.throws(() => encode("code128", "café"), /without accents/);
  assert.throws(() => encode("code128", " "), /Type something/);
  assert.equal(encode("ean13", "4 006381 33393").value, "4006381333931");
});

test("sizes and margins follow the standard", () => {
  const b = encode("ean13", "4006381333931");
  assert.deepEqual([b.left, b.right], [11, 7]);
  assert.deepEqual([encode("upca", "03600029145").left, encode("upca", "03600029145").right], [9, 9]);
  const s = barcodeSize(b, startLook);
  assert.ok(Math.abs(s.widthMm - 37.29) < 0.01, `${s.widthMm}`);
  assert.ok(Math.abs((s.bar * 0.33) - 22.85) < 0.01);
  assert.ok(Math.abs(barcodeSize(b, { ...startLook, scale: 80 }).widthMm - 29.83) < 0.01);
});

test("the SVG draws exactly the bars, and typed text is escaped", () => {
  for (const b of [encode("ean13", "4006381333931"), encode("upca", "03600029145"), encode("ean8", "7351353"), encode("code128", "<b>&")]) {
    const svg = barcodeSvg(b, startLook);
    const bits = Array.from({ length: b.bits.length }, () => "0");
    for (const m of svg.matchAll(/M(\d+) 1h(\d+)v/g)) for (let i = 0; i < Number(m[2]); i++) bits[Number(m[1]) - b.left + i] = "1";
    assert.equal(bits.join(""), b.bits);
    assert.ok(!svg.includes("<b>"));
  }
});
