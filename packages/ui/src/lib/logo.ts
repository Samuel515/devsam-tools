// Logos for documents: any image in, a small PNG or JPG data URL out.
import { decodeImage, resizeCanvas } from "./image";

/** Shrinks the image so it stays sharp in print without filling the browser's storage. */
export async function readLogo(file: File, max = 600): Promise<string> {
  const { canvas, width, height } = await decodeImage(file);
  const k = Math.min(1, max / Math.max(width, height));
  const c = k < 1 ? resizeCanvas(canvas, Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))) : canvas;
  const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  let clear = false;
  for (let i = 3; i < d.length && !clear; i += 4) clear = d[i]! < 250;
  const png = c.toDataURL("image/png");
  // Photos are far smaller as JPG; anything see-through must stay PNG.
  return clear || png.length < 150_000 ? png : c.toDataURL("image/jpeg", 0.9);
}
