// Writes designed PDFs with real, selectable text: CVs, receipts and cards.
// Positions are in points from the top left of the page.
import fontkitModule from "@pdf-lib/fontkit";
import { beginText, endText, PDFDocument, PDFHexString, PDFString, popGraphicsState, pushGraphicsState, rgb, setFillingColor, setFontAndSize, setTextMatrix, showText, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";

export type Family = "carlito" | "lato" | "fira" | "gentium";
export type FontBytes = { regular: Uint8Array; bold: Uint8Array };
export type FontLoader = (family: Family) => Promise<FontBytes>;

export type Run = { text: string; bold?: boolean; color?: string; size?: number; link?: string };
export type Rich = string | Run | Run[];
export type TextStyle = { size: number; leading?: number; color?: string; bold?: boolean; align?: "left" | "center" | "right" };

const urls: Record<Family, [string, string]> = {
  carlito: [new URL("../fonts/Carlito-Regular.ttf", import.meta.url).href, new URL("../fonts/Carlito-Bold.ttf", import.meta.url).href],
  lato: [new URL("../fonts/Lato-Regular.ttf", import.meta.url).href, new URL("../fonts/Lato-Bold.ttf", import.meta.url).href],
  fira: [new URL("../fonts/FiraSans-Regular.ttf", import.meta.url).href, new URL("../fonts/FiraSans-SemiBold.ttf", import.meta.url).href],
  gentium: [new URL("../fonts/Gentium-Regular.ttf", import.meta.url).href, new URL("../fonts/Gentium-Bold.ttf", import.meta.url).href],
};
const cache = new Map<Family, Promise<FontBytes>>();

/** Downloads a font family once. Fonts come from this site, not a third party. */
export const loadFamily: FontLoader = (family) => {
  let p = cache.get(family);
  if (!p) {
    const get = async (u: string) => {
      const r = await fetch(u);
      if (!r.ok) throw new Error("A font couldn't be loaded. Check your connection and try again.");
      return new Uint8Array(await r.arrayBuffer());
    };
    p = Promise.all(urls[family].map(get)).then(([regular, bold]) => ({ regular: regular!, bold: bold! }));
    p.catch(() => cache.delete(family));
    cache.set(family, p);
  }
  return p;
};

export function hex(c: string): RGB {
  const n = parseInt(c.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** Black or white, whichever reads better on the colour (WCAG contrast). */
export function inkOn(c: string): "#ffffff" | "#111111" {
  const n = parseInt(c.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  const l = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.056 ? "#ffffff" : "#111111";
}

/** Adds https:// to a bare address. Returns undefined if it isn't a web address. */
export function webLink(s: string): string | undefined {
  const t = s.trim();
  if (/^https?:\/\/\S+$/i.test(t)) return t;
  return /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(t) ? `https://${t}` : undefined;
}

/** Reads **bold** marks. */
export function marked(text: string, base: Omit<Run, "text"> = {}): Run[] {
  return text
    .split(/\*\*(.+?)\*\*/g)
    .map((t, i) => ({ ...base, text: t, bold: i % 2 ? true : base.bold }))
    .filter((r) => r.text);
}

type Subset = { glyf: Uint8Array[]; offset: number; _addGlyph: (gid: number) => number };
const kit = ((fontkitModule as unknown as { default?: typeof fontkitModule }).default ?? fontkitModule) as typeof fontkitModule;

/**
 * fontkit with a fix and a memory. Small font subsets store glyph offsets halved, so every glyph must have
 * an even length. fontkit doesn't pad odd ones, which makes later letters blank or wrong.
 * Laying out text is slow, so each string is only done once. That matters for hundreds of pages alike.
 */
export const fontkit: typeof fontkitModule = {
  ...kit,
  create: (...args: Parameters<typeof kit.create>) => {
    const font = kit.create(...args);
    const layout = font.layout.bind(font);
    const seen = new Map<string, ReturnType<typeof layout>>();
    font.layout = (text, features) => {
      const key = `${text}\n${features ? JSON.stringify(features) : ""}`;
      let run = seen.get(key);
      if (!run) {
        if (seen.size > 5000) seen.clear();
        seen.set(key, (run = layout(text, features)));
      }
      return run;
    };
    const createSubset = font.createSubset.bind(font);
    font.createSubset = () => {
      const subset = createSubset();
      const s = subset as unknown as Subset;
      const add = s._addGlyph?.bind(s);
      if (add) {
        s._addGlyph = (gid) => {
          const i = add(gid);
          const g = s.glyf[i]!;
          if (g.length % 2) {
            // Built with fontkit's own Buffer class, which it checks for when writing.
            const Buf = g.constructor as unknown as { concat(l: Uint8Array[]): Uint8Array; from(l: number[]): Uint8Array };
            s.glyf[i] = Buf.concat([g, Buf.from([0])]);
            s.offset++;
          }
          return i;
        };
      }
      return subset;
    };
    return font;
  },
};

type Font = { unitsPerEm: number; layout(text: string, features?: object): { glyphs: { advanceWidth: number }[]; positions: { xOffset: number; yOffset: number }[] } };
type Face = { font: PDFFont; has: Set<number> };
type FaceSet = { regular: Face; bold: Face };
type Piece = { text: string; font: PDFFont; size: number; color: string; link?: string; w: number };
export type Line = { pieces: Piece[]; width: number; size: number };

export class Sheet {
  readonly pages: PDFPage[] = [];
  /** Characters none of the fonts can draw. */
  readonly missing = new Set<string>();
  /** True when a word needs the fallback font but it isn't loaded. */
  wantsFallback = false;
  private widths = new Map<PDFFont, Map<string, number>>();
  readonly doc: PDFDocument;
  private main: FaceSet;
  private fallback: FaceSet | null;
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly bottom: number;
  private onPage?: (sheet: Sheet, index: number) => void;

  constructor(doc: PDFDocument, main: FaceSet, fallback: FaceSet | null, o: Pick<SheetOptions, "size" | "top" | "bottom" | "onPage">) {
    this.doc = doc;
    this.main = main;
    this.fallback = fallback;
    [this.width, this.height] = o.size;
    this.top = o.top;
    this.bottom = this.height - o.bottom;
    this.onPage = o.onPage;
    this.page(0);
  }

  page(i: number): PDFPage {
    while (this.pages.length <= i) {
      this.pages.push(this.doc.addPage([this.width, this.height]));
      this.onPage?.(this, this.pages.length - 1);
    }
    return this.pages[i]!;
  }

  private measure(font: PDFFont, text: string, size: number) {
    let m = this.widths.get(font);
    if (!m) this.widths.set(font, (m = new Map()));
    let w = m.get(text);
    if (w === undefined) m.set(text, (w = font.widthOfTextAtSize(text, 1000) / 1000));
    return w * size;
  }

  /** Picks the font for one word. The whole word moves to the fallback so accents sit on their letters. */
  private face(word: string, bold: boolean): { font: PDFFont; text: string } {
    const k = bold ? "bold" : "regular";
    const lacks = (f: Face) => [...word].filter((c) => !f.has.has(c.codePointAt(0)!));
    const a = lacks(this.main[k]);
    if (!a.length) return { font: this.main[k].font, text: word };
    if (!this.fallback) {
      this.wantsFallback = true;
      return { font: this.main[k].font, text: [...word].filter((c) => !a.includes(c)).join("") };
    }
    const b = lacks(this.fallback[k]);
    const useFallback = b.length < a.length;
    const gone = useFallback ? b : a;
    // Invisible joiners and variation marks are dropped without a warning.
    for (const c of gone) if (!/[\u200B-\u200F\uFE0E\uFE0F\u2060]/.test(c)) this.missing.add(c);
    return { font: (useFallback ? this.fallback : this.main)[k].font, text: [...word].filter((c) => !gone.includes(c)).join("") };
  }

  /** Breaks text into lines no wider than `width`. */
  layout(rich: Rich, style: TextStyle, width = Infinity): Line[] {
    const runs: Run[] = typeof rich === "string" ? [{ text: rich }] : Array.isArray(rich) ? rich : [rich];
    const lines: Line[] = [];
    let line: Line = { pieces: [], width: 0, size: style.size };
    const flush = () => {
      lines.push(line);
      line = { pieces: [], width: 0, size: style.size };
    };
    // A chunk is one unbreakable word, which can span runs ("**CTO**, Acme" has "CTO,").
    let chunk: Piece[] = [];
    let space = false;
    const place = () => {
      if (!chunk.length) return;
      const w = chunk.reduce((n, p) => n + p.w, 0);
      const last = line.pieces.at(-1);
      const gap = space && last ? this.measure(last.font, " ", last.size) : 0;
      if (last && line.width + gap + w > width + 0.01) flush();
      else if (gap && last) {
        last.text += " ";
        last.w += gap;
        line.width += gap;
      }
      for (const p of chunk) {
        // Words wider than the line, such as long links, break anywhere.
        while (line.width + p.w > width + 0.01 && [...p.text].length > 1) {
          const cs = [...p.text];
          let n = cs.length - 1;
          while (n > 1 && line.width + this.measure(p.font, cs.slice(0, n).join(""), p.size) > width) n--;
          const head = cs.slice(0, n).join("");
          line.pieces.push({ ...p, text: head, w: this.measure(p.font, head, p.size) });
          flush();
          p.text = cs.slice(n).join("");
          p.w = this.measure(p.font, p.text, p.size);
        }
        line.pieces.push(p);
        line.width += p.w;
        line.size = Math.max(line.size, p.size);
      }
      chunk = [];
      space = false;
    };
    for (const r of runs) {
      const size = r.size ?? style.size;
      for (const t of r.text.normalize("NFC").replace(/\r/g, "").replace(/\t/g, " ").split(/( +|\n)/)) {
        if (!t) continue;
        if (t === "\n") {
          place();
          flush();
          space = false;
        } else if (t[0] === " ") {
          place();
          space = true;
        } else {
          const { font, text } = this.face(t, r.bold ?? style.bold ?? false);
          if (text) chunk.push({ text, font, size, color: r.color ?? style.color ?? "#111111", link: r.link, w: this.measure(font, text, size) });
        }
      }
    }
    place();
    if (line.pieces.length || !lines.length) lines.push(line);
    return lines;
  }

  lineHeight(style: TextStyle, line?: Line) {
    return Math.max(style.size, line?.size ?? 0) * (style.leading ?? 1.3);
  }

  heightOf(rich: Rich, style: TextStyle, width: number) {
    return this.layout(rich, style, width).reduce((h, l) => h + this.lineHeight(style, l), 0);
  }

  widthOf(rich: Rich, style: TextStyle) {
    return Math.max(...this.layout(rich, style).map((l) => l.width));
  }

  /** Draws laid-out lines and returns the y below them. */
  draw(page: number, lines: Line[], x: number, y: number, width: number, style: TextStyle): number {
    const p = this.page(page);
    for (const l of lines) {
      const lh = this.lineHeight(style, l);
      const base = this.height - (y + (lh - l.size) / 2 + l.size * 0.8);
      let cx = style.align === "right" ? x + width - l.width : style.align === "center" ? x + (width - l.width) / 2 : x;
      // Neighbours in the same style are written as one string, so copied text keeps its spaces.
      const joined: Piece[] = [];
      for (const q of l.pieces) {
        const prev = joined.at(-1);
        if (prev && prev.font === q.font && prev.size === q.size && prev.color === q.color && prev.link === q.link) {
          prev.text += q.text;
          prev.w += q.w;
        } else joined.push({ ...q });
      }
      for (const q of joined) {
        if (/\p{M}/u.test(q.text)) this.drawMarked(p, q, cx, base);
        else p.drawText(q.text, { x: cx, y: base, size: q.size, font: q.font, color: hex(q.color) });
        if (q.link) this.linkArea(p, cx, base - q.size * 0.2, q.w, q.size, q.link);
        cx += q.w;
      }
      y += lh;
    }
    return y;
  }

  /**
   * Text with separate accents, such as Ẹ̀. pdf-lib leaves out the font's own placing for them, so on
   * capitals they'd land on top of the letter. Here each accent is moved to where the font wants it.
   */
  private drawMarked(p: PDFPage, q: Piece, x: number, y: number) {
    const { font, fontFeatures } = (q.font as unknown as { embedder: { font: Font; fontFeatures?: object } }).embedder;
    const { glyphs, positions } = font.layout(q.text, fontFeatures);
    const codes = q.font.encodeText(q.text).asString().match(/.{4}/g) ?? [];
    const k = q.size / font.unitsPerEm;
    const ops = [pushGraphicsState(), beginText(), setFillingColor(hex(q.color)), setFontAndSize(p.node.newFontDictionary(q.font.name, q.font.ref), q.size)];
    let run = "", at = x, pen = x;
    const show = () => {
      if (run) ops.push(setTextMatrix(1, 0, 0, 1, at, y), showText(PDFHexString.of(run)));
      run = "";
    };
    codes.forEach((code, i) => {
      const { xOffset = 0, yOffset = 0 } = positions[i] ?? {};
      if (xOffset || yOffset) {
        show();
        ops.push(setTextMatrix(1, 0, 0, 1, pen + xOffset * k, y + yOffset * k), showText(PDFHexString.of(code)));
      } else {
        if (!run) at = pen;
        run += code;
      }
      pen += (glyphs[i]?.advanceWidth ?? 0) * k;
    });
    show();
    p.pushOperators(...ops, endText(), popGraphicsState());
  }

  text(page: number, rich: Rich, x: number, y: number, width: number, style: TextStyle): number {
    return this.draw(page, this.layout(rich, style, width), x, y, width, style);
  }

  /** Text on one line, shrunk (down to `min`) if it's too wide. Wraps when even that isn't enough. */
  fitText(page: number, text: string, x: number, y: number, width: number, style: TextStyle, min = style.size * 0.6): number {
    const natural = this.widthOf(text, style);
    const size = natural > width ? Math.max(min, (style.size * width) / natural - 0.01) : style.size;
    return this.text(page, text, x, y, width, { ...style, size });
  }

  rect(page: number, x: number, y: number, w: number, h: number, color: string) {
    this.page(page).drawRectangle({ x, y: this.height - y - h, width: w, height: h, color: hex(color) });
  }

  rule(page: number, x: number, y: number, w: number, color: string, thickness = 0.75, dash?: number[]) {
    const at = this.height - y;
    this.page(page).drawLine({ start: { x, y: at }, end: { x: x + w, y: at }, color: hex(color), thickness, dashArray: dash });
  }

  /** Draws an image inside a box, keeping its shape. Returns the size it was drawn at. */
  image(page: number, img: PDFImage, x: number, y: number, w: number, h: number, align: "left" | "center" | "right" = "left") {
    const k = Math.min(w / img.width, h / img.height);
    const iw = img.width * k, ih = img.height * k;
    const ix = align === "left" ? x : align === "right" ? x + w - iw : x + (w - iw) / 2;
    this.page(page).drawImage(img, { x: ix, y: this.height - y - ih, width: iw, height: ih });
    return { width: iw, height: ih };
  }

  private linkArea(p: PDFPage, x: number, y: number, w: number, h: number, url: string) {
    const c = this.doc.context;
    // Only plain characters are allowed in a PDF link, so the rest are percent-encoded.
    const uri = url.replace(/[^\x21-\x7e]|[()\\]/g, (ch) => (/[()\\]/.test(ch) ? `%${ch.charCodeAt(0).toString(16)}` : encodeURIComponent(ch)));
    p.node.addAnnot(
      c.register(c.obj({ Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(uri) } })),
    );
  }
}

export type Block = { text: string; style: TextStyle; gap?: number; oneLine?: boolean };

/** Text blocks one under another, shrunk together until they fit the height. Returns the sizes used. */
export function stackText(sheet: Sheet, page: number, x: number, w: number, y: number, h: number, at: "top" | "middle" | "bottom", blocks: Block[]): number[] {
  const list = blocks.filter((k) => k.text.trim());
  const fit = (k: Block, s: number): TextStyle => {
    const size = k.style.size * s;
    if (!k.oneLine) return { ...k.style, size };
    const natural = sheet.widthOf(k.text.trim(), { ...k.style, size });
    return { ...k.style, size: natural > w ? Math.max(size * 0.5, (size * w) / natural - 0.01) : size };
  };
  const height = (s: number) => list.reduce((n, k, i) => n + (i ? (k.gap ?? 0) * s : 0) + sheet.heightOf(k.text.trim(), fit(k, s), w), 0);
  let s = 1;
  while (s > 0.45 && height(s) > h) s -= 0.03;
  const total = height(s);
  let cy = at === "top" ? y : at === "bottom" ? y + h - total : y + (h - total) / 2;
  return list.map((k, i) => {
    if (i) cy += (k.gap ?? 0) * s;
    const style = fit(k, s);
    cy = sheet.text(page, k.text.trim(), x, cy, w, style);
    return style.size;
  });
}

/** A column of text that runs on to the next page when it's full. */
export class Flow {
  page = 0;
  readonly sheet: Sheet;
  x: number;
  width: number;
  y: number;

  constructor(sheet: Sheet, x: number, width: number, y = sheet.top) {
    this.sheet = sheet;
    this.x = x;
    this.width = width;
    this.y = y;
  }

  /** Moves to the next page if `h` points don't fit on this one. */
  need(h: number) {
    if (this.y + h <= this.sheet.bottom + 0.01 || this.y <= this.sheet.top) return;
    this.page++;
    this.sheet.page(this.page);
    this.y = this.sheet.top;
  }

  /** Blank space, skipped at the top of a page. */
  space(h: number) {
    if (this.y > this.sheet.top) this.y += h;
  }

  text(rich: Rich, style: TextStyle, indent = 0, width = this.width - indent) {
    for (const l of this.sheet.layout(rich, style, width)) {
      this.need(this.sheet.lineHeight(style, l));
      this.y = this.sheet.draw(this.page, [l], this.x + indent, this.y, width, style);
    }
  }

  /** Bulleted text. The bullet stays with its first line. */
  bullet(rich: Rich, style: TextStyle, indent: number, offset = 0) {
    this.need(this.sheet.lineHeight(style));
    this.sheet.text(this.page, "•", this.x + offset + indent * 0.3, this.y, indent, style);
    this.text(rich, style, offset + indent);
  }

  rule(color: string, thickness?: number, dash?: number[]) {
    this.sheet.rule(this.page, this.x, this.y, this.width, color, thickness, dash);
  }
}

export type Built = { bytes: Uint8Array; pages: number; missing: string[] };

export type SheetOptions = {
  family: Family;
  size: [number, number];
  /** Top and bottom margins. */
  top: number;
  bottom: number;
  title: string;
  author?: string;
  /** Runs when each page is created, before anything else is drawn on it. */
  onPage?: (sheet: Sheet, index: number) => void;
  /** Defaults to downloading the fonts; tests pass their own. */
  load?: FontLoader;
};

/** Creates a PDF and lets `draw` fill it. Draws again with a second font if the first lacks a letter. */
export async function buildPdf(o: SheetOptions, draw: (sheet: Sheet) => void | Promise<void>): Promise<Built> {
  const load = o.load ?? loadFamily;
  const run = async (withFallback: boolean) => {
    const doc = await PDFDocument.create();
    doc.registerFontkit(fontkit);
    const faces = async (f: Family): Promise<FaceSet> => {
      const b = await load(f);
      // Ligatures off: some CV software misreads "fi" drawn as one glyph.
      const face = async (bytes: Uint8Array): Promise<Face> => {
        const font = await doc.embedFont(bytes, { subset: true, features: { liga: false, clig: false, dlig: false } });
        return { font, has: new Set(font.getCharacterSet()) };
      };
      return { regular: await face(b.regular), bold: await face(b.bold) };
    };
    const main = await faces(o.family);
    const sheet = new Sheet(doc, main, withFallback ? await faces(o.family === "gentium" ? "lato" : "gentium") : null, o);
    await draw(sheet);
    doc.setTitle(o.title, { showInWindowTitleBar: true });
    if (o.author) doc.setAuthor(o.author);
    doc.setLanguage("en");
    doc.setProducer("devsamtools.com");
    doc.setCreator("devsamtools.com");
    return { sheet, doc };
  };
  let r = await run(false);
  if (r.sheet.wantsFallback) r = await run(true);
  return { bytes: await r.doc.save(), pages: r.sheet.pages.length, missing: [...r.sheet.missing] };
}

export const A4: [number, number] = [595.28, 841.89];
export const LETTER: [number, number] = [612, 792];
export const mm = (n: number) => (n * 72) / 25.4;

/** ("Adé Ọlá", "CV") -> "Ade-Ola-CV" */
export const fileName = (...parts: string[]) =>
  parts
    .map((p) => p.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, ""))
    .filter(Boolean)
    .join("-");
