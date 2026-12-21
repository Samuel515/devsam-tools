// Writes the letterhead as a Word file. A .docx is a ZIP of XML files.
// The design sits in the page header and footer, so it repeats on every page and typing can't move it.
import { strToU8, zipSync } from "fflate";
import { A4, inkOn, LETTER, mm } from "@devsam/ui/lib/pdfdoc";
import { BODY, boldRuns, contacts, fonts, M, paragraphs, type Letterhead } from "./letterhead.ts";

/** Word measures in twentieths of a point, and pictures in EMUs. */
const tw = (pt: number) => Math.round(pt * 20);
const emu = (pt: number) => Math.round(pt * 12700);
/** Escapes text for XML and drops control characters that Word refuses. */
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

export type Picture = { bytes: Uint8Array; ext: "png" | "jpeg"; width: number; height: number };

/** Reads a PNG or JPG data URL and its size in pixels. */
export function picture(dataUrl: string): Picture | null {
  const m = dataUrl.match(/^data:image\/(png|jpe?g);base64,(.+)$/s);
  if (!m) return null;
  const bytes = Uint8Array.from(atob(m[2]!), (c) => c.charCodeAt(0));
  const v = new DataView(bytes.buffer);
  if (m[1] === "png") return { bytes, ext: "png", width: v.getUint32(16), height: v.getUint32(20) };
  for (let i = 2; i + 9 < bytes.length; ) {
    if (bytes[i] !== 0xff) return null;
    const mark = bytes[i + 1]!;
    // The frame header holds the size. C4, C8 and CC are other segments.
    if (mark >= 0xc0 && mark <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(mark)) return { bytes, ext: "jpeg", height: v.getUint16(i + 5), width: v.getUint16(i + 7) };
    i += 2 + v.getUint16(i + 2);
  }
  return null;
}

