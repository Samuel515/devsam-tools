// Draws the invitation on a canvas. The preview, the pictures and the PDF all use this, so they look the same.
import { PDFDocument } from "pdf-lib";
import { canvasToBlob } from "@devsam/ui/lib/pdf";
import { css, loadFor } from "./fonts";
import { design, fontFor, palette, place, sizes, wordsOf, type DesignId, type Invite, type Measure, type Palette, type Placed } from "./invite";

type Ctx = CanvasRenderingContext2D;
type Art = (c: Ctx, w: number, h: number, u: number, p: Palette) => void;

/** The same "random" numbers each time, so nothing moves between the preview and the download. */
function numbers(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
/** Draws in every corner, turned so the corner is always at the top left. */
function corners(c: Ctx, w: number, h: number, draw: () => void, only = [0, 1, 2, 3]) {
  for (const i of only) {
    c.save();
    c.translate(i % 2 ? w : 0, i > 1 ? h : 0);
    c.scale(i % 2 ? -1 : 1, i > 1 ? -1 : 1);
    draw();
    c.restore();
  }
}
function leaf(c: Ctx, x: number, y: number, len: number, angle: number, wide = 0.32) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.45, -len * wide, len, 0);
  c.quadraticCurveTo(len * 0.45, len * wide, 0, 0);
  c.fill();
  c.restore();
}
/** A curved stem with leaves on both sides. */
function sprig(c: Ctx, x: number, y: number, length: number, angle: number, bend: number, u: number, stem: string, fills: string[]) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const at = (t: number) => ({ x: length * t, y: bend * length * t * t });
  c.strokeStyle = stem;
  c.lineWidth = u * 0.28;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(length / 2, 0, length, bend * length);
  c.stroke();
  const n = 9;
  for (let i = 1; i <= n; i++) {
    const p = at(i / (n + 0.4)), turn = Math.atan(2 * bend * (i / n)), size = u * (8.4 - i * 0.45);
    c.fillStyle = fills[i % fills.length]!;
    leaf(c, p.x, p.y, size, turn - 0.85);
    c.fillStyle = fills[(i + 1) % fills.length]!;
    leaf(c, p.x, p.y, size, turn + 0.85);
  }
  const end = at(1);
  leaf(c, end.x, end.y, u * 4.6, Math.atan(2 * bend));
  c.restore();
}
function flower(c: Ctx, x: number, y: number, r: number, petal: string, line: string, heart: string, turn = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  for (const [n, size] of [[6, 1], [5, 0.62]] as const) {
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate((i / n) * Math.PI * 2 + (n === 5 ? 0.4 : 0));
      c.beginPath();
      c.ellipse(0, -r * 0.52 * size, r * 0.36 * size, r * 0.5 * size, 0, 0, Math.PI * 2);
      c.fillStyle = petal;
      c.fill();
      c.strokeStyle = line;
      c.lineWidth = r * 0.035;
      c.stroke();
      c.restore();
    }
  }
  c.beginPath();
  c.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  c.fillStyle = heart;
  c.fill();
  c.restore();
}

