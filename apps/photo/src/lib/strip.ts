import { baseName } from "@devsam/ui/lib/files";
import { losslessFormats, stripLossless, type StripMode } from "./container";
import type { Report } from "./inspect";

export type { StripMode };

export type Cleaned = { blob: Blob; name: string; lossless: boolean };

const MIME: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };
const EXT: Record<string, string> = { jpeg: "jpg", png: "png", webp: "webp" };

function hasAlpha(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return true;
  return false;
}

/**
 * JPEG, PNG and WebP are cleaned without touching the pixels. Other formats
 * (HEIC, AVIF, TIFF, GIF, BMP) are re-saved as JPG, or PNG when transparent.
 */
export async function clean(r: Report, mode: StripMode): Promise<Cleaned> {
  const base = baseName(r.file.name);
  if (losslessFormats.includes(r.format)) {
    const out = stripLossless(r.bytes, r.format, mode, r.orientation);
    const ext = EXT[r.format]!;
    const name = /\.(jpe?g|jfif|png|webp)$/i.test(r.file.name) ? r.file.name.replace(/(\.[^.]+)$/, "-clean$1") : `${base}-clean.${ext}`;
    return { blob: new Blob([out as BlobPart], { type: MIME[r.format] }), name, lossless: true };
  }
  const png = hasAlpha(r.canvas);
  const blob = await new Promise<Blob | null>((res) => r.canvas.toBlob(res, png ? "image/png" : "image/jpeg", 0.92));
  if (!blob) throw new Error("Your browser couldn't save this image.");
  return { blob, name: `${base}-clean.${png ? "png" : "jpg"}`, lossless: false };
}
