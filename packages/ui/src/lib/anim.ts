// Animated pictures: reads GIF and animated WebP, and writes both with transparency.
/// <reference path="../types/shims.d.ts" />

export type Frame = { image: ImageData; /** How long it shows. */ ms: number };
export type Animation = { width: number; height: number; frames: Frame[] };
type Raw = { width: number; height: number; frames: { data: Uint8ClampedArray<ArrayBuffer>; ms: number }[] };

/** Pixels of all frames together. Four bytes each, so this is 240 MB. */
export const MAX_PIXELS = 60_000_000;
const TOO_BIG = "This animation is too large to open here. Try a smaller or shorter one.";
const DAMAGED = "This GIF is damaged and can't be opened.";

/** Browsers show frames marked 0 or 10 ms for 100 ms, so do the same. */
const delayOf = (ms: number) => (ms <= 10 ? 100 : ms);

function unpackLzw(min: number, src: Uint8Array, count: number): Uint8Array {
  const out = new Uint8Array(count);
  const prefix = new Uint16Array(4096), suffix = new Uint8Array(4096), stack = new Uint8Array(4097);
  const clear = 1 << min, end = clear + 1;
  for (let i = 0; i < clear; i++) suffix[i] = i;
  let size = min + 1, next = end + 1, prev = -1, first = 0, bits = 0, have = 0, o = 0, p = 0;
  while (o < count) {
    while (have < size) {
      // A cut-off file still shows what's there.
      if (p >= src.length) return out;
      bits |= src[p++]! << have;
      have += 8;
    }
    const code = bits & ((1 << size) - 1);
    bits >>>= size;
    have -= size;
    if (code === end) break;
    if (code === clear) {
      size = min + 1;
      next = end + 1;
      prev = -1;
      continue;
    }
    if (prev < 0) {
      if (code >= clear) throw new Error(DAMAGED);
      out[o++] = first = code;
      prev = code;
      continue;
    }
    if (code > next) throw new Error(DAMAGED);
    let top = 0, c = code;
    if (code === next) {
      stack[top++] = first;
      c = prev;
    }
    while (c >= clear) {
      stack[top++] = suffix[c]!;
      c = prefix[c]!;
    }
    first = suffix[c]!;
    stack[top++] = first;
    while (top && o < count) out[o++] = stack[--top]!;
    if (next < 4096) {
      prefix[next] = prev;
      suffix[next] = first;
      next++;
      if (next === 1 << size && size < 12) size++;
    }
    prev = code;
  }
  return out;
}

