// Draws business cards: for the screen, for a print shop (with bleed), or ten to a sheet for home printing.
import { PDFName, type PDFImage } from "pdf-lib";
import qrcode from "qrcode-generator";
import { A4, buildPdf, fileName, inkOn, LETTER, mm, webLink, type Built, type Family, type FontLoader, type Sheet, type TextStyle } from "@devsam/ui/lib/pdfdoc";

export type Design = "classic" | "centred" | "panel" | "solid" | "band" | "minimal";
export type Back = "none" | "brand" | "qr";
export type Output = "screen" | "print" | "sheet";

export type Card = {
  name: string;
  title: string;
  company: string;
  tagline: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  /** PNG or JPG as a data URL. */
  logo: string;
  design: Design;
  font: Family;
  accent: string;
  size: "eu" | "us";
  back: Back;
  qr: "website" | "contact";
};

export const emptyCard: Card = {
  name: "", title: "", company: "", tagline: "", phone: "", email: "", website: "", address: "", logo: "",
  design: "classic", font: "lato", accent: "#1f3a5f", size: "eu", back: "none", qr: "contact",
};

export const sampleCard: Card = {
  ...emptyCard,
  name: "Adaeze Bello", title: "Operations Coordinator", company: "Example Logistics", tagline: "Delivered on time",
  phone: "+234 800 000 0000", email: "adaeze@example.com", website: "example.com", address: "12 Sample Street, Ibadan",
};

export const designs: { id: Design; name: string }[] = [
  { id: "classic", name: "Classic" },
  { id: "centred", name: "Centred" },
  { id: "panel", name: "Panel" },
  { id: "solid", name: "Solid" },
  { id: "band", name: "Band" },
  { id: "minimal", name: "Minimal" },
];

/** Finished size in points, and how far colour runs past the cut. */
export const sizes = {
  eu: { w: mm(85), h: mm(55), bleed: mm(3), label: "85 × 55 mm" },
  us: { w: 252, h: 144, bleed: 9, label: "3.5 × 2 in" },
};
/** Text and logos stay this far inside the cut. */
const SAFE = mm(5);
const GREY = "#555555";

const escapeV = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** What the QR code holds. Empty when there's nothing to put in it. */
export function qrText(c: Card): string {
  const site = webLink(c.website) ?? "";
  if (c.qr === "website") return site;
  if (!c.name.trim() || !(c.phone.trim() || c.email.trim())) return "";
  const words = c.name.trim().split(/\s+/);
  const last = words.length > 1 ? words.pop()! : "";
  return [
    "BEGIN:VCARD", "VERSION:3.0", `N:${escapeV(last)};${escapeV(words.join(" "))};;;`, `FN:${escapeV(c.name.trim())}`,
    c.company.trim() && `ORG:${escapeV(c.company.trim())}`, c.title.trim() && `TITLE:${escapeV(c.title.trim())}`,
    c.phone.trim() && `TEL;TYPE=CELL:${c.phone.replace(/[^\d+]/g, "")}`, c.email.trim() && `EMAIL:${c.email.trim()}`, site && `URL:${site}`, "END:VCARD",
  ].filter(Boolean).join("\n");
}

/** Beyond this the squares are too small to scan reliably on a card. */
const MOST_IN_QR = 400;

/** What still needs doing before the card is ready. */
export function problems(c: Card): string[] {
  const out: string[] = [];
  if (!c.name.trim() && !c.company.trim()) out.push("Add a name or a company.");
  if (c.back === "qr" && !qrText(c)) out.push(c.qr === "website" ? "Add a web address for the QR code." : "Add a name and a phone number or email for the QR code.");
  if (c.back === "qr" && new TextEncoder().encode(qrText(c)).length > MOST_IN_QR) out.push("There's too much in the QR code to scan easily at this size. Shorten a detail or link to your website instead.");
  return out;
}

export function qrMatrix(text: string): boolean[][] {
  const q = qrcode(0, "M");
  // UTF-8, so names with accents scan correctly.
  q.addData(String.fromCharCode(...new TextEncoder().encode(text)), "Byte");
  q.make();
  const n = q.getModuleCount();
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => q.isDark(r, c)));
}

type Box = { sheet: Sheet; page: number; x: number; y: number; w: number; h: number; bleed: number; used: number[] };
/** `smallest` is the smallest text on the card, in points. */
export type BuiltCard = Built & { smallest: number };
type Block = { text: string; style: TextStyle; gap?: number; oneLine?: boolean };

