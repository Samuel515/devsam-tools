// Page numbers, watermarks and cropping.
import { degrees, rgb, StandardFonts, type PDFPage } from "pdf-lib";
import type { PDFDocumentProxy } from "@devsam/ui/lib/pdf";
import { finish, load } from "./ops";

const hex = (c: string) => {
  const n = parseInt(c.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Maps displayed-page coordinates (top-left origin, after /Rotate) to PDF user space. */
function displayTransform(page: PDFPage) {
  const box = page.getCropBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  const sideways = rot === 90 || rot === 270;
  const w = sideways ? box.height : box.width;
  const h = sideways ? box.width : box.height;
  const toPdf = (x: number, y: number) => {
    switch (rot) {
      case 90:
        return { x: box.x + y, y: box.y + x };
      case 180:
        return { x: box.x + box.width - x, y: box.y + y };
      case 270:
        return { x: box.x + box.width - y, y: box.y + box.height - x };
      default:
        return { x: box.x + x, y: box.y + box.height - y };
    }
  };
  return { w, h, rot, toPdf };
}

// ---------- Page numbers ----------

export type NumberPosition = "tl" | "tc" | "tr" | "bl" | "bc" | "br";
export type NumberFormat = "n" | "page-n" | "n-of" | "page-n-of";

export type NumberOptions = {
  position: NumberPosition;
  format: NumberFormat;
  /** 1-based page to start numbering on. */
  fromPage: number;
  firstNumber: number;
  size: number;
  margin: number;
  color: string;
};

export function numberLabel(o: Pick<NumberOptions, "format">, n: number, total: number) {
  switch (o.format) {
    case "page-n":
      return `Page ${n}`;
    case "n-of":
      return `${n} of ${total}`;
    case "page-n-of":
      return `Page ${n} of ${total}`;
    default:
      return String(n);
  }
}

export async function addPageNumbers(buf: ArrayBuffer, o: NumberOptions) {
  const doc = await load(buf);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const numbered = pages.length - (o.fromPage - 1);
  const total = o.firstNumber + numbered - 1;
  pages.forEach((page, i) => {
    if (i < o.fromPage - 1) return;
    const label = numberLabel(o, o.firstNumber + (i - (o.fromPage - 1)), total);
    const { w, h, rot, toPdf } = displayTransform(page);
    const tw = font.widthOfTextAtSize(label, o.size);
    const x = o.position[1] === "l" ? o.margin : o.position[1] === "c" ? (w - tw) / 2 : w - o.margin - tw;
    const y = o.position[0] === "t" ? o.margin + o.size * 0.8 : h - o.margin;
    const p = toPdf(x, y);
    page.drawText(label, { x: p.x, y: p.y, size: o.size, font, color: hex(o.color), rotate: degrees(rot) });
  });
  return finish(doc);
}

// ---------- Watermark ----------

export type WatermarkOptions = {
  kind: "text" | "image";
  text: string;
  /** Font size for text; width as a fraction of the page for images. */
  size: number;
  imageScale: number;
  color: string;
  opacity: number;
  /** Degrees, counter-clockwise as seen on screen. */
  angle: number;
  tiled: boolean;
  image?: { bytes: Uint8Array; png: boolean };
};

export async function addWatermark(buf: ArrayBuffer, o: WatermarkOptions) {
  const doc = await load(buf);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const img = o.kind === "image" && o.image ? (o.image.png ? await doc.embedPng(o.image.bytes) : await doc.embedJpg(o.image.bytes)) : null;
  if (o.kind === "text") {
    try {
      font.encodeText(o.text);
    } catch {
      throw new Error("The watermark text has characters the built-in font can't show. Use letters, numbers and common punctuation, or use an image watermark.");
    }
  }

  for (const page of doc.getPages()) {
    const { w, h, rot, toPdf } = displayTransform(page);
    // Size of the mark, in display units.
    let mw: number, mh: number;
    if (img) {
      mw = w * o.imageScale;
      mh = (mw * img.height) / img.width;
    } else {
      mw = font.widthOfTextAtSize(o.text, o.size);
      mh = font.heightAtSize(o.size, { descender: false });
    }
    const a = (o.angle * Math.PI) / 180;
    const centres = watermarkCentres(w, h, mw, mh, o.angle, o.tiled);
    for (const c of centres) {
      // Origin (bottom-left) that puts the mark's centre on c after rotating it by `a` on screen.
      const corner = toPdf(c.x - (mw / 2) * Math.cos(a) + (mh / 2) * Math.sin(a), c.y + (mw / 2) * Math.sin(a) + (mh / 2) * Math.cos(a));
      const rotate = degrees(o.angle + rot);
      if (img) page.drawImage(img, { x: corner.x, y: corner.y, width: mw, height: mh, rotate, opacity: o.opacity });
      else page.drawText(o.text, { x: corner.x, y: corner.y, size: o.size, font, color: hex(o.color), opacity: o.opacity, rotate });
    }
  }
  return finish(doc);
}

/** Where each watermark goes (display units), shared by the preview and the export. */
export function watermarkCentres(w: number, h: number, mw: number, mh: number, angle: number, tiled: boolean) {
  if (!tiled) return [{ x: w / 2, y: h / 2 }];
  const a = (angle * Math.PI) / 180;
  const gap = Math.max(60, mh * 2);
  const stepX = Math.abs(mw * Math.cos(a)) + Math.abs(mh * Math.sin(a)) + gap;
  const stepY = Math.abs(mw * Math.sin(a)) + Math.abs(mh * Math.cos(a)) + gap;
  const out: { x: number; y: number }[] = [];
  for (let y = stepY / 2, r = 0; y < h + stepY / 2; y += stepY, r++) {
    for (let x = r % 2 ? stepX / 2 : 0; x < w + stepX / 2; x += stepX) out.push({ x, y });
  }
  return out;
}

// ---------- Crop ----------

export type CropRect = { x: number; y: number; w: number; h: number };

/** `rect` is in displayed page units at scale 1 for `pageIndex`; applied to one page or all. */
export async function cropPages(buf: ArrayBuffer, view: PDFDocumentProxy, rect: CropRect, pageIndex: number, all: boolean) {
  const doc = await load(buf);
  const pages = doc.getPages();
  const ref = (await view.getPage(pageIndex + 1)).getViewport({ scale: 1 });
  // Crop as fractions of the reference page, so pages of other sizes get the same relative crop.
  const fx = rect.x / ref.width, fy = rect.y / ref.height, fw = rect.w / ref.width, fh = rect.h / ref.height;
  for (let i = 0; i < pages.length; i++) {
    if (!all && i !== pageIndex) continue;
    const vp = (await view.getPage(i + 1)).getViewport({ scale: 1 });
    const [x1, y1] = vp.convertToPdfPoint(fx * vp.width, fy * vp.height) as number[];
    const [x2, y2] = vp.convertToPdfPoint((fx + fw) * vp.width, (fy + fh) * vp.height) as number[];
    const x = Math.min(x1!, x2!), y = Math.min(y1!, y2!);
    const w = Math.abs(x2! - x1!), h = Math.abs(y2! - y1!);
    pages[i]!.setCropBox(x, y, w, h);
    pages[i]!.setTrimBox(x, y, w, h);
  }
  return finish(doc);
}
