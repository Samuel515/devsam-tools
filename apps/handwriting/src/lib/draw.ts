// Draws the pages. The preview, the pictures and the PDF all use this, so they look the same.
import { PDFDocument } from "pdf-lib";
import { canvasToBlob } from "@devsam/ui/lib/pdf";
import { css } from "./fonts";
import { formats, LINE, MARGIN_LINE, parts, random, TOP, whole, type Look, type Measure, type Word } from "./layout";

let ruler: CanvasRenderingContext2D | undefined, set = "";
export const measure: Measure = (text, hand, size) => {
  ruler ??= document.createElement("canvas").getContext("2d")!;
  // Setting a font is slow, so it's done only when it changes.
  const style = css(hand, 100);
  if (style !== set) ruler.font = set = style;
  return (ruler.measureText(text).width * size) / 100;
};

function paper(c: CanvasRenderingContext2D, l: Look, w: number, h: number) {
  c.fillStyle = "#fffefa";
  c.fillRect(0, 0, w, h);
  if (l.paper === "plain") return;
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  };
  const under = LINE * 0.06;
  c.lineWidth = 0.2;
  c.strokeStyle = l.paper === "lined" ? "#a9c3e0" : "#cddcec";
  const step = l.paper === "lined" ? LINE : LINE / 2;
  for (let y = TOP + under - (l.paper === "lined" ? 0 : Math.floor((TOP + under) / step) * step); y < h - (l.paper === "lined" ? 8 : 0); y += step) line(0, y, w, y);
  if (l.paper === "squared") for (let x = (MARGIN_LINE % step) || step; x < w; x += step) line(x, 0, x, h);
  if (l.margin) {
    c.lineWidth = 0.3;
    c.strokeStyle = "#e58a94";
    line(MARGIN_LINE, 0, MARGIN_LINE, h);
  }
}

/** Every word and letter moves a little, the same way each time for the same seed. */
function write(c: CanvasRenderingContext2D, l: Look, word: Word) {
  const rnd = random(word.seed), off = (n: number) => ((rnd() - 0.5) * 2 * n * l.mess) / 100;
  c.save();
  c.translate(word.x, word.y + off(0.55));
  c.rotate(off(0.022));
  c.font = css(word.hand, word.size);
  if (word.hand.joined || whole(word.text)) c.fillText(word.text, 0, 0);
  else {
    let before = "";
    for (const letter of parts(word.text)) {
      // Measured with the letters before it, so the spacing stays as the font wants it.
      const x = measure(before + letter, word.hand, word.size) - measure(letter, word.hand, word.size);
      const k = 1 + off(0.07);
      c.save();
      c.translate(x + off(0.16), off(0.28));
      c.rotate(off(0.075));
      c.scale(k, k);
      c.fillText(letter, 0, 0);
      c.restore();
      before += letter;
    }
  }
  c.restore();
}

/** `scale`: pixels for each millimetre. */
export function paint(canvas: HTMLCanvasElement, words: Word[], l: Look, scale: number) {
  const { w, h } = formats[l.format];
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const c = canvas.getContext("2d")!;
  c.scale(scale, scale);
  paper(c, l, w, h);
  c.fillStyle = l.ink;
  for (const word of words) write(c, l, word);
}

/** 200 dots per inch: sharp in print, and a page stays below 1 MB. */
const SHARP = 200 / 25.4;
/** Makes the pages one at a time on one canvas, so long texts don't fill a phone's memory. */
export async function eachPage(pages: Word[][], l: Look, type: "image/png" | "image/jpeg", done: (blob: Blob, index: number) => Promise<void> | void) {
  const canvas = document.createElement("canvas");
  for (const [i, words] of pages.entries()) {
    paint(canvas, words, l, SHARP);
    await done(await canvasToBlob(canvas, type, 0.9), i);
    await new Promise((r) => setTimeout(r, 0));
  }
  canvas.width = canvas.height = 0;
}
export async function toPdf(pages: Word[][], l: Look, progress: (done: number) => void): Promise<Blob> {
  const doc = await PDFDocument.create();
  doc.setTitle("Handwritten pages");
  const { w, h } = formats[l.format], size: [number, number] = [(w / 25.4) * 72, (h / 25.4) * 72];
  await eachPage(pages, l, "image/jpeg", async (blob, i) => {
    doc.addPage(size).drawImage(await doc.embedJpg(await blob.arrayBuffer()), { x: 0, y: 0, width: size[0], height: size[1] });
    progress(i + 1);
  });
  return new Blob([(await doc.save()) as BlobPart], { type: "application/pdf" });
}
