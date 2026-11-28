// Straightens a photographed page: maps the quad (tl, tr, br, bl) onto a flat rectangle.
export type Pt = { x: number; y: number };

/** Solves the 8 homography coefficients mapping rectangle corners to quad corners. */
function homography(w: number, h: number, q: [Pt, Pt, Pt, Pt]) {
  const src = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const A: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i]!;
    const { x: u, y: v } = q[i]!;
    A.push([x!, y!, 1, 0, 0, 0, -u * x!, -u * y!]);
    b.push(u);
    A.push([0, 0, 0, x!, y!, 1, -v * x!, -v * y!]);
    b.push(v);
  }
  // Gaussian elimination with partial pivoting.
  const n = 8;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r]![c]!) > Math.abs(A[p]![c]!)) p = r;
    [A[c], A[p]] = [A[p]!, A[c]!];
    [b[c], b[p]] = [b[p]!, b[c]!];
    for (let r = c + 1; r < n; r++) {
      const f = A[r]![c]! / A[c]![c]!;
      for (let k = c; k < n; k++) A[r]![k]! -= f * A[c]![k]!;
      b[r]! -= f * b[c]!;
    }
  }
  const m = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = b[r]!;
    for (let k = r + 1; k < n; k++) s -= A[r]![k]! * m[k]!;
    m[r] = s / A[r]![r]!;
  }
  return m;
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function warp(src: HTMLCanvasElement, q: [Pt, Pt, Pt, Pt], maxSide = 2200): HTMLCanvasElement {
  let w = Math.max(dist(q[0], q[1]), dist(q[3], q[2]));
  let h = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
  const s = Math.min(1, maxSide / Math.max(w, h));
  w = Math.max(1, Math.round(w * s));
  h = Math.max(1, Math.round(h * s));
  const [a, b, c, d, e, f, g, hh] = homography(w, h, q);
  const sd = src.getContext("2d")!.getImageData(0, 0, src.width, src.height);
  const sw = src.width, sh = src.height, sp = sd.data;
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const od = out.getContext("2d")!.createImageData(w, h);
  const op = od.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const den = g! * x + hh! * y + 1;
      const u = (a! * x + b! * y + c!) / den;
      const v = (d! * x + e! * y + f!) / den;
      const x0 = Math.min(sw - 2, Math.max(0, Math.floor(u)));
      const y0 = Math.min(sh - 2, Math.max(0, Math.floor(v)));
      const tx = Math.min(1, Math.max(0, u - x0)), ty = Math.min(1, Math.max(0, v - y0));
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      const o = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) {
        op[o + k] = (sp[i00 + k]! * (1 - tx) + sp[i10 + k]! * tx) * (1 - ty) + (sp[i01 + k]! * (1 - tx) + sp[i11 + k]! * tx) * ty;
      }
      op[o + 3] = 255;
    }
  }
  out.getContext("2d")!.putImageData(od, 0, 0);
  return out;
}

/** Rotates a canvas by a multiple of 90 degrees (clockwise). */
export function rotate(src: HTMLCanvasElement, quarter: number): HTMLCanvasElement {
  const r = ((quarter % 4) + 4) % 4;
  if (!r) return src;
  const out = document.createElement("canvas");
  out.width = r % 2 ? src.height : src.width;
  out.height = r % 2 ? src.width : src.height;
  const ctx = out.getContext("2d")!;
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((r * Math.PI) / 2);
  ctx.drawImage(src, -src.width / 2, -src.height / 2);
  return out;
}