const art: Record<DesignId, Art> = {
  frame(c, w, h, u, p) {
    c.strokeStyle = p.accent;
    c.lineWidth = u * 0.55;
    c.strokeRect(u * 4, u * 4, w - u * 8, h - u * 8);
    c.lineWidth = u * 0.2;
    const a = u * 6, r = u * 7;
    // The inner line curves in at the corners.
    c.beginPath();
    c.moveTo(a + r, a);
    c.lineTo(w - a - r, a);
    c.arc(w - a, a, r, Math.PI, Math.PI / 2, true);
    c.lineTo(w - a, h - a - r);
    c.arc(w - a, h - a, r, -Math.PI / 2, Math.PI, true);
    c.lineTo(a + r, h - a);
    c.arc(a, h - a, r, 0, -Math.PI / 2, true);
    c.lineTo(a, a + r);
    c.arc(a, a, r, Math.PI / 2, 0, true);
    c.stroke();
    c.fillStyle = p.accent;
    corners(c, w, h, () => {
      for (const t of [0.12, 0.45, 0.78]) leaf(c, a, a, u * 5.4, (t * Math.PI) / 1.8, 0.2);
      c.beginPath();
      c.arc(a, a, u * 0.9, 0, Math.PI * 2);
      c.fill();
    });
  },
  leaves(c, w, h, u, p) {
    const fills = [p.accent, p.soft];
    corners(c, w, h, () => {
      sprig(c, -u * 2, u * 9, u * 43, -0.08, -0.12, u, p.accent, fills);
      sprig(c, u * 8, -u * 2, u * 34, Math.PI / 2 + 0.06, 0.1, u, p.accent, [p.soft, p.accent]);
    }, [0, 3]);
  },
  arch(c, w, h, u, p) {
    c.fillStyle = p.soft;
    c.fillRect(0, 0, w, h);
    const panel = (gap: number) => {
      const x = u * 9 + gap, r = w / 2 - x, y = u * 9 + gap;
      c.beginPath();
      c.moveTo(x, h - u * 7 - gap);
      c.lineTo(x, y + r);
      c.arc(w / 2, y + r, r, Math.PI, 0);
      c.lineTo(w - x, h - u * 7 - gap);
      c.closePath();
    };
    panel(0);
    c.fillStyle = p.bg;
    c.fill();
    panel(u * 1.8);
    c.strokeStyle = p.accent;
    c.lineWidth = u * 0.35;
    c.stroke();
    corners(c, w, h, () => {
      sprig(c, u * 3, -u, u * 19, Math.PI / 2 - 0.5, 0.25, u * 0.8, p.accent, [p.accent, p.bg]);
    }, [2, 3]);
  },
  flowers(c, w, h, u, p) {
    corners(c, w, h, () => {
      sprig(c, u * 12, u * 10, u * 30, 0.02, -0.12, u * 0.75, p.accent, [p.accent, p.soft]);
      sprig(c, u * 10, u * 12, u * 27, Math.PI / 2 - 0.02, 0.12, u * 0.75, p.accent, [p.soft, p.accent]);
      flower(c, u * 27, u * 7, u * 6.4, p.soft, p.accent, p.accent, 0.5);
      flower(c, u * 7, u * 25, u * 5.6, p.soft, p.accent, p.accent, 0.9);
      flower(c, u * 11, u * 9.5, u * 12, p.soft, p.accent, p.accent, 0.2);
    }, [0, 3]);
  },
  deco(c, w, h, u, p) {
    c.strokeStyle = p.accent;
    for (const [gap, line] of [[4, 0.5], [5.6, 0.18]] as const) {
      const g = gap * u, s = u * 7;
      c.lineWidth = line * u;
      c.beginPath();
      // Stepped corners.
      for (const [i, [x, y]] of ([[g + s, g], [w - g - s, g], [w - g - s, g + s / 2], [w - g - s / 2, g + s / 2], [w - g - s / 2, g + s], [w - g, g + s], [w - g, h - g - s], [w - g - s / 2, h - g - s], [w - g - s / 2, h - g - s / 2], [w - g - s, h - g - s / 2], [w - g - s, h - g], [g + s, h - g], [g + s, h - g - s / 2], [g + s / 2, h - g - s / 2], [g + s / 2, h - g - s], [g, h - g - s], [g, g + s], [g + s / 2, g + s], [g + s / 2, g + s / 2], [g + s, g + s / 2]] as const).entries()) i ? c.lineTo(x, y) : c.moveTo(x, y);
      c.closePath();
      c.stroke();
    }
    // Fans at the top and the bottom.
    for (const up of [1, -1]) {
      c.save();
      c.translate(w / 2, up > 0 ? u * 5.6 : h - u * 5.6);
      c.scale(1, up);
      c.lineWidth = u * 0.28;
      for (let i = 1; i < 12; i++) {
        const a = (i / 12) * Math.PI, r = u * (i % 2 ? 8 : 10.5);
        c.beginPath();
        c.moveTo(Math.cos(a) * u * 2.6, Math.sin(a) * u * 2.6);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.stroke();
      }
      c.beginPath();
      c.arc(0, 0, u * 2.6, 0, Math.PI);
      c.stroke();
      c.restore();
    }
  },
  pattern(c, w, h, u, p) {
    // Rows of triangles and diamonds, like printed cloth.
    const band = u * 12, n = Math.round(w / (u * 10)), s = w / n;
    for (const flip of [false, true]) {
      c.save();
      if (flip) {
        c.translate(0, h);
        c.scale(1, -1);
      }
      c.fillStyle = p.accent;
      c.fillRect(0, 0, w, band);
      for (let i = 0; i < n; i++) {
        const x = i * s, m = x + s / 2;
        c.fillStyle = p.soft;
        c.beginPath();
        c.moveTo(m, u * 1.2);
        c.lineTo(x + s * 0.94, band / 2);
        c.lineTo(m, band - u * 1.2);
        c.lineTo(x + s * 0.06, band / 2);
        c.fill();
        c.fillStyle = p.ink;
        c.beginPath();
        c.moveTo(m, u * 3.7);
        c.lineTo(x + s * 0.7, band / 2);
        c.lineTo(m, band - u * 3.7);
        c.lineTo(x + s * 0.3, band / 2);
        c.fill();
        c.fillStyle = p.accent;
        c.beginPath();
        c.moveTo(x, band + u * 1.4);
        c.lineTo(x + s, band + u * 1.4);
        c.lineTo(m, band + u * 4.4);
        c.fill();
      }
      c.fillStyle = p.ink;
      c.fillRect(0, band, w, u * 0.7);
      c.restore();
    }
  },
  balloons(c, w, h, u, p) {
    const all: [number, number, number, string][] = [[14, 12, 9, p.soft], [87, 11, 9.5, p.accent], [32, 9, 7.6, p.accent], [69, 8, 7.8, p.soft], [50, 13.5, 9.6, p.soft], [23, 24, 7.4, p.accent], [79, 24, 7.6, p.soft]];
    for (const [x, y, r, fill] of all) {
      c.strokeStyle = p.ink;
      c.lineWidth = u * 0.22;
      c.beginPath();
      c.moveTo(x * u, (y + r * 1.2) * u);
      c.quadraticCurveTo((x + 2.5) * u, (y + r * 1.9) * u, (x + (50 - x) * 0.12) * u, (y + r * 1.2 + 10) * u);
      c.stroke();
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(x * u, y * u, r * u, r * 1.2 * u, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x * u, (y + r * 1.16) * u);
      c.lineTo((x - 1.1) * u, (y + r * 1.2 + 1.5) * u);
      c.lineTo((x + 1.1) * u, (y + r * 1.2 + 1.5) * u);
      c.fill();
      c.strokeStyle = p.bg;
      c.lineWidth = u * 0.7;
      c.lineCap = "round";
      c.beginPath();
      c.ellipse(x * u, y * u, r * 0.68 * u, r * 0.86 * u, 0, Math.PI * 1.1, Math.PI * 1.4);
      c.stroke();
    }
    void h;
  },
  confetti(c, w, h, u, p) {
    const rnd = numbers(20), fills = [p.accent, p.soft, p.ink];
    // Dense at the edges, none behind the words.
    for (let i = 0; i < 260; i++) {
      const top = i % 2 === 0, reach = rnd() ** 1.7 * h * 0.15;
      const x = rnd() * w, y = top ? reach : h - reach;
      c.save();
      c.translate(x, y);
      c.rotate(rnd() * Math.PI * 2);
      c.fillStyle = c.strokeStyle = fills[i % 3]!;
      const kind = (i >> 1) % 4, s = u * (0.8 + rnd() * 0.9);
      if (kind === 0) {
        c.beginPath();
        c.arc(0, 0, s * 0.7, 0, Math.PI * 2);
        c.fill();
      } else if (kind === 3) {
        c.lineWidth = u * 0.5;
        c.lineCap = "round";
        c.beginPath();
        c.arc(0, 0, s * 1.3, 0, Math.PI);
        c.stroke();
      } else c.fillRect(-s, -s * 0.4, s * 2, s * 0.8);
      c.restore();
    }
  },
};

