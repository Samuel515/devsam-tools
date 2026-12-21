// Draws certificates: one page for each person.
import type { PDFImage } from "pdf-lib";
import { A4, buildPdf, fileName, inkOn, LETTER, mm, stackText, type Block, type Built, type Family, type FontLoader, type Sheet, type TextStyle } from "@devsam/ui/lib/pdfdoc";
import { fillIn, numberAt, placeholders, readPeople, type People } from "./people.ts";

export type Design = "classic" | "frame" | "bands" | "side" | "minimal";
export type Signer = { name: string; role: string; image: string };

export type Certificate = {
  org: string;
  title: string;
  intro: string;
  body: string;
  date: string;
  /** First certificate number, such as CERT-001. */
  number: string;
  /** PNG or JPG as a data URL. */
  logo: string;
  signers: [Signer, Signer];
  names: string;
  design: Design;
  font: Family;
  accent: string;
  paper: "a4" | "letter";
};

const noOne: Signer = { name: "", role: "", image: "" };
export const emptyCertificate: Certificate = {
  org: "", title: "Certificate of Completion", intro: "This certificate is presented to", body: "", date: "", number: "", logo: "",
  signers: [noOne, noOne], names: "", design: "classic", font: "gentium", accent: "#1f3a5f", paper: "a4",
};
export const sampleCertificate: Certificate = {
  ...emptyCertificate,
  org: "Example Training Centre", body: "for completing the Basic Computer Skills course, held from 3 to 28 November 2026.", date: "28 November 2026", number: "ETC-001",
  signers: [{ name: "Ngozi Example", role: "Course Tutor", image: "" }, { name: "Tunde Sample", role: "Director", image: "" }], names: "Adaeze Bello",
};

export const designs: { id: Design; name: string }[] = [
  { id: "classic", name: "Classic" },
  { id: "frame", name: "Frame" },
  { id: "bands", name: "Bands" },
  { id: "side", name: "Side panel" },
  { id: "minimal", name: "Minimal" },
];

/** Keeps a phone from running out of memory. */
export const MOST = 500;
const GREY = "#555555";
const words = (c: Certificate) => [c.org, c.title, c.intro, c.body, c.date].join("\n");

/** What must be fixed before downloading. */
export function problems(c: Certificate, p: People = readPeople(c.names)): string[] {
  const out: string[] = [];
  if (!p.rows.length) out.push("Add at least one name.");
  if (!c.title.trim()) out.push("Add a title.");
  if (p.rows.length > MOST) out.push(`That's ${p.rows.length} names. Make up to ${MOST} at a time.`);
  const unknown = [...new Set(placeholders(words(c)))].filter((k) => !p.columns.includes(k));
  if (unknown.length && p.rows.length) out.push(`Your list has no column called ${unknown.map((k) => `"${k}"`).join(" or ")}.`);
  return out;
}

/** Worth a look, but not stopping anyone. */
export function warnings(c: Certificate, p: People = readPeople(c.names)): string[] {
  const out: string[] = [];
  const seen = new Set<string>(), twice = new Set<string>();
  for (const r of p.rows) {
    const n = r.name!.toLowerCase().replace(/\s+/g, " ");
    if (seen.has(n)) twice.add(r.name!);
    seen.add(n);
  }
  if (twice.size) out.push(`On the list more than once: ${[...twice].slice(0, 5).join(", ")}${twice.size > 5 ? " and others" : ""}.`);
  const used = placeholders(words(c));
  const gaps = p.rows.filter((r) => used.some((k) => p.columns.includes(k) && !r[k]));
  if (gaps.length) out.push(`Missing a detail: ${gaps.slice(0, 5).map((r) => r.name).join(", ")}${gaps.length > 5 ? " and others" : ""}.`);
  return out;
}

/** Draws pages for the people from `from` up to `to`. `tick` runs now and then, so the page can show progress. */
export function renderCertificates(c: Certificate, from = 0, to = Infinity, load?: FontLoader, tick?: (done: number) => Promise<void>): Promise<Built> {
  const people = readPeople(c.names).rows.slice(from, to);
  const [short, long] = c.paper === "a4" ? A4 : LETTER;
  const title = people.length === 1 ? `${c.title.trim()} - ${people[0]!.name}` : c.title.trim();
  return buildPdf({ family: c.font, size: [long, short], top: 0, bottom: 0, title, author: c.org.trim() || undefined, load }, async (sheet) => {
    const embed = async (url: string) => (url ? (url.startsWith("data:image/png") ? sheet.doc.embedPng(url) : sheet.doc.embedJpg(url)) : null);
    const logo = await embed(c.logo);
    const signs = [await embed(c.signers[0].image), await embed(c.signers[1].image)] as const;
    for (const [i, person] of people.entries()) {
      if (tick && i % 20 === 0) await tick(i);
      sheet.page(i);
      draw(sheet, i, { ...c, org: fillIn(c.org, person), title: fillIn(c.title, person), intro: fillIn(c.intro, person), body: fillIn(c.body, person), date: fillIn(c.date, person) }, person.name!, c.number.trim() ? numberAt(c.number, from + i) : "", logo, signs);
    }
  });
}

