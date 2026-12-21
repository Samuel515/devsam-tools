// Finds the four corners of a page in a photo, without a model or a library. Strong straight
// edges come from a Hough transform; the four-sided shape with the best-supported sides wins.
import type { Pt } from "./warp";

export type Grey = { data: Float32Array; width: number; height: number };
export type Quad = [Pt, Pt, Pt, Pt];

const ANGLES = 180;

/** Two passes of a small box blur, enough to quiet paper texture and grain. */
function blur(src: Float32Array, w: number, h: number): Float32Array {
  const r = 2;
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    const b = new Float32Array(w * h), c = new Float32Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let d = -r; d <= r; d++) s += a[y * w + Math.min(w - 1, Math.max(0, x + d))]!;
        b[y * w + x] = s / (2 * r + 1);
      }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        let s = 0;
        for (let d = -r; d <= r; d++) s += b[Math.min(h - 1, Math.max(0, y + d)) * w + x]!;
        c[y * w + x] = s / (2 * r + 1);
      }
    a = c;
  }
  return a;
}

/** Brightest (or darkest) value within r pixels, one direction at a time. */
function spread(src: Float32Array, w: number, h: number, r: number, pick: (a: number, b: number) => number): Float32Array {
  const b = new Float32Array(w * h), c = new Float32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = src[y * w + x]!;
      for (let d = -r; d <= r; d++) v = pick(v, src[y * w + Math.min(w - 1, Math.max(0, x + d))]!);
      b[y * w + x] = v;
    }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = b[y * w + x]!;
      for (let d = -r; d <= r; d++) v = pick(v, b[Math.min(h - 1, Math.max(0, y + d)) * w + x]!);
      c[y * w + x] = v;
    }
  return c;
}

/** Fills in thin dark marks, so writing doesn't drown out the edge of the paper. */
const eraseWriting = (g: Float32Array, w: number, h: number) => spread(spread(g, w, h, 4, Math.max), w, h, 4, Math.min);

type HoughLine = { angle: number; rho: number };

function cross(a: HoughLine, b: HoughLine): Pt | null {
  const ca = Math.cos(a.angle), sa = Math.sin(a.angle), cb = Math.cos(b.angle), sb = Math.sin(b.angle);
  const det = ca * sb - sa * cb;
  if (Math.abs(det) < 0.25) return null;
  return { x: (a.rho * sb - b.rho * sa) / det, y: (b.rho * ca - a.rho * cb) / det };
}

const area = (q: Pt[]) => Math.abs(q.reduce((s, p, i) => s + p.x * q[(i + 1) % 4]!.y - q[(i + 1) % 4]!.x * p.y, 0)) / 2;

const convex = (q: Quad) =>
  q.every((p, i) => {
    const a = q[(i + 1) % 4]!, b = q[(i + 2) % 4]!;
    return (a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x) > 0;
  });

/** Sorts four points clockwise, starting from the top left. */
export function order(pts: Pt[]): Quad {
  const cx = pts.reduce((s, p) => s + p.x, 0) / 4, cy = pts.reduce((s, p) => s + p.y, 0) / 4;
  const round = pts.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const start = round.reduce((m, p, i) => (p.x + p.y < round[m]!.x + round[m]!.y ? i : m), 0);
  return [0, 1, 2, 3].map((i) => round[(start + i) % 4]!) as Quad;
}

/**
 * Corners in the order top-left, top-right, bottom-right, bottom-left, in the image's own pixels.
 * Null when no convincing page is found. Made for an image about 320 pixels on its long side.
 */
