// Finds the main colours of a picture. Colours are compared in OKLab, where equal distances look equally different.
export type Rgb = [number, number, number];
export type Swatch = { hex: string; rgb: Rgb; /** Part of the picture closest to this colour, 0 to 1. */ share: number };

const linear = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const curved = (v: number) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));

export function toLab([r, g, b]: Rgb): Rgb {
  const R = linear(r), G = linear(g), B = linear(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function fromLab([L, a, b]: Rgb): Rgb {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [curved(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), curved(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), curved(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

export const toHex = (c: Rgb) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
export const fromHex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;

const gap = (a: Rgb, b: Rgb) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** `data` is RGBA. Clear pixels don't count. The same picture always gives the same colours. */
export const LEAST = 0.003;

export function mainColours(data: Uint8ClampedArray, count: number): Swatch[] {
  // Similar pixels are grouped first, which makes the rest quick.
  const bins = new Map<number, [number, number, number, number]>();
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]! < 128) continue;
    const key = ((data[i]! >> 3) << 10) | ((data[i + 1]! >> 3) << 5) | (data[i + 2]! >> 3);
    const b = bins.get(key) ?? [0, 0, 0, 0];
    b[0] += data[i]!;
    b[1] += data[i + 1]!;
    b[2] += data[i + 2]!;
    b[3]++;
    bins.set(key, b);
    total++;
  }
  if (!total) return [];
  const points = [...bins.values()].map(([r, g, b, n]) => ({ lab: toLab([r / n, g / n, b / n]), n }));

  // Start from the most common colour, then keep adding the one that's both common and different.
  let centres: Rgb[] = [points.reduce((a, b) => (b.n > a.n ? b : a)).lab];
  while (centres.length < Math.min(count, points.length)) {
    let best = points[0]!, score = -1;
    for (const p of points) {
      const s = Math.min(...centres.map((c) => gap(c, p.lab))) * Math.sqrt(p.n);
      if (s > score) [best, score] = [p, s];
    }
    centres.push(best.lab);
  }
  let sizes: number[] = [];
  for (let round = 0; round < 24; round++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (const p of points) {
      let near = 0;
      for (let i = 1; i < centres.length; i++) if (gap(centres[i]!, p.lab) < gap(centres[near]!, p.lab)) near = i;
      const s = sums[near]!;
      for (let k = 0; k < 3; k++) s[k]! += p.lab[k]! * p.n;
      s[3]! += p.n;
    }
    sizes = sums.map((s) => s[3]!);
    const next = sums.map((s, i) => (s[3] ? (s.slice(0, 3).map((v) => v / s[3]!) as Rgb) : centres[i]!));
    const moved = Math.max(...next.map((c, i) => gap(c, centres[i]!)));
    centres = next;
    if (moved < 1e-7) break;
  }
  const seen = new Map<string, Swatch>();
  centres.forEach((c, i) => {
    if (!sizes[i]) return;
    const rgb = fromLab(c), hex = toHex(rgb);
    const old = seen.get(hex);
    if (old) old.share += sizes[i]! / total;
    else seen.set(hex, { hex, rgb, share: sizes[i]! / total });
  });
  // Blurred edges make a few mixed pixels. They aren't colours anybody chose.
  return [...seen.values()].sort((a, b) => b.share - a.share).filter((c, i) => i < 3 || c.share >= LEAST);
}

export function toHsl([r, g, b]: Rgb): string {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min, l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 0 : max === R ? ((G - B) / d + 6) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return `hsl(${Math.round(h * 60) % 360}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}
export type Notation = "hex" | "rgb" | "hsl";
export const write = (c: Rgb, as: Notation) => (as === "hex" ? toHex(c).toUpperCase() : as === "rgb" ? `rgb(${c.join(", ")})` : toHsl(c));

/** Contrast between two colours, from 1 to 21, as WCAG defines it. */
export function contrast(a: Rgb, b: Rgb): number {
  const light = (c: Rgb) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}
/** Black or white, whichever is easier to read on this colour. */
export const textOn = (c: Rgb) => (contrast(c, [0, 0, 0]) >= contrast(c, [255, 255, 255]) ? "#000000" : "#ffffff");

export type Export = "css" | "tailwind" | "json" | "list";
export function exportAs(colours: Rgb[], kind: Export, as: Notation): string {
  const v = colours.map((c) => write(c, as));
  if (kind === "css") return `:root {\n${v.map((c, i) => `  --colour-${i + 1}: ${c};`).join("\n")}\n}`;
  if (kind === "tailwind") return `@theme {\n${v.map((c, i) => `  --color-palette-${i + 1}: ${c};`).join("\n")}\n}`;
  if (kind === "json") return JSON.stringify(v, null, 2);
  return v.join("\n");
}
