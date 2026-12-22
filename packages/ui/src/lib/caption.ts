// Text that fills a box: wraps, and shrinks until it fits.

/** Splits text into lines no wider than `width`. Words that are too long on their own are broken. */
export function wrapText(text: string, width: number, measure: (s: string) => number): { lines: string[]; broken: boolean } {
  const lines: string[] = [];
  let broken = false;
  for (const part of text.split("\n")) {
    let line = "";
    for (const word of part.trim().split(/\s+/)) {
      const longer = line ? `${line} ${word}` : word;
      if (measure(longer) <= width) {
        line = longer;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const c of word) {
        if (line && measure(line + c) > width) {
          lines.push(line);
          line = "";
          broken = true;
        }
        line += c;
      }
    }
    lines.push(line);
  }
  return { lines, broken };
}

export const LINE = 1.18;

/** The largest size, up to `max`, at which the text fits the box. `measure` gives a width at size 100. */
export function fitText(text: string, width: number, height: number, max: number, measure: (s: string) => number): { size: number; lines: string[] } {
  const at = (size: number) => {
    const w = wrapText(text, (width * 100) / size, measure);
    return { size, ...w, fits: !w.broken && w.lines.length * size * LINE <= height };
  };
  let low = 4, high = Math.max(4, max);
  const top = at(high);
  if (top.fits) return top;
  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2;
    if (at(mid).fits) low = mid;
    else high = mid;
  }
  return at(low);
}

export type TextStyle = { font: string; bold?: boolean; colour: string; /** Drawn around the letters. */ outline: string | null };

/** Draws text centred in a box, at the top, middle or bottom of it. */
export function drawText(ctx: CanvasRenderingContext2D, text: string, box: { x: number; y: number; w: number; h: number }, max: number, style: TextStyle, place: "top" | "middle" | "bottom" = "middle") {
  if (!text.trim() || box.w < 2 || box.h < 2) return;
  ctx.save();
  const font = (px: number) => `${style.bold ? "bold " : ""}${px}px ${style.font}`;
  ctx.font = font(100);
  // Room for the outline at the sides.
  const pad = style.outline ? 0.94 : 1;
  const { size, lines } = fitText(text.trim(), box.w * pad, box.h, max, (s) => ctx.measureText(s).width);
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const lh = size * LINE, all = lh * lines.length;
  const top = place === "top" ? box.y : place === "bottom" ? box.y + box.h - all : box.y + (box.h - all) / 2;
  lines.forEach((l, i) => {
    const x = box.x + box.w / 2, y = top + lh * (i + 0.5);
    if (style.outline) {
      ctx.strokeStyle = style.outline;
      ctx.lineWidth = size * 0.16;
      ctx.strokeText(l, x, y);
    }
    ctx.fillStyle = style.colour;
    ctx.fillText(l, x, y);
  });
  ctx.restore();
}
