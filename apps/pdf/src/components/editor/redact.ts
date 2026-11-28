// Permanent redaction: pages with redaction boxes are rebuilt as images with the boxes burned in.
// Only untouched pages are copied from the original, so the hidden content never reaches the
// new file (not even as unused objects).
import { PDFDocument } from "pdf-lib";
import { canvasToBlob, renderPage, type PDFDocumentProxy } from "@devsam/ui/lib/pdf";
import { load } from "../../lib/ops";
import type { Item } from "./types";

const SCALE = 2.5; // about 180 DPI: sharp text, sensible size

export async function redactPdf(buf: ArrayBuffer, view: PDFDocumentProxy, items: Item[]) {
  const boxes = items.filter((x) => x.kind === "redact");
  if (!boxes.length) throw new Error("Draw at least one box over the content you want to hide.");
  const src = await load(buf);
  const out = await PDFDocument.create();
  const redacted = new Set(boxes.map((b) => b.page));
  const keep = src.getPageIndices().filter((i) => !redacted.has(i));
  const copied = new Map((await out.copyPages(src, keep)).map((p, j) => [keep[j]!, p]));

  for (let i = 0; i < src.getPageCount(); i++) {
    const page = copied.get(i);
    if (page) {
      out.addPage(page);
      continue;
    }
    const pdfPage = await view.getPage(i + 1);
    const vp = pdfPage.getViewport({ scale: 1 });
    const canvas = await renderPage(pdfPage, SCALE);
    const ctx = canvas.getContext("2d")!;
    const sx = canvas.width / vp.width;
    const sy = canvas.height / vp.height;
    for (const b of boxes.filter((x) => x.page === i)) {
      ctx.fillStyle = "fill" in b && b.fill ? b.fill : "#000000";
      ctx.fillRect(Math.floor(b.x * sx), Math.floor(b.y * sy), Math.ceil(b.w * sx) + 1, Math.ceil(b.h * sy) + 1);
    }
    const img = await out.embedJpg(new Uint8Array(await (await canvasToBlob(canvas, "image/jpeg", 0.9)).arrayBuffer()));
    out.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
  }
  out.setProducer("devsam PDF Tools");
  return out.save({ useObjectStreams: true });
}