type RunStyle = { size?: number; color?: string; bold?: boolean };
const run = (text: string, s: RunStyle = {}) =>
  `<w:r><w:rPr>${s.bold ? "<w:b/>" : ""}${s.color ? `<w:color w:val="${s.color.slice(1)}"/>` : ""}${s.size ? `<w:sz w:val="${Math.round(s.size * 2)}"/><w:szCs w:val="${Math.round(s.size * 2)}"/>` : ""}</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
type ParaStyle = { align?: "left" | "center" | "right"; before?: number; after?: number; border?: { side: "top" | "bottom"; color: string; size: number; space: number } };
const para = (inner: string, s: ParaStyle = {}) =>
  `<w:p><w:pPr>${s.border ? `<w:pBdr><w:${s.border.side} w:val="single" w:sz="${Math.round(s.border.size * 8)}" w:space="${s.border.space}" w:color="${s.border.color.slice(1)}"/></w:pBdr>` : ""}<w:spacing w:before="${tw(s.before ?? 0)}" w:after="${tw(s.after ?? 0)}" w:line="240" w:lineRule="auto"/><w:jc w:val="${s.align ?? "left"}"/></w:pPr>${inner}</w:p>`;

/** Moves paragraphs in from the left. Word shifts a whole table when its first cell has a wide margin, so that isn't used. */
const indent = (xml: string, by: number) => (by ? xml.replace(/<w:jc /g, `<w:ind w:left="${tw(by)}"/><w:jc `) : xml);

const image = (w: number, h: number, alt: string) =>
  `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${emu(w)}" cy="${emu(h)}"/><wp:docPr id="1" name="Logo" descr="${esc(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="Logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;

function headerXml(l: Letterhead, pic: Picture | null, pageW: number): string {
  const w = pageW - M.side * 2;
  const band = l.layout === "band";
  const on = band ? inkOn(l.accent) : l.accent;
  const soft = band ? on : "#555555";
  const f = pic ? Math.min((w * 0.35) / pic.width, M.logo / pic.height) : 0;
  const lw = pic ? pic.width * f : 0, lh = pic ? pic.height * f : 0;
  const logo = pic ? image(lw, lh, l.company.trim() || "Logo") : "";
  const info = contacts(l);
  const line = (t: string, s: RunStyle, p: ParaStyle = {}) => (t.trim() ? para(run(t.trim(), s), p) : "");
  const nameS: RunStyle = { size: 18, bold: true, color: on }, small: RunStyle = { size: 9, color: soft };
  const rule: ParaStyle = { border: { side: "bottom", color: l.accent, size: 1.25, space: 6 } };

  if (l.layout === "centred") {
    const c = { align: "center" as const };
    return (logo ? para(logo, { ...c, after: 6 }) : "") + line(l.company, nameS, c) + line(l.tagline, small, c) + line(info.join("  |  "), small, { ...c, before: 2 }) + para("", rule) + para("");
  }

  const split = l.layout !== "left";
  const words = line(l.company, nameS) + line(l.tagline, small) + (split ? "" : line(info.join("  |  "), small, { before: 2 }));
  const right = split && info.length ? info.map((t) => line(t, small, { align: "right" })).join("") : "";
  const pad = band ? M.side : 0;
  const cols: { w: number; xml: string; left?: number; right?: number }[] = [];
  const logoW = logo ? lw + 14 : 0, rightW = right ? w * 0.38 : 0;
  if (logo) cols.push({ w: logoW + pad, xml: para(logo), left: pad });
  cols.push({ w: w - logoW - rightW + (logo ? 0 : pad) + (right ? 0 : pad), xml: words || para(""), left: logo ? 0 : pad, right: right ? 12 : pad });
  if (right) cols.push({ w: rightW + pad, xml: right, right: pad });
  const total = cols.reduce((n, c) => n + c.w, 0);
  const cell = (c: (typeof cols)[number]) =>
    `<w:tc><w:tcPr><w:tcW w:w="${tw(c.w)}" w:type="dxa"/>${band ? `<w:shd w:val="clear" w:color="auto" w:fill="${l.accent.slice(1)}"/>` : ""}<w:tcMar><w:top w:w="${band ? tw(M.head) : 0}" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="${band ? tw(mm(7)) : 0}" w:type="dxa"/><w:right w:w="${tw(c.right ?? 0)}" w:type="dxa"/></w:tcMar></w:tcPr>${indent(c.xml, c.left ?? 0)}</w:tc>`;
  const table = `<w:tbl><w:tblPr><w:tblW w:w="${tw(total)}" w:type="dxa"/><w:tblInd w:w="${band ? -tw(M.side) : 0}" w:type="dxa"/>${band ? `<w:tblBorders><w:insideV w:val="single" w:sz="4" w:space="0" w:color="${l.accent.slice(1)}"/></w:tblBorders>` : ""}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${cols.map((c) => `<w:gridCol w:w="${tw(c.w)}"/>`).join("")}</w:tblGrid><w:tr>${cols.map(cell).join("")}</w:tr></w:tbl>`;
  // Word needs a paragraph after a table. The empty one keeps the letter clear of the line.
  return table + (band ? "" : para("", rule)) + para("");
}

export function renderDocx(l: Letterhead): Uint8Array {
  const [pageW, pageH] = l.paper === "a4" ? A4 : LETTER;
  const pic = l.logo ? picture(l.logo) : null;
  const head = headerXml(l, pic, pageW);
  const footer = l.footer.trim()
    ? l.footer.trim().split("\n").map((t, i) => para(run(t, { size: 8, color: "#555555" }), { align: "center", ...(i ? {} : { border: { side: "top" as const, color: "#bbbbbb", size: 0.5, space: 5 } }) })).join("")
    : para("");
  const text = paragraphs(l.letter);
  const body = (text.length ? text : [""]).map((p) => `<w:p>${boldRuns(p).map((r) => run(r.text, { bold: r.bold })).join("")}</w:p>`).join("");
  const font = esc(fonts[l.font].word);
  const type = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const part = "application/vnd.openxmlformats-officedocument.wordprocessingml";

  const files: Record<string, string | Uint8Array> = {
    "[Content_Types].xml": `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="${part}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${part}.styles+xml"/><Override PartName="/word/settings.xml" ContentType="${part}.settings+xml"/><Override PartName="/word/header1.xml" ContentType="${part}.header+xml"/><Override PartName="/word/footer1.xml" ContentType="${part}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
    "_rels/.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${type}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    "docProps/core.xml": `${XML}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(`${l.company.trim()} letterhead`.trim())}</dc:title><dc:creator>${esc(l.company.trim())}</dc:creator></cp:coreProperties>`,
    "word/_rels/document.xml.rels": `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${type}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${type}/header" Target="header1.xml"/><Relationship Id="rId3" Type="${type}/footer" Target="footer1.xml"/><Relationship Id="rId4" Type="${type}/settings" Target="settings.xml"/></Relationships>`,
    "word/styles.xml": `${XML}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/><w:sz w:val="${BODY * 2}"/><w:szCs w:val="${BODY * 2}"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="288" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
    // Without this, Word opens the file in its compatibility mode.
    "word/settings.xml": `${XML}<w:settings ${NS}><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`,
    "word/header1.xml": `${XML}<w:hdr ${NS}>${head}</w:hdr>`,
    "word/footer1.xml": `${XML}<w:ftr ${NS}>${footer}</w:ftr>`,
    // Word pushes the text down by itself when the header is taller than the top margin.
    "word/document.xml": `${XML}<w:document ${NS}><w:body>${body}<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="${tw(pageW)}" w:h="${tw(pageH)}"/><w:pgMar w:top="${tw(mm(40))}" w:right="${tw(M.side)}" w:bottom="${tw(mm(25))}" w:left="${tw(M.side)}" w:header="${l.layout === "band" ? 0 : tw(M.head)}" w:footer="${tw(M.foot)}" w:gutter="0"/></w:sectPr></w:body></w:document>`,
  };
  if (pic) {
    files["word/_rels/header1.xml.rels"] = `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${type}/image" Target="media/logo.${pic.ext}"/></Relationships>`;
    files[`word/media/logo.${pic.ext}`] = pic.bytes;
  }
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? strToU8(v) : v])));
}

export const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
