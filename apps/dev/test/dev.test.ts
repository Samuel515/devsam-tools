import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { test } from "node:test";
import { compare, findHash, hashAll } from "../src/lib/hash.ts";
import { inspect, make, style } from "../src/lib/uuid.ts";

const utf8 = (s: string) => new TextEncoder().encode(s);

test("hashes match published values", async () => {
  const abc = await hashAll([utf8("abc")]);
  assert.equal(abc.md5, "900150983cd24fb0d6963f7d28e17f72");
  assert.equal(abc.sha1, "a9993e364706816aba3e25717850c26c9cd0d89d");
  assert.equal(abc.sha256, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(abc.crc32, "352441c2");
  const none = await hashAll([]);
  assert.equal(none.md5, "d41d8cd98f00b204e9800998ecf8427e");
  assert.equal(none.crc32, "00000000");
});

test("reading in pieces gives the same hashes as Node", async () => {
  const data = randomBytes(300_001);
  const parts = [data.subarray(0, 1), data.subarray(1, 70_000), data.subarray(70_000)];
  let read = 0;
  const got = await hashAll(parts, (n) => (read = n));
  assert.equal(read, data.length);
  for (const a of ["md5", "sha1", "sha256", "sha384", "sha512"] as const) assert.equal(got[a], createHash(a).update(data).digest("hex"), a);
});

test("compares with hashes in the forms people paste", async () => {
  const h = await hashAll([utf8("abc")]);
  for (const s of [h.sha256, `  ${h.sha256.toUpperCase()}\n`, `${h.sha256} *cafe.zip`, `SHA256 (a.iso) = ${h.sha256}`, `sha256:${h.sha256}`, h.sha256.match(/../g)!.join(" ")]) assert.deepEqual(compare(s, h), { state: "match", name: "SHA-256" }, s);
  assert.deepEqual(compare(h.md5.replace("9", "8"), h), { state: "different", name: "MD5" });
  assert.deepEqual(compare("hello", h), { state: "unknown" });
  assert.equal(compare("  ", h), null);
  assert.equal(findHash("abc"), "");
});

test("UUIDs have the right version and variant, and never repeat", () => {
  for (const v of ["4", "7"] as const) {
    const ids = make(v, 10_000);
    assert.equal(new Set(ids).size, 10_000);
    for (const id of ids) assert.match(id, new RegExp(`^[0-9a-f]{8}-[0-9a-f]{4}-${v}[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$`));
  }
  assert.deepEqual(make("4", 0), []);
});

test("version 7 holds the time and sorts in order", () => {
  const now = Date.parse("2026-12-22T19:00:00.123Z");
  const ids = make("7", 10_000, now);
  assert.deepEqual([...ids].sort(), ids);
  assert.equal(inspect(ids[0]!)!.time!.getTime(), now);
  assert.ok(inspect(ids.at(-1)!)!.time!.getTime() - now <= 3);
});

test("styles and reading a pasted UUID", () => {
  const id = "017f22e2-79b0-7cc3-98c4-dc0c0c07398f"; // From RFC 9562.
  assert.equal(style(id, { upper: true, hyphens: false, wrap: "braces" }), "{017F22E279B07CC398C4DC0C0C07398F}");
  assert.equal(inspect(`"${id}",`)!.id, id);
  assert.equal(inspect(id)!.time!.toISOString(), "2022-02-22T19:22:22.000Z");
  assert.equal(inspect("C232AB00-9414-11EC-B3C8-9F6BDECED846")!.time!.toISOString(), "2022-02-22T19:22:22.000Z");
  assert.equal(inspect("1EC9414C-232A-6B00-B3C8-9F6BDECED846")!.time!.toISOString(), "2022-02-22T19:22:22.000Z");
  assert.equal(inspect("{919108F7-52D1-4320-9BAC-F847DB4148A8}")!.title, "Version 4");
  assert.equal(inspect("00000000-0000-0000-0000-000000000000")!.title, "Nil UUID");
  assert.equal(inspect("017f22e2-79b0-7cc3-18c4-dc0c0c07398f")!.title, "Not a standard UUID");
  assert.equal(inspect("nope"), null);
});
