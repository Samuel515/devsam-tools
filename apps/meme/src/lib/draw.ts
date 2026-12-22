// Draws the meme at any size, so the preview and the download match.
import { drawText, type TextStyle } from "@devsam/ui/lib/caption";

/** A block of text. The box is in parts of the whole picture, from 0 to 1. */
export type Block = { id: string; text: string; x: number; y: number; w: number; h: number; place: "top" | "middle" | "bottom" };
export type Look = { font: string; bold: boolean; upper: boolean; colour: string; outline: string | null; /** Largest letters, as a part of the picture's shorter side. */ size: number; /** A plain strip above the picture for the first block, as a part of the picture's height. 0 for none. */ strip: number };

export const topBlock = { x: 0.03, y: 0.02, w: 0.94, h: 0.26, place: "top" as const };
export const bottomBlock = { x: 0.03, y: 0.72, w: 0.94, h: 0.26, place: "bottom" as const };

export const sizeWith = (picture: { width: number; height: number }, strip: number) => ({ width: picture.width, height: Math.round(picture.height * (1 + strip)) });

export function drawMeme(ctx: CanvasRenderingContext2D, picture: HTMLCanvasElement, blocks: Block[], caption: string, look: Look) {
  const { width, height } = sizeWith(picture, look.strip);
  const top = height - picture.height;
  ctx.clearRect(0, 0, width, height);
  if (top) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, top);
    const pad = width * 0.03;
    drawText(ctx, look.upper ? caption.toUpperCase() : caption, { x: pad, y: top * 0.06, w: width - pad * 2, h: top * 0.88 }, top * 0.5, { font: look.font, bold: look.bold, colour: "#111111", outline: null });
  }
  ctx.drawImage(picture, 0, top);
  const style: TextStyle = look;
  for (const b of blocks) drawText(ctx, look.upper ? b.text.toUpperCase() : b.text, { x: b.x * width, y: top + b.y * picture.height, w: b.w * width, h: b.h * picture.height }, look.size * Math.min(picture.width, picture.height), style, b.place);
}
