// Hides parts of a photo. Works on raw pixels, because canvas filters aren't available in every browser.
export type Style = "solid" | "pixelate" | "blur";
export type Shape = "box" | "oval";
/** Position and size as fractions of the photo, so the preview and the full-size file match. */
export type Area = { id: string; x: number; y: number; w: number; h: number; style: Style; shape: Shape };
export type Pixels = { data: Uint8ClampedArray; width: number; height: number };

/** 1 is the lightest setting offered. Even that leaves only a few blocks across the shorter side. */
export type Strength = 1 | 2 | 3;
const BLOCKS: Record<Strength, number> = { 1: 9, 2: 6, 3: 4 };

/** Keeps an area inside the photo and big enough to hold on to. */
export function clampArea<T extends Pick<Area, "x" | "y" | "w" | "h">>(a: T, min = 0.01): T {
  const w = Math.min(1, Math.max(min, a.w)), h = Math.min(1, Math.max(min, a.h));
  return { ...a, w, h, x: Math.min(1 - w, Math.max(0, a.x)), y: Math.min(1 - h, Math.max(0, a.y)) };
}

/** Whole pixels covered by an area, rounded outwards so no edge is left showing. */
export function bounds(a: Pick<Area, "x" | "y" | "w" | "h">, width: number, height: number) {
  const x0 = Math.max(0, Math.floor(a.x * width)), y0 = Math.max(0, Math.floor(a.y * height));
  return { x0, y0, x1: Math.min(width, Math.max(x0 + 1, Math.ceil((a.x + a.w) * width))), y1: Math.min(height, Math.max(y0 + 1, Math.ceil((a.y + a.h) * height))) };
}

const inOval = (x: number, y: number, w: number, h: number) => ((x + 0.5 - w / 2) / (w / 2)) ** 2 + ((y + 0.5 - h / 2) / (h / 2)) ** 2 <= 1;

/** Averages of large blocks, nudged at random so the exact average can't be read back. */
function blocks(src: Uint8ClampedArray, w: number, h: number, size: number, rand: () => number) {
  const out = new Uint8ClampedArray(src.length);
  for (let by = 0; by < h; by += size)
    for (let bx = 0; bx < w; bx += size) {
      const sum = [0, 0, 0, 0];
      const ex = Math.min(w, bx + size), ey = Math.min(h, by + size);
      for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) for (let c = 0; c < 4; c++) sum[c]! += src[(y * w + x) * 4 + c]!;
      const n = (ex - bx) * (ey - by);
      const px = sum.map((v, c) => v / n + (c < 3 ? (rand() - 0.5) * 16 : 0));
      for (let y = by; y < ey; y++) for (let x = bx; x < ex; x++) for (let c = 0; c < 4; c++) out[(y * w + x) * 4 + c] = px[c]!;
    }
  return out;
}

/** Box blur along one direction, in time that doesn't depend on the radius. */
function smear(src: Uint8ClampedArray, w: number, h: number, r: number, across: boolean) {
  const out = new Uint8ClampedArray(src.length);
  const len = across ? w : h, lines = across ? h : w, step = across ? 4 : w * 4, next = across ? w * 4 : 4;
  for (let l = 0; l < lines; l++)
    for (let c = 0; c < 4; c++) {
      const at = (i: number) => src[l * next + Math.min(len - 1, Math.max(0, i)) * step + c]!;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < len; i++) {
        out[l * next + i * step + c] = sum / (r * 2 + 1);
        sum += at(i + r + 1) - at(i - r);
      }
    }
  return out;
}

/** Hides one area, changing the pixels in place. Nothing outside it is touched. */
export function hide(p: Pixels, a: Area, strength: Strength, colour = "#111111", rand: () => number = Math.random) {
  const { x0, y0, x1, y1 } = bounds(a, p.width, p.height);
  const w = x1 - x0, h = y1 - y0;
  let part: Uint8ClampedArray = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) part.set(p.data.subarray(((y0 + y) * p.width + x0) * 4, ((y0 + y) * p.width + x1) * 4), y * w * 4);

  if (a.style === "solid") {
    const n = parseInt(colour.slice(1), 16);
    for (let i = 0; i < part.length; i += 4) part.set([(n >> 16) & 255, (n >> 8) & 255, n & 255, 255], i);
  } else {
    const size = Math.max(4, Math.ceil(Math.min(w, h) / BLOCKS[strength]));
    part = blocks(part, w, h, size, rand);
    // Blurring the blocks, not the photo, means the detail is gone before the smoothing starts.
    if (a.style === "blur") for (let i = 0; i < 3; i++) part = smear(smear(part, w, h, Math.ceil(size / 2), true), w, h, Math.ceil(size / 2), false);
  }

  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (a.shape === "box" || inOval(x, y, w, h)) p.data.set(part.subarray((y * w + x) * 4, (y * w + x) * 4 + 4), ((y0 + y) * p.width + x0 + x) * 4);
}
