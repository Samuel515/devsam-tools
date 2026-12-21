// Photos that are edited and saved again in a sensible format.
import { baseName } from "./files";
import { encodeImage, sniffKind, type OutFormat } from "./image";

/** PNG and WebP stay as they are. Everything else, such as HEIC, becomes JPG. */
export function photoFormat(file: File): { format: OutFormat; ext: string } {
  const k = sniffKind(file);
  if (["png", "gif", "svg", "ico"].includes(k)) return { format: "png", ext: "png" };
  return k === "webp" ? { format: "webp", ext: "webp" } : { format: "jpeg", ext: "jpg" };
}

/** Saves the canvas in high quality. Only pixels are written, so location and camera details are left out. */
export async function savePhoto(c: HTMLCanvasElement, file: File, suffix: string): Promise<{ name: string; blob: Blob }> {
  const { format, ext } = photoFormat(file);
  return { name: `${baseName(file.name)}-${suffix}.${ext}`, blob: await encodeImage(c, format, { quality: 0.93 }) };
}
