// Draws the collage at any size, so the preview and the download match.
import { visible, type View } from "@devsam/ui/lib/frame";
import { cellBox, type Cell } from "./layouts";

export type Photo = { id: string; name: string; canvas: HTMLCanvasElement; view: View };
export type Look = { gap: number; corners: number; colour: string };

export function drawCollage(ctx: CanvasRenderingContext2D, width: number, height: number, cells: Cell[], photos: Photo[], look: Look) {
  const short = Math.min(width, height);
  ctx.fillStyle = look.colour;
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  cells.forEach((c, i) => {
    const p = photos[i];
    if (!p) return;
    const b = cellBox(c, width, height, (look.gap / 100) * short);
    const s = visible(p.canvas, b, p.view);
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(b.x, b.y, b.w, b.h, (look.corners / 100) * Math.min(b.w, b.h));
    ctx.clip();
    ctx.drawImage(p.canvas, s.x, s.y, s.w, s.h, b.x, b.y, b.w, b.h);
    ctx.restore();
  });
}
