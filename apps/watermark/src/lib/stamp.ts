// Draws the watermark on a photo.
import { plan, type Settings } from "./place";

const fonts = { sans: "Arial, Helvetica, sans-serif", serif: "Georgia, 'Times New Roman', serif", mono: "'Courier New', monospace" };

/** The mark at a set height, so it can be measured and reused. Text may have several lines. */
export async function makeMark(s: Settings, width: number): Promise<HTMLCanvasElement> {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d")!;
  if (s.kind === "logo") {
    const img = new Image();
    img.src = s.logo;
    await img.decode();
    const w = Math.max(1, Math.round(width));
    c.width = w;
    c.height = Math.max(1, Math.round((w * img.naturalHeight) / img.naturalWidth));
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }
  const lines = s.text.trim().split("\n").map((l) => l.trim());
  const font = (px: number) => `bold ${px}px ${fonts[s.font]}`;
  ctx.font = font(100);
  const widest = Math.max(1, ...lines.map((l) => ctx.measureText(l).width));
  // Room at the edges for the shadow and for letters that lean out of their box.
  const px = (width * 100) / (widest + 24);
  const pad = px * 0.12, lh = px * 1.2;
  c.width = Math.max(1, Math.ceil(width));
  c.height = Math.max(1, Math.ceil(lh * lines.length + pad * 2));
  ctx.font = font(px);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (s.shadow) {
    const light = parseInt(s.colour.slice(1, 3), 16) * 0.3 + parseInt(s.colour.slice(3, 5), 16) * 0.59 + parseInt(s.colour.slice(5, 7), 16) * 0.11 > 128;
    ctx.shadowColor = light ? "rgba(0,0,0,.75)" : "rgba(255,255,255,.75)";
    ctx.shadowBlur = px * 0.08;
    ctx.shadowOffsetY = px * 0.03;
  }
  ctx.fillStyle = s.colour;
  lines.forEach((l, i) => ctx.fillText(l, c.width / 2, pad + lh * (i + 0.5)));
  return c;
}

/** Stamps the photo in place. */
export async function stamp(photo: HTMLCanvasElement, s: Settings): Promise<void> {
  const first = await makeMark(s, Math.max(40, (photo.width * s.size) / 100));
  const p = plan(photo.width, photo.height, first.width / first.height, s);
  const mark = Math.abs(p.width - first.width) > 1 ? await makeMark(s, p.width) : first;
  const ctx = photo.getContext("2d")!;
  ctx.save();
  ctx.globalAlpha = s.opacity / 100;
  ctx.imageSmoothingQuality = "high";
  for (const { x, y } of p.places) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((-s.angle * Math.PI) / 180);
    ctx.drawImage(mark, -p.width / 2, -p.height / 2, p.width, p.height);
    ctx.restore();
  }
  ctx.restore();
}
