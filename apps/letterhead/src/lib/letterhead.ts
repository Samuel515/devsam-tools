// Letterhead details, and the PDF version.
import type { PDFImage } from "pdf-lib";
import { A4, buildPdf, fileName, inkOn, LETTER, mm, type Built, type Family, type FontLoader, type Sheet, type TextStyle } from "@devsam/ui/lib/pdfdoc";

export type Layout = "left" | "centred" | "split" | "band";
export type FontKey = "clean" | "modern" | "serif";

export type Letterhead = {
  company: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  footer: string;
  /** PNG or JPG as a data URL. */
  logo: string;
  layout: Layout;
  font: FontKey;
  accent: string;
  paper: "a4" | "letter";
  /** Text of a letter. Empty makes a blank letterhead. */
  letter: string;
};

export const emptyLetterhead: Letterhead = {
  company: "", tagline: "", address: "", phone: "", email: "", website: "", footer: "", logo: "", layout: "left", font: "clean", accent: "#1f3a5f", paper: "a4", letter: "",
};
export const sampleLetterhead: Letterhead = {
  ...emptyLetterhead,
  company: "Example Logistics", tagline: "Delivered on time", address: "12 Sample Street, Ibadan", phone: "+234 800 000 0000", email: "hello@example.com", website: "example.com",
  footer: "Example Logistics Limited. RC 0000000. Directors: A. Bello, T. Sample.",
  letter: "21 December 2026\n\nDear Sir or Madam,\n\n**Delivery schedule for January**\n\nThank you for your order. Your letter goes here, on your own headed paper.\n\nYours faithfully,\n\n\nAdaeze Bello\nOperations Coordinator",
};

/** The PDF font, and the closest font that Word already has. */
export const fonts: Record<FontKey, { name: string; pdf: Family; word: string }> = {
  clean: { name: "Clean", pdf: "carlito", word: "Calibri" },
  modern: { name: "Modern", pdf: "lato", word: "Arial" },
  serif: { name: "Serif", pdf: "gentium", word: "Georgia" },
};

/** Shared by the PDF and Word versions, in points. */
export const M = { side: mm(22), head: mm(14), logo: mm(20), foot: mm(12) };
export const BODY = 11;

const clean = (s: string) => s.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
export const contacts = (l: Letterhead) => [l.address.trim().replace(/\s*\n\s*/g, ", "), l.phone.trim(), l.email.trim(), clean(l.website)].filter(Boolean);
export const started = (l: Letterhead) => [l.company, l.tagline, l.address, l.phone, l.email, l.website, l.footer, l.logo].some((s) => s.trim());
export const letterheadFile = (l: Letterhead, ext: "pdf" | "docx") => `${fileName(l.company, l.letter.trim() ? "letter" : "letterhead")}.${ext}`;

