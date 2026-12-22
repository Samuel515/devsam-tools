// Removes a plain background: one colour, or something close to it.

export type Rgb = [number, number, number];
type Pixels = { width: number; height: number; data: Uint8ClampedArray };

/** How different two colours look, from 0 to about 255. Weighted, because eyes notice green most. */
const distance = (d: Uint8ClampedArray, i: number, c: Rgb) => {
  const r = d[i]! - c[0], g = d[i + 1]! - c[1], b = d[i + 2]! - c[2];
  return Math.sqrt(0.3 * r * r + 0.59 * g * g + 0.11 * b * b);
};

/** The most common colour around the edge. Null when the edge is already mostly clear. */
export function edgeColour({ width, height, data }: Pixels): Rgb | null {
  const groups = new Map<number, { n: number; r: number; g: number; b: number }>();
  let clear = 0, all = 0;
  const look = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    all++;
    if (data[i + 3]! < 128) return void clear++;
    const [r, g, b] = [data[i]!, data[i + 1]!, data[i + 2]!];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const s = groups.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    s.n++;
    s.r += r;
    s.g += g;
    s.b += b;
    groups.set(key, s);
  };
  for (let x = 0; x < width; x++) {
    look(x, 0);
    look(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    look(0, y);
    look(width - 1, y);
  }
  if (clear > all / 2) return null;
  const top = [...groups.values()].sort((a, b) => b.n - a.n)[0]!;
  return [Math.round(top.r / top.n), Math.round(top.g / top.n), Math.round(top.b / top.n)];
}

/** Colours just past the limit fade out, which keeps edges smooth. */
const SOFT = 24;

/** Clears the colour in place. `inside` also clears it where the edge can't reach, such as in the hole of an "o". */
export function clearColour({ width, height, data }: Pixels, colour: Rgb, reach: number, inside: boolean): void {
  const n = width * height;
  const gone = new Uint8Array(n);
  const near = (i: number) => data[i * 4 + 3]! < 8 || distance(data, i * 4, colour) <= reach;
  if (inside) {
    for (let i = 0; i < n; i++) if (near(i)) gone[i] = 1;
  } else {
    const stack = new Int32Array(n);
    let top = 0;
    const visit = (i: number) => {
      if (!gone[i] && near(i)) {
        gone[i] = 1;
        stack[top++] = i;
      }
    };
    for (let x = 0; x < width; x++) {
      visit(x);
      visit(n - 1 - x);
    }
    for (let y = 0; y < height; y++) {
      visit(y * width);
      visit(y * width + width - 1);
    }
    while (top) {
      const i = stack[--top]!, x = i % width;
      if (x) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (i >= width) visit(i - width);
      if (i < n - width) visit(i + width);
    }
  }
  for (let i = 0; i < n; i++) {
    if (gone[i]) {
      data[i * 4 + 3] = 0;
      continue;
    }
    const x = i % width;
    if (!((x && gone[i - 1]) || (x < width - 1 && gone[i + 1]) || (i >= width && gone[i - width]) || (i < n - width && gone[i + width]))) continue;
    const a = (distance(data, i * 4, colour) - reach) / SOFT;
    if (a >= 1) continue;
    // An edge pixel is part background. Take that part out of its colour too, or a thin outline of it stays.
    const keep = Math.max(0.15, a);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = (data[i * 4 + c]! - colour[c]! * (1 - keep)) / keep;
    data[i * 4 + 3] = Math.round(data[i * 4 + 3]! * keep);
  }
}

export const toHex = (c: Rgb) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
export const fromHex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