export function findPage({ data, width: w, height: h }: Grey): Quad | null {
  if (w < 40 || h < 40) return null;
  const g = blur(eraseWriting(blur(data, w, h), w, h), w, h);

  // Edge strength and direction.
  const mag = new Float32Array(w * h), dir = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = g[i + 1 - w]! + 2 * g[i + 1]! + g[i + 1 + w]! - g[i - 1 - w]! - 2 * g[i - 1]! - g[i - 1 + w]!;
      const gy = g[i + w - 1]! + 2 * g[i + w]! + g[i + w + 1]! - g[i - w - 1]! - 2 * g[i - w]! - g[i - w + 1]!;
      mag[i] = Math.hypot(gx, gy);
      dir[i] = Math.atan2(gy, gx);
    }
  const strong = Math.max(12, mag.slice().sort()[Math.floor(w * h * 0.88)]!);

  // Keep only the ridge of each edge, so a line is about one pixel wide.
  const edge = new Uint8Array(w * h);
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      if (mag[i]! < strong) continue;
      const step = Math.round(Math.sin(dir[i]!)) * w + Math.round(Math.cos(dir[i]!));
      if (mag[i]! >= mag[i + step]! && mag[i]! >= mag[i - step]!) edge[i] = 1;
    }

  // Each edge point votes for lines close to its own direction.
  const diag = Math.ceil(Math.hypot(w, h));
  const span = 2 * diag + 1;
  const votes = new Float32Array(ANGLES * span);
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w - 2; x++) {
      const i = y * w + x;
      if (!edge[i]) continue;
      const base = Math.round((dir[i]! * ANGLES) / Math.PI);
      for (let d = -4; d <= 4; d++) {
        const a = (((base + d) % ANGLES) + ANGLES) % ANGLES;
        const t = (a * Math.PI) / ANGLES;
        votes[a * span + Math.round(x * Math.cos(t) + y * Math.sin(t)) + diag]!++;
      }
    }

  const found: HoughLine[] = [];
  while (found.length < 16) {
    let best = 0, bi = -1;
    for (let i = 0; i < votes.length; i++)
      if (votes[i]! > best) {
        best = votes[i]!;
        bi = i;
      }
    if (bi < 0 || best < Math.min(w, h) * 0.16) break;
    const a = Math.floor(bi / span), rho = (bi % span) - diag;
    found.push({ angle: (a * Math.PI) / ANGLES, rho });
    // Clear the neighbourhood so the same edge isn't found twice. Angles wrap at 180°, where rho flips.
    for (let da = -6; da <= 6; da++) {
      const wraps = a + da < 0 || a + da >= ANGLES;
      const aa = (a + da + ANGLES) % ANGLES, rr = wraps ? -rho : rho;
      for (let dr = -7; dr <= 7; dr++) if (Math.abs(rr + dr) <= diag) votes[aa * span + rr + dr + diag] = 0;
    }
  }

  /** How much of a side lies on real edges (0 to 1), and how much brighter it is inside than out. */
  const support = (p: Pt, q: Pt, mid: Pt) => {
    const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const n = Math.max(8, Math.round(len));
    let nx = -(q.y - p.y) / len, ny = (q.x - p.x) / len;
    if ((mid.x - p.x) * nx + (mid.y - p.y) * ny < 0) {
      nx = -nx;
      ny = -ny;
    }
    let hit = 0, seen = 0, contrast = 0;
    for (let s = 0; s <= n; s++) {
      const x = p.x + ((q.x - p.x) * s) / n, y = p.y + ((q.y - p.y) * s) / n;
      if (x < 6 || y < 6 || x > w - 7 || y > h - 7) continue;
      seen++;
      let on = false;
      for (let d = -2; d <= 2 && !on; d++) on = edge[Math.round(y + ny * d) * w + Math.round(x + nx * d)] === 1;
      if (on) hit++;
      contrast += g[Math.round(y + ny * 5) * w + Math.round(x + nx * 5)]! - g[Math.round(y - ny * 5) * w + Math.round(x - nx * 5)]!;
    }
    return seen < n * 0.5 ? { on: 0, contrast: 0 } : { on: hit / seen, contrast: contrast / seen };
  };

  const pad = 0.04 * Math.max(w, h);
  const near = (p: Pt | null): p is Pt => !!p && p.x > -pad && p.y > -pad && p.x < w + pad && p.y < h + pad;
  const apart = (a: HoughLine, b: HoughLine) => {
    const d = Math.abs(a.angle - b.angle);
    return Math.min(d, Math.PI - d);
  };

  let best: { q: Quad; score: number } | null = null;
  const n = found.length;
  // Opposite sides are roughly parallel: one pair (i, j), and another pair (k, l) across it.
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (apart(found[i]!, found[j]!) > 0.6) continue;
      for (let k = i + 1; k < n; k++)
        for (let l = k + 1; l < n; l++) {
          if (k === j || l === j || apart(found[k]!, found[l]!) > 0.6 || apart(found[i]!, found[k]!) < 0.7) continue;
          const pts = [cross(found[i]!, found[k]!), cross(found[i]!, found[l]!), cross(found[j]!, found[l]!), cross(found[j]!, found[k]!)];
          if (!pts.every(near)) continue;
          const q = order(pts as Pt[]);
          const size = area(q) / (w * h);
          if (size < 0.12 || !convex(q)) continue;
          const mid = { x: q.reduce((s, p) => s + p.x, 0) / 4, y: q.reduce((s, p) => s + p.y, 0) / 4 };
          const sides = q.map((p, m) => support(p, q[(m + 1) % 4]!, mid));
          const weakest = Math.min(...sides.map((s) => s.on));
          if (weakest < 0.45) continue;
          const mean = sides.reduce((s, x) => s + x.on, 0) / 4;
          // Paper is usually lighter than what it lies on, all the way round.
          const lighter = sides.filter((s) => s.contrast > 4).length / 4;
          const score = mean + weakest * 0.5 + Math.sqrt(size) * 0.7 + lighter * 0.6;
          if (!best || score > best.score) best = { q, score };
        }
    }
  if (!best) return null;
  return best.q.map((p) => ({ x: Math.min(w - 1, Math.max(0, p.x)), y: Math.min(h - 1, Math.max(0, p.y)) })) as Quad;
}
