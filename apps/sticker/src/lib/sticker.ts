// Draws a sticker and makes its file fit WhatsApp's published limits:
// github.com/WhatsApp/stickers and faq.whatsapp.com/1056840314992666
import { joinWebp } from "@devsam/ui/lib/anim";
import { drawText } from "@devsam/ui/lib/caption";
import { encodeImage } from "@devsam/ui/lib/image";
import { Stopped, type Job } from "@devsam/ui/lib/job";
import { MEME_FONT } from "@devsam/ui/lib/memefont";
import { thin } from "./plan";

export const SIDE = 512;
/** Space WhatsApp suggests leaving at the edge, and the width of the white border it suggests. */
const MARGIN = 16;
const BORDER = 8;
export const STILL_LIMIT = 100_000;
export const MOVING_LIMIT = 500_000;

export type Shape = "free" | "rounded" | "circle";
export type Look = { shape: Shape; border: boolean; zoom: number; x: number; y: number; text: string; place: "top" | "bottom"; colour: string };
export type Box = { x: number; y: number; w: number; h: number };

/** The part of the pictures that isn't clear, taking every frame into account. */
export function solidPart(frames: ImageData[]): Box {
  const { width, height } = frames[0]!;
  let left = width, right = -1, top = height, bottom = -1;
  for (const { data } of frames)
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (data[(y * width + x) * 4 + 3]! > 20) {
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
  return right < 0 ? { x: 0, y: 0, w: width, h: height } : { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

const make = () => {
  const c = document.createElement("canvas");
  c.width = c.height = SIDE;
  return c;
};

/** Holds the spare canvases, so playing an animation doesn't make new ones all the time. */
export function painter() {
  const layer = make(), shade = make();
  return (ctx: CanvasRenderingContext2D, picture: HTMLCanvasElement, part: Box, look: Look) => {
    const l = layer.getContext("2d")!;
    const edge = MARGIN + (look.border ? BORDER : 0);
    const room = SIDE - edge * 2;
    l.globalCompositeOperation = "source-over";
    l.clearRect(0, 0, SIDE, SIDE);
    l.save();
    // A free shape fits inside. The others are filled.
    const fit = look.shape === "free" ? Math.min(room / part.w, room / part.h) : Math.max(room / part.w, room / part.h);
    const k = fit * look.zoom;
    l.beginPath();
    if (look.shape === "circle") l.arc(SIDE / 2, SIDE / 2, room / 2, 0, Math.PI * 2);
    else l.roundRect(edge, edge, room, room, look.shape === "rounded" ? 56 : 0);
    l.clip();
    l.imageSmoothingQuality = "high";
    // The whole picture is drawn, with `part` in the middle, so nothing that moves out of it is cut off.
    l.drawImage(picture, SIDE / 2 + look.x * room - (part.x + part.w / 2) * k, SIDE / 2 + look.y * room - (part.y + part.h / 2) * k, picture.width * k, picture.height * k);
    l.restore();
    if (look.border) {
      const s = shade.getContext("2d")!;
      s.globalCompositeOperation = "source-over";
      s.clearRect(0, 0, SIDE, SIDE);
      for (let i = 0; i < 24; i++) s.drawImage(layer, Math.cos((i * Math.PI) / 12) * BORDER, Math.sin((i * Math.PI) / 12) * BORDER);
      s.globalCompositeOperation = "source-in";
      s.fillStyle = "#ffffff";
      s.fillRect(0, 0, SIDE, SIDE);
      ctx.drawImage(shade, 0, 0);
    }
    ctx.drawImage(layer, 0, 0);
    if (look.text.trim()) drawText(ctx, look.text, { x: MARGIN, y: look.place === "top" ? MARGIN : SIDE - MARGIN - 170, w: SIDE - MARGIN * 2, h: 170 }, 110, { font: MEME_FONT, colour: look.colour, outline: look.colour === "#111111" ? "#ffffff" : "#000000" }, look.place);
  };
}

export type Made = { blob: Blob; quality: number; /** Frames kept, and how many there were. */ frames: number; of: number };
const QUALITIES = [0.9, 0.8, 0.65, 0.5, 0.35, 0.2];
const webp = (c: HTMLCanvasElement, q: number) => encodeImage(c, "webp", { quality: q });

/** The best-looking file under the limit. Lowers the quality first, then drops frames. */
export async function makeSticker(draw: (ctx: CanvasRenderingContext2D, frame: number) => void, times: number[], job: Required<Job>): Promise<Made> {
  const c = make();
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  const show = (i: number) => {
    ctx.clearRect(0, 0, SIDE, SIDE);
    draw(ctx, i);
  };
  if (times.length === 1) {
    show(0);
    for (const quality of QUALITIES) {
      const blob = await webp(c, quality);
      if (blob.size <= STILL_LIMIT) return { blob, quality, frames: 1, of: 1 };
    }
    throw new Error("This picture has too much detail for a sticker. Zoom out, or remove the background.");
  }
  // A few frames from across the animation show how large each quality comes out.
  const picks = [0.05, 0.25, 0.45, 0.65, 0.85].map((p) => Math.floor(p * times.length));
  const sizes = new Map<number, number>();
  const sizeAt = async (quality: number) => {
    let size = sizes.get(quality);
    if (size === undefined) {
      size = 0;
      for (const f of picks) {
        if (job.signal.aborted) throw new Stopped();
        show(f);
        size += ((await webp(c, quality)).size + 24) / picks.length;
      }
      sizes.set(quality, size);
    }
    return size;
  };
  for (const every of [1, 2, 3, 4, 6, 8]) {
    const kept = thin(times, every);
    if (every > 1 && kept.length < 2) break;
    for (const quality of every === 1 ? QUALITIES.slice(0, 4) : QUALITIES.slice(3)) {
      if ((await sizeAt(quality)) * kept.length > MOVING_LIMIT * 1.03) continue;
      const stills: { bytes: Uint8Array; ms: number }[] = [];
      let total = 100;
      for (const k of kept) {
        if (job.signal.aborted) throw new Stopped();
        show(k.frame);
        const bytes = new Uint8Array(await (await webp(c, quality)).arrayBuffer());
        total += bytes.length + 24;
        if (total > MOVING_LIMIT + 5000) break;
        stills.push({ bytes, ms: k.ms });
        job.onProgress(stills.length / kept.length);
        if (stills.length % 4 === 0) await new Promise((r) => setTimeout(r));
      }
      if (stills.length < kept.length) continue;
      const blob = new Blob([joinWebp(stills, SIDE, SIDE) as BlobPart], { type: "image/webp" });
      if (blob.size <= MOVING_LIMIT) return { blob, quality, frames: kept.length, of: times.length };
    }
  }
  throw new Error("This has too much detail for one sticker. Make it shorter, or remove the background.");
}