export async function renderCard(c: Card, output: Output, paper: "a4" | "letter" = "a4", load?: FontLoader): Promise<BuiltCard> {
  const s = sizes[c.size];
  const bleed = output === "print" ? s.bleed : 0;
  const title = `${c.name.trim() || c.company.trim() || "Business"} card`;
  const used: number[] = [];
  // Five 55 mm cards leave no margin on Letter paper, so that size always goes on A4.
  const page: [number, number] = output === "sheet" ? (paper === "letter" && c.size === "us" ? LETTER : A4) : [s.w + bleed * 2, s.h + bleed * 2];

  const built = await buildPdf({ family: c.font, size: page, top: 0, bottom: 0, title, load }, async (sheet) => {
    used.length = 0;
    const logo = c.logo ? await (c.logo.startsWith("data:image/png") ? sheet.doc.embedPng(c.logo) : sheet.doc.embedJpg(c.logo)) : null;
    const sides = [front, ...(c.back === "none" ? [] : [back])];
    sides.forEach((side, p) => {
      sheet.page(p);
      if (output !== "sheet") {
        side(c, logo, { sheet, page: p, x: bleed, y: bleed, w: s.w, h: s.h, bleed, used });
        if (output === "print") {
          // Tells the print shop where the card is cut.
          const leaf = sheet.page(p);
          leaf.setTrimBox(bleed, bleed, s.w, s.h);
          leaf.setBleedBox(0, 0, page[0], page[1]);
        }
        return;
      }
      const left = (page[0] - s.w * 2) / 2, top = (page[1] - s.h * 5) / 2;
      for (let i = 0; i < 10; i++) side(c, logo, { sheet, page: p, x: left + (i % 2) * s.w, y: top + Math.floor(i / 2) * s.h, w: s.w, h: s.h, bleed: 0, used });
      // Cutting marks sit outside the cards, so none are left on them.
      for (let i = 0; i <= 2; i++) for (const y of [top - 12, top + s.h * 5 + 4]) sheet.rect(p, left + i * s.w - 0.2, y, 0.4, 8, "#777777");
      for (let i = 0; i <= 5; i++) for (const x of [left - 12, left + s.w * 2 + 4]) sheet.rect(p, x, top + i * s.h - 0.2, 8, 0.4, "#777777");
    });
    // Asks the print dialog not to resize, which would change the card size.
    if (output !== "screen") sheet.doc.catalog.set(PDFName.of("ViewerPreferences"), sheet.doc.context.obj({ PrintScaling: "None" }));
  });
  return { ...built, smallest: Math.min(...used, 99) };
}

/** Text blocks one under another, shrunk together until they fit the height. */
function stack(b: Box, x: number, w: number, y: number, h: number, at: "top" | "middle" | "bottom", blocks: Block[]) {
  const { sheet, page } = b;
  const list = blocks.filter((k) => k.text.trim());
  if (!list.length) return;
  const fit = (k: Block, s: number): TextStyle => {
    const size = k.style.size * s;
    if (!k.oneLine) return { ...k.style, size };
    const natural = sheet.widthOf(k.text.trim(), { ...k.style, size });
    return { ...k.style, size: natural > w ? Math.max(size * 0.5, (size * w) / natural - 0.01) : size };
  };
  const heights = (s: number) => list.map((k, i) => (i ? (k.gap ?? 0) * s : 0) + sheet.heightOf(k.text.trim(), fit(k, s), w));
  let s = 1;
  while (s > 0.45 && heights(s).reduce((n, v) => n + v, 0) > h) s -= 0.03;
  const total = heights(s).reduce((n, v) => n + v, 0);
  let cy = at === "top" ? y : at === "bottom" ? y + h - total : y + (h - total) / 2;
  list.forEach((k, i) => {
    if (i) cy += (k.gap ?? 0) * s;
    const style = fit(k, s);
    b.used.push(style.size);
    cy = sheet.text(page, k.text.trim(), x, cy, w, style);
  });
}