/** Every frame of a GIF as a full picture. */
export function readGif(b: Uint8Array): Raw {
  if (b.length < 13 || String.fromCharCode(...b.subarray(0, 4)) !== "GIF8") throw new Error("This file isn't a GIF.");
  const u16 = (i: number) => b[i]! | (b[i + 1]! << 8);
  const width = u16(6), height = u16(8);
  if (!width || !height) throw new Error(DAMAGED);
  let p = 13;
  const table = (flags: number) => {
    if (!(flags & 0x80)) return null;
    const n = 3 * (2 << (flags & 7));
    const t = b.subarray(p, p + n);
    p += n;
    return t;
  };
  const blocks = () => {
    const parts: Uint8Array[] = [];
    while (p < b.length && b[p]) {
      parts.push(b.subarray(p + 1, p + 1 + b[p]!));
      p += b[p]! + 1;
    }
    p++;
    const all = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
    let o = 0;
    for (const x of parts) {
      all.set(x, o);
      o += x.length;
    }
    return all;
  };
  const shared = table(b[10]!);
  const frames: Raw["frames"] = [];
  let canvas = new Uint8ClampedArray(width * height * 4);
  let ms = 100, clearIndex = -1, dispose = 0;
  while (p < b.length) {
    const kind = b[p++];
    if (kind === 0x3b) break;
    if (kind === 0x21) {
      const label = b[p++];
      const d = blocks();
      if (label === 0xf9 && d.length >= 4) {
        dispose = (d[0]! >> 2) & 7;
        ms = delayOf((d[1]! | (d[2]! << 8)) * 10);
        clearIndex = d[0]! & 1 ? d[3]! : -1;
      }
      continue;
    }
    if (kind !== 0x2c || p + 9 > b.length) break;
    const x = u16(p), y = u16(p + 2), w = u16(p + 4), h = u16(p + 6), flags = b[p + 8]!;
    p += 9;
    const colours = table(flags) ?? shared;
    const min = b[p++]!;
    const data = blocks();
    if (!colours || min < 2 || min > 8) throw new Error(DAMAGED);
    if ((frames.length + 1) * width * height > MAX_PIXELS || w * h > MAX_PIXELS) throw new Error(TOO_BIG);
    const index = unpackLzw(min, data, w * h);
    const before = dispose === 3 ? canvas.slice() : null;
    let row = 0;
    const put = (line: number) => {
      const cy = y + line;
      if (cy < height)
        for (let i = 0; i < w && x + i < width; i++) {
          const c = index[row * w + i]!;
          if (c === clearIndex) continue;
          const o = (cy * width + x + i) * 4;
          canvas[o] = colours[c * 3] ?? 0;
          canvas[o + 1] = colours[c * 3 + 1] ?? 0;
          canvas[o + 2] = colours[c * 3 + 2] ?? 0;
          canvas[o + 3] = 255;
        }
      row++;
    };
    if (flags & 0x40) for (const [from, step] of [[0, 8], [4, 8], [2, 4], [1, 2]] as const) for (let l = from; l < h; l += step) put(l);
    else for (let l = 0; l < h; l++) put(l);
    frames.push({ data: canvas.slice(), ms });
    if (before) canvas = before;
    else if (dispose === 2) for (let l = y; l < Math.min(height, y + h); l++) canvas.fill(0, (l * width + x) * 4, (l * width + Math.min(width, x + w)) * 4);
    ms = 100;
    clearIndex = -1;
    dispose = 0;
  }
  if (!frames.length) throw new Error(DAMAGED);
  return { width, height, frames };
}

/** The parts of the browser's own decoder used here. It isn't in every browser. */
type Decoder = {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  completed: Promise<void>;
  decode: (o: { frameIndex: number }) => Promise<{ image: VideoFrame }>;
  close: () => void;
};

/** Reads an animated GIF, WebP or PNG. Gives null for a still picture, or for one this browser can't read as an animation. */
export async function readAnimation(file: Blob): Promise<Animation | null> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const head = String.fromCharCode(...bytes.subarray(0, 12));
  if (head.startsWith("GIF8")) {
    const g = readGif(bytes);
    return { width: g.width, height: g.height, frames: g.frames.map((f) => ({ image: new ImageData(f.data, g.width, g.height), ms: f.ms })) };
  }
  const type = head.startsWith("RIFF") && head.endsWith("WEBP") ? "image/webp" : head.slice(1, 4) === "PNG" ? "image/png" : "";
  const Native = (globalThis as { ImageDecoder?: new (o: { data: Uint8Array; type: string }) => Decoder }).ImageDecoder;
  if (!type || !Native) return null;
  const d = new Native({ data: bytes, type });
  try {
    await d.tracks.ready;
    await d.completed;
    const n = d.tracks.selectedTrack?.frameCount ?? 1;
    if (n < 2) return null;
    const frames: Frame[] = [];
    let ctx: CanvasRenderingContext2D | null = null;
    for (let i = 0; i < n; i++) {
      const { image } = await d.decode({ frameIndex: i });
      const { displayWidth: w, displayHeight: h } = image;
      if (!ctx) {
        if (n * w * h > MAX_PIXELS) {
          image.close();
          throw new Error(TOO_BIG);
        }
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        ctx = c.getContext("2d", { willReadFrequently: true })!;
      }
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(image, 0, 0);
      frames.push({ image: ctx.getImageData(0, 0, w, h), ms: delayOf(Math.round((image.duration ?? 100_000) / 1000)) });
      image.close();
    }
    return { width: ctx!.canvas.width, height: ctx!.canvas.height, frames };
  } finally {
    d.close();
  }
}

export type Pixels = { width: number; height: number; data: Uint8ClampedArray };

/** The browser build has named exports. Node, which runs the tests, puts them all under "default". */
async function loadGif() {
  const m = await import("gifenc");
  return typeof m.quantize === "function" ? m : (m as unknown as { default: typeof m }).default;
}

