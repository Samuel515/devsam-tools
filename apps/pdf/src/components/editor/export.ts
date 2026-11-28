// Writes editor items and form values into the original PDF with pdf-lib.
import {
  BlendMode,
  degrees,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
  rgb,
  StandardFonts,
  type PDFFont,
  type PDFPage,
} from "pdf-lib";
import type { PDFDocumentProxy } from "@devsam/ui/lib/pdf";
import { load } from "../../lib/ops";
import { FONTS, LINE_HEIGHT, type BoxItem, type Field, type FieldValues, type Item, type TextItem } from "./types";

const hex = (c: string) => {
  const n = parseInt(c.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const STANDARD = {
  helv: [StandardFonts.Helvetica, StandardFonts.HelveticaBold],
  times: [StandardFonts.TimesRoman, StandardFonts.TimesRomanBold],
  courier: [StandardFonts.Courier, StandardFonts.CourierBold],
} as const;

/** Renders text the standard PDF fonts can't encode (₦, emoji, most non-Latin scripts) as an image. */
function textToPng(t: TextItem) {
  const k = 4;
  const c = document.createElement("canvas");
  c.width = Math.ceil(t.w * k);
  c.height = Math.ceil(t.h * k);
  const ctx = c.getContext("2d")!;
  ctx.scale(k, k);
  ctx.fillStyle = t.color;
  ctx.font = `${t.bold ? "bold " : ""}${t.size}px ${FONTS[t.font].css}`;
  ctx.textBaseline = "alphabetic";
  t.text.split("\n").forEach((line, i) => ctx.fillText(line, 1, i * t.size * LINE_HEIGHT + t.size * FONTS[t.font].baseline));
  return c.toDataURL("image/png");
}

const dataBytes = (src: string) => Uint8Array.from(atob(src.slice(src.indexOf(",") + 1)), (ch) => ch.charCodeAt(0));

export async function exportPdf(buf: ArrayBuffer, view: PDFDocumentProxy, items: Item[], fields: Field[], values: FieldValues) {
  const doc = await load(buf);
  const pages = doc.getPages();
  const fonts = new Map<string, PDFFont>();
  const font = async (name: string) => {
    if (!fonts.has(name)) fonts.set(name, await doc.embedFont(name));
    return fonts.get(name)!;
  };

  for (const [pageIndex, list] of groupByPage(items)) {
    const page = pages[pageIndex]!;
    const vp = (await view.getPage(pageIndex + 1)).getViewport({ scale: 1 });
    const rot = vp.rotation % 360;
    // View coordinates (top-left origin, displayed orientation) to PDF user space.
    const pt = (x: number, y: number) => {
      const [px, py] = vp.convertToPdfPoint(x, y) as [number, number];
      return { x: px, y: py };
    };
    const at = { rotate: degrees(rot) };

    for (const it of list) {
      if (it.kind === "text") {
        const f = await font(STANDARD[it.font][it.bold ? 1 : 0]);
        let encodable = true;
        try {
          f.encodeText(it.text.replace(/\n/g, ""));
        } catch {
          encodable = false;
        }
        if (!encodable) {
          await drawImage(page, doc, textToPng(it), true, it, pt, at);
          continue;
        }
        it.text.split("\n").forEach((line, i) => {
          const o = pt(it.x + 1, it.y + i * it.size * LINE_HEIGHT + it.size * FONTS[it.font].baseline);
          page.drawText(line, { x: o.x, y: o.y, size: it.size, font: f, color: hex(it.color), ...at });
        });
      } else if (it.kind === "image" || it.kind === "signature") {
        await drawImage(page, doc, it.src, it.png, it, pt, at);
      } else if (it.kind === "line") {
        const a = pt(it.x, it.y);
        const b = pt(it.x + it.w, it.y + it.h);
        page.drawLine({ start: a, end: b, thickness: it.strokeWidth, color: hex(it.stroke) });
      } else if (it.kind === "check" || it.kind === "cross") {
        const s = (px: number, py: number) => pt(it.x + px * it.w, it.y + py * it.h);
        const thickness = Math.max(1.2, it.w * 0.12);
        const segs = it.kind === "check" ? [[[0.12, 0.55], [0.4, 0.82]], [[0.4, 0.82], [0.9, 0.18]]] : [[[0.15, 0.15], [0.85, 0.85]], [[0.85, 0.15], [0.15, 0.85]]];
        for (const [[x1, y1], [x2, y2]] of segs as number[][][]) page.drawLine({ start: s(x1!, y1!), end: s(x2!, y2!), thickness, color: hex(it.stroke) });
      } else if (it.kind === "ellipse") {
        const c = pt(it.x + it.w / 2, it.y + it.h / 2);
        const sideways = rot % 180 !== 0;
        page.drawEllipse({
          x: c.x,
          y: c.y,
          xScale: (sideways ? it.h : it.w) / 2,
          yScale: (sideways ? it.w : it.h) / 2,
          color: it.fill ? hex(it.fill) : undefined,
          borderColor: it.stroke ? hex(it.stroke) : undefined,
          borderWidth: it.stroke ? it.strokeWidth : 0,
        });
      } else {
        const b = it as BoxItem;
        const o = pt(b.x, b.y + b.h);
        const highlight = b.kind === "highlight";
        page.drawRectangle({
          x: o.x,
          y: o.y,
          width: b.w,
          height: b.h,
          color: b.fill ? hex(b.fill) : undefined,
          opacity: highlight ? 0.45 : 1,
          blendMode: highlight ? BlendMode.Multiply : undefined,
          borderColor: b.stroke ? hex(b.stroke) : undefined,
          borderWidth: b.stroke ? b.strokeWidth : 0,
          ...at,
        });
      }
    }
  }

  if (fields.length) fillForm(doc, fields, values);

  doc.setProducer("devsam PDF Tools");
  return doc.save({ useObjectStreams: true });
}

async function drawImage(
  page: PDFPage,
  doc: Awaited<ReturnType<typeof load>>,
  src: string,
  png: boolean,
  box: { x: number; y: number; w: number; h: number },
  pt: (x: number, y: number) => { x: number; y: number },
  at: { rotate: ReturnType<typeof degrees> },
) {
  const img = png ? await doc.embedPng(dataBytes(src)) : await doc.embedJpg(dataBytes(src));
  const o = pt(box.x, box.y + box.h);
  page.drawImage(img, { x: o.x, y: o.y, width: box.w, height: box.h, ...at });
}

function groupByPage(items: Item[]) {
  const m = new Map<number, Item[]>();
  for (const it of items) m.set(it.page, [...(m.get(it.page) ?? []), it]);
  return m;
}

function fillForm(doc: Awaited<ReturnType<typeof load>>, fields: Field[], values: FieldValues) {
  const form = doc.getForm();
  for (const name of new Set(fields.map((f) => f.name))) {
    if (!(name in values)) continue;
    const field = form.getFieldMaybe(name);
    const v = values[name];
    if (field instanceof PDFTextField) field.setText(v ? String(v) : undefined);
    else if (field instanceof PDFCheckBox) v ? field.check() : field.uncheck();
    else if (field instanceof PDFDropdown || field instanceof PDFOptionList) v ? field.select(String(v)) : field.clear();
    else if (field instanceof PDFRadioGroup && typeof v === "string" && v) field.select(v);
  }
}