/** Fills to the edge of the card, and past it when there's bleed. */
function fill(b: Box, x: number, y: number, w: number, h: number, color: string) {
  const l = x <= 0 ? b.bleed : 0, t = y <= 0 ? b.bleed : 0;
  const r = x + w >= b.w - 0.01 ? b.bleed : 0, d = y + h >= b.h - 0.01 ? b.bleed : 0;
  b.sheet.rect(b.page, b.x + x - l, b.y + y - t, w + l + r, h + t + d, color);
}

function front(c: Card, logo: PDFImage | null, b: Box) {
  const { sheet, page } = b;
  const k = c.font === "gentium" ? 1.06 : 1;
  const on = inkOn(c.accent);
  const t = (size: number, color: string, o: Partial<TextStyle> = {}): TextStyle => ({ size: size * k, leading: 1.3, color, ...o });
  const x = b.x + SAFE, y = b.y + SAFE, w = b.w - SAFE * 2, h = b.h - SAFE * 2;

  const who = (nameColor: string, roleColor: string, o: Partial<TextStyle> = {}, big = 14): Block[] => [
    { text: c.name, style: t(big, nameColor, { bold: true, leading: 1.15, ...o }), oneLine: true },
    { text: c.title, style: t(8, roleColor, o), gap: 1 },
  ];
  const reach = (color: string, o: Partial<TextStyle> = {}): Block[] =>
    [c.phone, c.email, c.website.trim().replace(/^https?:\/\//i, ""), c.address].map((text, i) => ({ text, style: t(7.4, color, o), oneLine: i < 3 }));
  const spaced = (list: Block[], gap: number) => list.filter((q) => q.text.trim()).map((q, i) => (i ? q : { ...q, gap }));
  /** Logo with the company beside or under it. White sits behind logos on colour. */
  const mark = (lx: number, ly: number, lw: number, lh: number, align: "left" | "center" | "right", onColour: boolean) => {
    if (!logo) return { width: 0, height: 0 };
    if (onColour) {
      const f = Math.min(lw / logo.width, lh / logo.height);
      const iw = logo.width * f, ih = logo.height * f;
      sheet.rect(page, (align === "left" ? lx : align === "right" ? lx + lw - iw : lx + (lw - iw) / 2) - 3, ly - 3, iw + 6, ih + 6, "#ffffff");
    }
    return sheet.image(page, logo, lx, ly, lw, lh, align);
  };

  switch (c.design) {
    case "classic": {
      const top = h * 0.3;
      const m = mark(x, y, w * 0.4, top, "left", false);
      const cx = x + (m.width ? m.width + 8 : 0);
      stack(b, cx, x + w - cx, y, top, m.width ? "middle" : "top", [{ text: c.company, style: t(10, c.accent, { bold: true }) }, { text: c.tagline, style: t(7, GREY) }]);
      stack(b, x, w, y + top + 4, h - top - 4, "bottom", [...who("#111111", GREY), ...spaced(reach("#333333"), 6)]);
      fill(b, 0, b.h - mm(2), b.w, mm(2), c.accent);
      break;
    }
    case "centred": {
      const o = { align: "center" as const };
      const m = logo ? mark(x, y, w, h * 0.3, "center", false).height + 5 : 0;
      stack(b, x, w, y + m, h - m, "middle", [{ text: c.company, style: t(9, c.accent, { bold: true, ...o }) }, { text: c.tagline, style: t(7, GREY, o) }, ...spaced(who("#111111", GREY, o), 5), ...spaced(reach("#333333", o), 6)]);
      break;
    }
    case "panel": {
      const pw = b.w * 0.36;
      fill(b, 0, 0, pw, b.h, c.accent);
      const ix = b.x + SAFE, iw = pw - SAFE - mm(3);
      const m = logo ? mark(ix, y + 3, iw, h * 0.42, "left", true).height + 12 : 0;
      stack(b, ix, iw, y + m, h - m, logo ? "top" : "middle", [{ text: c.company, style: t(10.5, on, { bold: true, leading: 1.15 }) }, { text: c.tagline, style: t(7, on), gap: 2 }]);
      const rx = b.x + pw + mm(4);
      stack(b, rx, b.x + b.w - SAFE - rx, y, h, "middle", [...who("#111111", GREY, {}, 13), ...spaced(reach("#333333"), 8)]);
      break;
    }
    case "solid": {
      fill(b, 0, 0, b.w, b.h, c.accent);
      const top = h * 0.3;
      const m = mark(x + 3, y + 3, w * 0.4, top - 6, "left", true);
      const cx = x + (m.width ? m.width + 14 : 0);
      stack(b, cx, x + w - cx, y, top, m.width ? "middle" : "top", [{ text: c.company, style: t(10, on, { bold: true }) }, { text: c.tagline, style: t(7, on) }]);
      stack(b, x, w, y + top + 4, h - top - 4, "bottom", [...who(on, on), ...spaced(reach(on), 6)]);
      break;
    }
    case "band": {
      const bh = b.h * 0.42;
      fill(b, 0, 0, b.w, bh, c.accent);
      const m = mark(x + 3, y + 3, w * 0.3, bh - SAFE - mm(3) - 3, "left", true);
      const cx = x + (m.width ? m.width + 14 : 0);
      stack(b, cx, x + w - cx, y, bh - SAFE - mm(2), "middle", who(on, on));
      stack(b, x, w, b.y + bh + mm(3), b.h - bh - mm(3) - SAFE, "middle", [{ text: c.company, style: t(9, c.accent, { bold: true }) }, { text: c.tagline, style: t(7, GREY) }, ...spaced(reach("#333333"), 4)]);
      break;
    }
    case "minimal": {
      const lh = h * 0.26;
      const m = mark(x + w * 0.65, y, w * 0.35, lh, "right", false);
      stack(b, x, m.width ? w * 0.6 : w, y, h * 0.46, "top", who("#111111", GREY));
      const half = w * 0.48;
      stack(b, x, half, y + h * 0.5, h * 0.5, "bottom", [{ text: c.company, style: t(8, c.accent, { bold: true }) }, { text: c.tagline, style: t(6.8, GREY) }]);
      stack(b, x + w - half, half, y + h * 0.5, h * 0.5, "bottom", reach("#333333", { align: "right" }));
      break;
    }
  }
}

function back(c: Card, logo: PDFImage | null, b: Box) {
  const { sheet, page } = b;
  const text = c.back === "qr" ? qrText(c) : "";
  if (text) {
    const m = qrMatrix(text);
    const caption = c.qr === "website" ? c.website.trim().replace(/^https?:\/\//i, "") : "Scan to save my contact";
    const capH = 12;
    // Four empty modules on every side, as the QR standard asks.
    const side = b.h - mm(3) * 2 - capH;
    const u = side / (m.length + 8);
    const qx = b.x + (b.w - side) / 2 + u * 4, qy = b.y + mm(3) + u * 4;
    m.forEach((row, r) => {
      for (let i = 0; i < row.length; i++) {
        if (!row[i]) continue;
        let n = 1;
        while (row[i + n]) n++;
        // Rows overlap by a hair so no white lines show between them.
        sheet.rect(page, qx + i * u, qy + r * u, n * u, u + (r < m.length - 1 && m[r + 1]!.slice(i, i + n).every(Boolean) ? 0.05 : 0), "#111111");
        i += n;
      }
    });
    sheet.fitText(page, caption, b.x + SAFE, b.y + mm(3) + side - u * 2, b.w - SAFE * 2, { size: 7.6, leading: 1.3, color: GREY, align: "center" }, 5);
    return;
  }
  const on = inkOn(c.accent);
  fill(b, 0, 0, b.w, b.h, c.accent);
  const w = b.w - SAFE * 2, h = b.h - SAFE * 2;
  let used = 0;
  if (logo) {
    const f = Math.min((w * 0.6) / logo.width, (h * 0.5) / logo.height);
    const iw = logo.width * f, ih = logo.height * f;
    const top = b.y + SAFE + (c.company.trim() ? 4 : (h - ih) / 2);
    sheet.rect(page, b.x + (b.w - iw) / 2 - 5, top - 5, iw + 10, ih + 10, "#ffffff");
    sheet.image(page, logo, b.x + (b.w - iw) / 2, top, iw, ih);
    used = ih + 14;
  }
  if (!logo || c.company.trim()) stack(b, b.x + SAFE, w, b.y + SAFE + used, h - used, "middle", [{ text: c.company.trim() || c.name, style: { size: 17, bold: true, leading: 1.15, color: on, align: "center" } }, { text: c.tagline, style: { size: 8.5, leading: 1.3, color: on, align: "center" }, gap: 3 }]);
}

export const cardFile = (c: Card, output: Output) => `${fileName(c.name || c.company, "card", output === "sheet" ? "sheet" : "print")}.pdf`;