/** Writes a GIF one frame at a time. GIF pixels are either clear or solid, so half-clear ones go one way or the other. */
export async function gifWriter({ loop = true, transparent }: { loop?: boolean; transparent: boolean }) {
  const { GIFEncoder, quantize, applyPalette } = await loadGif();
  const gif = GIFEncoder();
  const repeat = loop ? 0 : -1;
  return {
    add(f: Pixels, ms: number) {
      const delay = Math.max(20, ms);
      if (!transparent) {
        const palette = quantize(f.data, 256);
        return gif.writeFrame(applyPalette(f.data, palette), f.width, f.height, { palette, delay, repeat });
      }
      const n = f.width * f.height;
      // Only the solid pixels choose the colours, which leaves one place for "clear".
      const solid = new Uint8ClampedArray(n * 4);
      let k = 0;
      for (let i = 0; i < n; i++)
        if (f.data[i * 4 + 3]! >= 128) {
          solid.set(f.data.subarray(i * 4, i * 4 + 3), k);
          solid[k + 3] = 255;
          k += 4;
        }
      // A copy, because the encoder reads the whole buffer behind the pixels.
      const used = solid.slice(0, k);
      const palette = k ? quantize(used, 255) : [];
      const chosen = k ? applyPalette(used, palette) : new Uint8Array();
      const clear = palette.length;
      const index = new Uint8Array(n).fill(clear);
      for (let i = 0, j = 0; i < n; i++) if (f.data[i * 4 + 3]! >= 128) index[i] = chosen[j++]!;
      // Every frame clears itself, or the last one would show through the holes in the next.
      gif.writeFrame(index, f.width, f.height, { palette: [...palette, [0, 0, 0]], transparent: true, transparentIndex: clear, dispose: 2, delay, repeat });
    },
    finish() {
      gif.finish();
      return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
    },
  };
}

const ascii = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const u24 = (v: DataView, at: number, n: number) => {
  v.setUint16(at, n & 0xffff, true);
  v.setUint8(at + 2, n >> 16);
};

function chunk(name: string, ...parts: Uint8Array[]) {
  const size = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(8 + size + (size & 1));
  out.set(ascii(name));
  new DataView(out.buffer).setUint32(4, size, true);
  let o = 8;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

/** The picture data inside a still WebP. */
function pictureOf(still: Uint8Array): Uint8Array[] {
  const v = new DataView(still.buffer, still.byteOffset, still.byteLength);
  const parts: Uint8Array[] = [];
  for (let p = 12; p + 8 <= still.length; ) {
    const name = String.fromCharCode(...still.subarray(p, p + 4));
    const size = v.getUint32(p + 4, true);
    if (name === "ALPH" || name === "VP8 " || name === "VP8L") parts.push(chunk(name, still.subarray(p + 8, p + 8 + size)));
    p += 8 + size + (size & 1);
  }
  if (!parts.length) throw new Error("The animation couldn't be saved.");
  return parts;
}

/** Joins still WebP pictures of the same size into an animated one. */
export function joinWebp(stills: { bytes: Uint8Array; ms: number }[], width: number, height: number, loop = true): Uint8Array {
  const head = new Uint8Array(10);
  head[0] = 0x02 | 0x10; // animated, may have clear parts
  const hv = new DataView(head.buffer);
  u24(hv, 4, width - 1);
  u24(hv, 7, height - 1);
  const anim = new Uint8Array(6);
  new DataView(anim.buffer).setUint16(4, loop ? 0 : 1, true);
  const frames = stills.map((s) => {
    const f = new Uint8Array(16);
    const v = new DataView(f.buffer);
    u24(v, 6, width - 1);
    u24(v, 9, height - 1);
    u24(v, 12, Math.round(s.ms));
    f[15] = 0x02; // replaces the frame before instead of being drawn over it
    return chunk("ANMF", f, ...pictureOf(s.bytes));
  });
  return chunk("RIFF", ascii("WEBP"), chunk("VP8X", head), chunk("ANIM", anim), ...frames);
}

/** Puts a frame on a canvas, making one if needed. */
export function onCanvas(image: ImageData, c = document.createElement("canvas")): HTMLCanvasElement {
  c.width = image.width;
  c.height = image.height;
  c.getContext("2d", { willReadFrequently: true })!.putImageData(image, 0, 0);
  return c;
}
