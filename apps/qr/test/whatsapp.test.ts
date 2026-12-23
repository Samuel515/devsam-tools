import assert from "node:assert/strict";
import { test } from "node:test";
import { buttonHtml, chatLink, countries, readNumber, type Country } from "../src/lib/whatsapp.ts";
import { payload } from "../src/lib/qr.ts";

const digits = (t: string, c: Country) => {
  const r = readNumber(t, c);
  return r?.ok ? r.digits : (r?.why ?? null);
};

test("numbers as people type them", () => {
  for (const t of ["0803 123 4567", "803 123 4567", "+234 803 123 4567", "+234 0803 123 4567", "00234 803 123 4567", "2348031234567", "(0803) 123-4567"]) assert.equal(digits(t, "NG"), "2348031234567", t);
  assert.equal(digits("07400 123456", "GB"), "447400123456");
  assert.equal(digits("(201) 555-0123", "US"), "12015550123");
  // A plus wins over the chosen country.
  assert.equal(digits("+44 7400 123456", "NG"), "447400123456");
});

test("countries that keep the zero, or use other digits in front", () => {
  assert.equal(digits("01 23 45 67 89", "CI"), "2250123456789");
  assert.equal(digits("06 123 4567", "CG"), "242061234567");
  assert.equal(digits("8 912 345-67-89", "RU"), "79123456789");
  assert.equal(digits("011 15 2345-6789", "AR"), "5491123456789");
  assert.equal(digits("312 345 6789", "IT"), "393123456789");
});

test("mistakes are explained", () => {
  assert.match(digits("0803 123", "NG")!, /too short for a number in Nigeria/);
  assert.match(digits("0803 123 4567 8901 22", "NG")!, /too long/);
  assert.match(digits("call me", "NG")!, /without letters/);
  assert.match(digits("+999 123 4567", "NG")!, /No country/);
  assert.equal(readNumber("  ", "NG"), null);
});

test("links", () => {
  assert.equal(chatLink("2348031234567", ""), "https://wa.me/2348031234567");
  assert.equal(chatLink("2348031234567", " Hi, I'd like 2 (large).\nThanks & bye "), "https://wa.me/2348031234567?text=Hi%2C%20I%27d%20like%202%20%28large%29%2E%0AThanks%20%26%20bye");
  assert.equal(chatLink("", "Look at this"), "https://wa.me/?text=Look%20at%20this");
  assert.equal(chatLink("", " "), "");
  assert.match(buttonHtml("https://wa.me/1?text=a&b", '<b>"Hi"'), /href="https:\/\/wa\.me\/1\?text=a&amp;b".*>&lt;b&gt;&quot;Hi&quot;<\/a>$/);
});

test("country list", () => {
  const all = countries();
  assert.ok(all.length > 230);
  assert.ok(all.some((c) => c.value === "NG" && c.name === "Nigeria" && c.code === "234"));
});

test("the QR code refuses a number without its country code", () => {
  assert.equal(payload("whatsapp", { phone: "0803 123 4567" }), "");
  assert.equal(payload("whatsapp", { phone: "00234 803 123 4567" }), "https://wa.me/2348031234567");
  assert.equal(payload("whatsapp", { phone: "+234 803 123 4567", message: "Hi" }), "https://wa.me/2348031234567?text=Hi");
});
