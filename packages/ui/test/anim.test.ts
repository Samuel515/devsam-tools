// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { gifWriter, joinWebp, readGif } from "../src/lib/anim.ts";
import { clearColour, edgeColour, fromHex, toHex } from "../src/lib/clear.ts";

const RED = [255, 0, 0, 255], BLUE = [0, 0, 255, 255], NONE = [0, 0, 0, 0];
const picture = (width: number, height: number, at: (x: number, y: number) => number[]) => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(at(i % width, Math.floor(i / width)), i * 4);
  return { width, height, data };
};
const pixel = (d: Uint8ClampedArray, i: number) => [...d.subarray(i * 4, i * 4 + 4)];

/** A GIF by hand: codes of min+1 bits with a clear before each, so no dictionary is needed. */
function gif(w: number, h: number, frames: { x?: number; y?: number; w: number; h: number; px: number[]; dispose?: number; clear?: number; cs?: number; interlaced?: boolean }[]) {
  const out = [...Buffer.from("GIF89a"), w, 0, h, 0, 0x81, 0, 0, 255, 0, 0, 0, 0, 255, 0, 255, 0, 0, 0, 0];
  for (const f of frames) {
    out.push(0x21, 0xf9, 4, ((f.dispose ?? 0) << 2) | (f.clear === undefined ? 0 : 1), f.cs ?? 5, 0, f.clear ?? 0, 0);
    out.push(0x2c, f.x ?? 0, 0, f.y ?? 0, 0, f.w, 0, f.h, 0, f.interlaced ? 0x40 : 0, 2);
    const bytes: number[] = [];
    let bits = 0, have = 0;
    for (const c of [...f.px.flatMap((v) => [4, v]), 5]) {
      bits |= c << have;
      have += 3;
      while (have >= 8) {
        bytes.push(bits & 255);
        bits >>= 8;
        have -= 8;
      }
    }
    if (have) bytes.push(bits & 255);
    out.push(bytes.length, ...bytes, 0);
  }
  return Uint8Array.from([...out, 0x3b]);
}

test("frames that cover a part, and each way of clearing up after one", () => {
  const spot = (dispose: number) => readGif(gif(2, 1, [{ w: 2, h: 1, px: [0, 0] }, { x: 1, w: 1, h: 1, px: [1], dispose }, { w: 1, h: 1, px: [2] }])).frames[2]!.data;
  assert.deepEqual(pixel(spot(1), 1), BLUE); // stays
  assert.deepEqual(pixel(spot(2), 1), NONE); // cleared
  assert.deepEqual(pixel(spot(3), 1), RED); // back to what was there
});

test("clear pixels show the frame before, and delays follow browsers", () => {
  const g = readGif(gif(2, 1, [{ w: 2, h: 1, px: [0, 0], cs: 0 }, { w: 2, h: 1, px: [3, 1], clear: 3, cs: 7 }]));
  assert.deepEqual([pixel(g.frames[1]!.data, 0), pixel(g.frames[1]!.data, 1)], [RED, BLUE]);
  assert.deepEqual(g.frames.map((f) => f.ms), [100, 70]);
});

test("interlaced rows go back in order", () => {
  const g = readGif(gif(1, 5, [{ w: 1, h: 5, px: [0, 1, 0, 1, 2], interlaced: true }]));
  // Stored as rows 0, 4, 2, 1, 3.
  assert.deepEqual([0, 1, 2, 3, 4].map((i) => pixel(g.frames[0]!.data, i).join()), [RED, BLUE, RED, [0, 255, 0, 255], BLUE].map(String));
});

test("damaged and unrelated files give a message", () => {
  assert.throws(() => readGif(Buffer.from("not a gif at all")), /isn't a GIF/);
  assert.throws(() => readGif(gif(2, 1, []).subarray(0, 30)), /damaged/);
});

test("a transparent GIF survives writing and reading, with no traces of the frame before", async () => {
  const w = await gifWriter({ transparent: true });
  // A busy picture, so the dictionary fills up and starts again.
  const noise = picture(120, 90, (x, y) => [(x * 37 + y * 11) % 256, (x * y) % 256, (x * 5 + y * 71) % 256, 255]);
  w.add(noise, 40);
  w.add(picture(120, 90, (x) => (x < 60 ? RED : NONE)), 200);
  w.add(picture(120, 90, () => RED), 50); // no clear pixels at all
  w.add(picture(120, 90, () => NONE), 50); // nothing but clear pixels
  const g = readGif(new Uint8Array(await w.finish().arrayBuffer()));
  assert.deepEqual(g.frames.map((f) => f.ms), [40, 200, 50, 50]);
  let off = 0;
  for (let i = 0; i < 120 * 90 * 4; i++) off += Math.abs(g.frames[0]!.data[i]! - noise.data[i]!);
  assert.ok(off / (120 * 90 * 4) < 20, `average error ${off / (120 * 90 * 4)}`);
  assert.deepEqual([pixel(g.frames[1]!.data, 0), pixel(g.frames[1]!.data, 119)], [RED, NONE]);
  assert.deepEqual(pixel(g.frames[2]!.data, 119), RED);
  assert.ok(g.frames[3]!.data.every((v) => v === 0));
});

test("an animated WebP has the right parts", () => {
  const still = Uint8Array.from([...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBPVP8L"), 3, 0, 0, 0, 7, 8, 9, 0]);
  const b = Buffer.from(joinWebp([{ bytes: still, ms: 80 }, { bytes: still, ms: 300 }], 512, 300, false));
  assert.equal(b.readUInt32LE(4), b.length - 8);
  assert.equal(b.readUIntLE(24, 3) + 1, 512);
  assert.equal(b.readUIntLE(27, 3) + 1, 300);
  assert.equal(b.readUInt16LE(42), 1);
  const at = b.indexOf("ANMF");
  assert.equal(b.readUIntLE(at + 8 + 12, 3), 80);
  assert.equal(b.readUIntLE(b.lastIndexOf("ANMF") + 20, 3), 300);
  assert.equal(b.length % 2, 0);
});

test("a plain background goes, and the same colour inside stays unless asked", () => {
  const ring = () => picture(7, 7, (x, y) => (Math.max(Math.abs(x - 3), Math.abs(y - 3)) === 1 ? RED : [250, 250, 250, 255]));
  const p = ring();
  assert.deepEqual(edgeColour(p), [250, 250, 250]);
  clearColour(p, [250, 250, 250], 20, false);
  assert.deepEqual([pixel(p.data, 0)[3], pixel(p.data, 24)[3], pixel(p.data, 16)[3]], [0, 255, 255]);
  const q = ring();
  clearColour(q, [250, 250, 250], 20, true);
  assert.equal(pixel(q.data, 24)[3], 0);
  assert.equal(edgeColour(picture(3, 3, () => NONE)), null);
  assert.equal(toHex(fromHex("#0aff10")), "#0aff10");
});