function draw(sheet: Sheet, p: number, c: Certificate, name: string, number: string, logo: PDFImage | null, signs: readonly (PDFImage | null)[]) {
  const W = sheet.width, H = sheet.height, a = c.accent;
  const k = c.font === "gentium" ? 1.06 : 1;
  const box = (inset: number, thick: number, color: string) => {
    sheet.rect(p, inset, inset, W - inset * 2, thick, color);
    sheet.rect(p, inset, H - inset - thick, W - inset * 2, thick, color);
    sheet.rect(p, inset, inset, thick, H - inset * 2, color);
    sheet.rect(p, W - inset - thick, inset, thick, H - inset * 2, color);
  };

  let x = mm(28), w = W - mm(56), top = mm(24), bottom = H - mm(22);
  let align: "left" | "center" = "center";
  let logoAt = { x, y: top, w, h: mm(24) };
  let orgHere = true;

  if (c.design === "classic") {
    box(mm(9), 2.4, a);
    box(mm(11.5), 0.7, a);
  } else if (c.design === "frame") {
    const t = mm(9);
    box(0, t, a);
    // Squares in the corners finish the frame.
    for (const cx of [t, W - t - mm(7)]) for (const cy of [t, H - t - mm(7)]) sheet.rect(p, cx, cy, mm(7), mm(7), a);
    top = mm(22);
  } else if (c.design === "bands") {
    sheet.rect(p, 0, 0, W, mm(13), a);
    sheet.rect(p, 0, H - mm(8), W, mm(8), a);
    top = mm(21);
    bottom = H - mm(16);
  } else if (c.design === "side") {
    const side = mm(62);
    sheet.rect(p, 0, 0, side, H, a);
    const on = inkOn(a);
    let y = mm(24);
    if (logo) {
      const f = Math.min((side - mm(24)) / logo.width, mm(34) / logo.height);
      const lw = logo.width * f, lh = logo.height * f;
      sheet.rect(p, (side - lw) / 2 - 6, y - 6, lw + 12, lh + 12, "#ffffff");
      sheet.image(p, logo, (side - lw) / 2, y, lw, lh);
      y += lh + 20;
    }
    stackText(sheet, p, mm(8), side - mm(16), y, H - y - mm(20), "top", [{ text: c.org, style: { size: 15 * k, bold: true, leading: 1.25, color: on, align: "center" } }]);
    x = side + mm(16);
    w = W - x - mm(16);
    top = mm(24);
    align = "left";
    orgHere = false;
  } else {
    sheet.rect(p, (W - mm(30)) / 2, mm(12), mm(30), 2.4, a);
    top = mm(20);
  }

  // Bottom row: signatures and the date.
  const footH = mm(30);
  const cols: ({ kind: "sign"; s: Signer; img: PDFImage | null } | { kind: "date" })[] = [];
  const signer = (i: 0 | 1) => { if (c.signers[i].name.trim() || c.signers[i].role.trim() || signs[i]) cols.push({ kind: "sign", s: c.signers[i], img: signs[i] ?? null }); };
  signer(0);
  if (c.date.trim()) cols.push({ kind: "date" });
  signer(1);
  const row: TextStyle = { size: 11.5 * k, leading: 1.25, color: "#111111", align: "center" };
  if (cols.length) {
    const gap = mm(10), cw = Math.min(mm(70), (w - gap * (cols.length - 1)) / cols.length);
    const total = cw * cols.length + gap * (cols.length - 1);
    // Spread across the page, or centred when there's only one.
    const step = cols.length > 1 ? (w - cw) / (cols.length - 1) : 0;
    const start = cols.length > 1 ? x : align === "center" ? x + (w - total) / 2 : x;
    const lineY = bottom - mm(13);
    cols.forEach((col, i) => {
      const cx = start + i * step;
      sheet.rule(p, cx, lineY, cw, "#777777", 0.7);
      if (col.kind === "date") {
        sheet.fitText(p, c.date.trim(), cx, lineY - 17, cw, { ...row, size: 12.5 * k });
        sheet.text(p, "Date", cx, lineY + 4, cw, { ...row, color: GREY });
      } else {
        if (col.img) sheet.image(p, col.img, cx + cw * 0.1, bottom - footH, cw * 0.8, footH - mm(13) - 2, "center");
        stackText(sheet, p, cx, cw, lineY + 4, bottom - lineY - 4, "top", [{ text: col.s.name, style: { ...row, bold: true }, oneLine: true }, { text: col.s.role, style: { ...row, size: 10.5 * k, color: GREY }, oneLine: true }]);
      }
    });
  }

  const t = (size: number, color: string, o: Partial<TextStyle> = {}): TextStyle => ({ size: size * k, leading: 1.3, color, align, ...o });
  let y = top;
  if (logo && c.design !== "side") {
    logoAt = { x, y, w, h: mm(22) };
    y += sheet.image(p, logo, logoAt.x, logoAt.y, logoAt.w, logoAt.h, "center").height + 8;
  }
  const blocks: Block[] = [
    { text: orgHere ? c.org : "", style: t(18, GREY, { bold: true }) },
    { text: c.title, style: t(44, a, { bold: true, leading: 1.12 }), gap: 10 },
    { text: c.intro, style: t(15.5, GREY), gap: 16 },
    { text: name, style: t(48, "#111111", { bold: true, leading: 1.2 }), gap: 4, oneLine: true },
    { text: c.body, style: t(17, "#333333", { leading: 1.45 }), gap: 10 },
  ];
  const free = (cols.length ? bottom - footH - mm(3) : bottom) - y;
  stackText(sheet, p, x, w, y, free, "middle", blocks);
  if (number) {
    const n: TextStyle = { size: 8.5, color: GREY, align: "right" };
    const ny = c.design === "bands" ? H - mm(14) : c.design === "classic" || c.design === "frame" ? H - mm(17) : H - mm(11);
    sheet.text(p, `No. ${number}`, x, ny, w, n);
  }
}

export const certificateFile = (c: Certificate, name = "") => `${fileName(name, name ? c.title : `${c.org} ${c.title}`) || "certificates"}.pdf`;