let ruler: CanvasRenderingContext2D | undefined, set = "";
const measure: Measure = (text, font, weight, size) => {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  // Setting a font is slow, so it's done only when it changes.
  const style = css(font, weight, 100);
  if (style !== set) ruler.font = set = style;
  return (ruler.measureText(text).width * size) / 100;
};

/** Loads the fonts, then works out where the words go. */
export async function prepare(i: Invite): Promise<Placed> {
  const t = wordsOf(i), d = design(i.design);
  const uses = [{ text: t.title, font: fontFor(t.title, d.title).font, weight: d.weight }];
  for (const text of [t.top, t.text, t.date, t.time, t.place, t.note, t.reply]) {
    const font = fontFor(text, d.body).font;
    for (const weight of [font === "eb-garamond" ? "600" : "400", "700"]) uses.push({ text, font, weight });
  }
  await loadFor(uses.filter((x) => x.text.trim()));
  return place(i, measure);
}

export function paint(canvas: HTMLCanvasElement, i: Invite, placed: Placed, width = sizes[i.size].w) {
  const { w, h } = sizes[i.size], p = palette(i.palette);
  canvas.width = width;
  canvas.height = Math.round((h * width) / w);
  const c = canvas.getContext("2d")!;
  c.scale(width / w, width / w);
  c.fillStyle = p.bg;
  c.fillRect(0, 0, w, h);
  c.save();
  art[i.design](c, w, h, w / 100, p);
  c.restore();
  c.textAlign = "center";
  for (const l of placed.lines) {
    c.font = css(l.font, l.weight, l.size);
    c.fillStyle = p[l.color];
    c.fillText(l.text, l.x, l.y);
  }
  if (placed.rule !== null) {
    const r = w * 0.09;
    c.strokeStyle = c.fillStyle = p.accent;
    c.lineWidth = w * 0.002;
    c.beginPath();
    for (const s of [-1, 1]) {
      c.moveTo(w / 2 + s * w * 0.018, placed.rule);
      c.lineTo(w / 2 + s * r, placed.rule);
    }
    c.stroke();
    c.translate(w / 2, placed.rule);
    c.rotate(Math.PI / 4);
    c.fillRect(-w * 0.006, -w * 0.006, w * 0.012, w * 0.012);
  }
}

export async function toPng(i: Invite): Promise<Blob> {
  const canvas = document.createElement("canvas");
  paint(canvas, i, await prepare(i));
  return canvasToBlob(canvas, "image/png");
}
export async function toPdf(i: Invite): Promise<Blob> {
  const { w, h, dpi } = sizes[i.size];
  const doc = await PDFDocument.create();
  doc.setTitle(i.title.trim() || "Invitation");
  const page = doc.addPage([(w / dpi) * 72, (h / dpi) * 72]);
  page.drawImage(await doc.embedPng(await (await toPng(i)).arrayBuffer()), { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}