/** Draws the header and footer. Returns where they end and begin. */
function furniture(l: Letterhead, sheet: Sheet, page: number, logo: PDFImage | null, draw: boolean) {
  const W = sheet.width, H = sheet.height, x = M.side, w = W - x * 2;
  const band = l.layout === "band";
  const on = band ? inkOn(l.accent) : l.accent;
  const soft = band ? on : "#555555";
  const name: TextStyle = { size: 18, bold: true, leading: 1.15, color: on };
  const small: TextStyle = { size: 9, leading: 1.4, color: soft };
  const info = contacts(l);
  const text = (t: string, tx: number, ty: number, tw: number, s: TextStyle) => (t.trim() ? (draw ? sheet.text(page, t.trim(), tx, ty, tw, s) : ty + sheet.heightOf(t.trim(), s, tw)) : ty);
  const f = logo ? Math.min((w * 0.35) / logo.width, M.logo / logo.height) : 0;
  const lw = logo ? logo.width * f : 0, lh = logo ? logo.height * f : 0;
  const top = M.head;
  let end: number;

  if (l.layout === "centred") {
    let y = top;
    if (logo) {
      if (draw) sheet.image(page, logo, x + (w - lw) / 2, y, lw, lh);
      y += lh + 6;
    }
    const c = { align: "center" as const };
    y = text(l.company, x, y, w, { ...name, ...c });
    y = text(l.tagline, x, y, w, { ...small, ...c });
    y = text(info.join("  |  "), x, y + 2, w, { ...small, ...c });
    end = y + 8;
    if (draw) sheet.rule(page, x, end, w, l.accent, 1.2);
  } else {
    const split = l.layout !== "left";
    const right = split && info.length ? w * 0.38 : 0;
    const tx = x + (logo ? lw + 12 : 0);
    const tw = w - (tx - x) - (right ? right + 12 : 0);
    const run = () => {
      let y = text(l.company, tx, top, tw, name);
      y = text(l.tagline, tx, y, tw, small);
      if (!split) y = text(info.join("  |  "), tx, y + 2, tw, small);
      const r = right ? text(info.join("\n"), x + w - right, top, right, { ...small, align: "right" }) : top;
      return Math.max(y, r, top + lh);
    };
    if (band) {
      // The band's height depends on the text, so measure before drawing.
      const was = draw;
      draw = false;
      const h = run() + mm(7);
      draw = was;
      if (draw) sheet.rect(page, 0, 0, W, h, l.accent);
      if (logo && draw) sheet.rect(page, x - 4, top - 4, lw + 8, lh + 8, "#ffffff");
    }
    if (logo && draw) sheet.image(page, logo, x, top, lw, lh);
    end = run() + (band ? mm(7) : 8);
    if (!band && draw) sheet.rule(page, x, end, w, l.accent, 1.2);
  }

  const foot: TextStyle = { size: 8, leading: 1.35, color: "#555555", align: "center" };
  const fh = l.footer.trim() ? sheet.heightOf(l.footer.trim(), foot, w) : 0;
  const footTop = H - M.foot - fh;
  if (fh && draw) {
    sheet.rule(page, x, footTop - 6, w, "#bbbbbb", 0.6);
    sheet.text(page, l.footer.trim(), x, footTop, w, foot);
  }
  return { end, footTop: footTop - 6 };
}

/** "**Heading**" marks bold, as in the Word version. */
export const paragraphs = (letter: string) => (letter.trim() ? letter.replace(/\r/g, "").replace(/\s+$/, "").replace(/^\n+/, "").split("\n") : []);
export const boldRuns = (line: string) => line.split(/\*\*(.+?)\*\*/g).map((text, i) => ({ text, bold: i % 2 === 1 })).filter((r) => r.text);

export function renderPdf(l: Letterhead, load?: FontLoader): Promise<Built> {
  const size = l.paper === "a4" ? A4 : LETTER;
  const title = l.letter.trim() ? `Letter from ${l.company.trim() || "us"}` : `${l.company.trim()} letterhead`.trim();
  return buildPdf({ family: fonts[l.font].pdf, size, top: 0, bottom: 0, title, author: l.company.trim() || undefined, load }, async (sheet) => {
    const logo = l.logo ? await (l.logo.startsWith("data:image/png") ? sheet.doc.embedPng(l.logo) : sheet.doc.embedJpg(l.logo)) : null;
    const { end, footTop } = furniture(l, sheet, 0, logo, true);
    let page = 0, y = end + mm(9);
    const x = M.side, w = sheet.width - x * 2, style: TextStyle = { size: BODY, leading: 1.45, color: "#111111" };
    const lh = sheet.lineHeight(style);
    for (const p of paragraphs(l.letter)) {
      if (!p.trim()) {
        y += lh;
        continue;
      }
      for (const line of sheet.layout(boldRuns(p), style, w)) {
        if (y + lh > footTop - mm(5)) {
          page++;
          sheet.page(page);
          furniture(l, sheet, page, logo, true);
          y = end + mm(9);
        }
        y = sheet.draw(page, [line], x, y, w, style);
      }
    }
  });
}
