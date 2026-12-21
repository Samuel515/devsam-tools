// Turns a CV into a PDF. Each template is a set of choices in templates.ts.
import { A4, buildPdf, fileName, Flow, inkOn, LETTER, marked, webLink, type Built, type FontLoader, type Run, type TextStyle } from "@devsam/ui/lib/pdfdoc";
import { hasSection, lines, used, type Cv, type SectionKey } from "./model.ts";
import { getTemplate, sectionTitles, sideSections, type TemplateId } from "./templates.ts";

export type Look = {
  template: TemplateId;
  /** Empty means the template's own colour. */
  accent: string;
  paper: "a4" | "letter";
  size: "small" | "normal" | "large" | "one";
  /** Empty means the template's own order. */
  order: SectionKey[];
};

export type CvPdf = Built & { /** Text size relative to normal. */ scale: number; fits: boolean };

const GREY = "#555555";
const MIN_SCALE = 0.8;

export function sectionOrder(look: Look): SectionKey[] {
  const own = getTemplate(look.template).order;
  return look.order.length === own.length && own.every((k) => look.order.includes(k)) ? look.order : own;
}

export async function renderCv(cv: Cv, look: Look, load?: FontLoader): Promise<CvPdf> {
  const scales = { small: 0.92, normal: 1, large: 1.1 };
  if (look.size !== "one") return { ...(await draw(cv, look, scales[look.size], load)), scale: scales[look.size], fits: true };
  // Shrink a little at a time until everything is on one page.
  let last: Built | null = null;
  for (let s = 1; s >= MIN_SCALE - 0.001; s -= 0.04) {
    last = await draw(cv, look, s, load);
    if (last.pages === 1) return { ...last, scale: s, fits: true };
  }
  return { ...last!, scale: MIN_SCALE, fits: false };
}

function draw(cv: Cv, look: Look, k: number, load?: FontLoader): Promise<Built> {
  const t = getTemplate(look.template);
  const accent = look.accent || t.accent;
  const paper = look.paper === "a4" ? A4 : LETTER;
  const pad = 54 * (k < 1 ? k : 1);
  const top = 50 * (k < 1 ? k : 1);
  const side = t.header === "sidebar" ? 186 : 0;
  const onAccent = inkOn(accent);

  // Gentium is drawn larger than the sans fonts at the same size.
  const body: TextStyle = { size: { carlito: 11, lato: 9.6, fira: 9.6, gentium: 10.2 }[t.family] * k, leading: { carlito: 1.28, lato: 1.42, fira: 1.42, gentium: 1.4 }[t.family], color: "#111111" };
  const at = (n: number): TextStyle => ({ ...body, size: body.size * n });
  const name = cv.name.trim();

  return buildPdf(
    {
      family: t.family, size: paper, top, bottom: top, title: name ? `${name} CV` : "CV", author: name || undefined, load,
      onPage: (s, i) => side && s.rect(i, 0, 0, side, paper[1], accent),
    },
    (sheet) => {
      const gap = body.size;
      const order = sectionOrder(look).filter((s) => hasSection(cv, s));

      const links = lines(cv.links);
      const contact: Run[] = [];
      if (cv.location.trim()) contact.push({ text: cv.location.trim() });
      if (cv.phone.trim()) contact.push({ text: cv.phone.trim(), link: `tel:${cv.phone.replace(/[^\d+]/g, "")}` });
      if (cv.email.trim()) contact.push({ text: cv.email.trim(), link: `mailto:${cv.email.trim()}` });
      for (const l of links) contact.push({ text: l.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""), link: webLink(l) });

      /** "a | b | c", breaking between items and never leaving a bar at the end of a line. */
      const contactLines = (width: number, style: TextStyle, bar: string): Run[][] => {
        const out: Run[][] = [];
        for (const c of contact) {
          const row = out.at(-1);
          const next: Run[] = row ? [...row, { text: "  |  ", color: bar }, c] : [c];
          if (row && sheet.widthOf(next, style) <= width) out[out.length - 1] = next;
          else out.push([c]);
        }
        return out;
      };

      let main: Flow;
      if (t.header === "sidebar") {
        main = new Flow(sheet, side + 28, paper[0] - side - 28 - 40);
        main.y = sheet.fitText(0, name || "Your name", main.x, main.y, main.width, { ...at(2.7), bold: true, color: accent, leading: 1.15 });
        if (cv.title.trim()) main.text(cv.title.trim(), { ...at(1.25), color: GREY });
      } else if (t.header === "band") {
        main = new Flow(sheet, pad, paper[0] - pad * 2);
        const small = { ...body, color: onAccent };
        const rows = contactLines(main.width, small, onAccent);
        const nameStyle = { ...at(2.7), bold: true, color: onAccent, leading: 1.15 };
        const h = 24 * k + nameStyle.size * 1.15 + (cv.title.trim() ? at(1.25).size * 1.42 : 0) + rows.length * sheet.lineHeight(small) + 26 * k;
        sheet.rect(0, 0, 0, paper[0], h, accent);
        main.y = 24 * k;
        main.y = sheet.fitText(0, name || "Your name", main.x, main.y, main.width, nameStyle);
        if (cv.title.trim()) main.text(cv.title.trim(), { ...at(1.25), color: onAccent });
        main.y += 3 * k;
        for (const r of rows) main.text(r, small);
        main.y = h + 4 * k;
      } else {
        const align = t.header === "center" ? ("center" as const) : ("left" as const);
        main = new Flow(sheet, pad, paper[0] - pad * 2);
        main.y = sheet.fitText(0, name || "Your name", main.x, main.y, main.width, { ...at(2), bold: true, color: accent, leading: 1.2, align });
        if (cv.title.trim()) main.text(cv.title.trim(), { ...at(1.1), color: GREY, align });
        main.y += 2 * k;
        for (const r of contactLines(main.width, body, "#999999")) main.text(r.map((c) => (c.link?.startsWith("http") || c.link?.startsWith("mailto") ? { ...c, color: accent } : c)), { ...body, align });
      }

      const title = (key: SectionKey) => t.titles?.[key] ?? sectionTitles[key];

      const heading = (f: Flow, text: string, color: string) => {
        f.space(gap * 0.95);
        // Keep a heading with the lines that follow it.
        f.need(body.size * 5);
        if (t.heading === "rule") {
          f.text(text, { ...at(1.12), bold: true, color });
          f.y += 1.5;
          f.rule(mix(color, 0.45), 0.8);
          f.y += gap * 0.45;
        } else if (t.heading === "center") {
          f.text(text.toUpperCase(), { ...at(1), bold: true, color, align: "center" });
          f.y += 1.5;
          f.rule(color, 0.8);
          f.y += gap * 0.45;
        } else if (t.heading === "tab") {
          const h = body.size * 1.7;
          sheet.rect(f.page, f.x, f.y, f.width, h, mix(color, 0.12));
          sheet.rect(f.page, f.x, f.y, 3.5, h, color);
          sheet.text(f.page, text, f.x + 11, f.y + (h - body.size * 1.05 * (body.leading ?? 1.3)) / 2, f.width - 14, { ...at(1.05), bold: true, color });
          f.y += h + gap * 0.45;
        } else {
          f.text(text.toUpperCase(), { ...at(1), bold: true, color });
          f.y += gap * 0.3;
        }
      };

      /** A bold title with its date, then notes and bullets. */
      const entry = (f: Flow, e: { strong: string; rest?: string; link?: string; date: string; notes?: string; points?: string[] }, style: TextStyle, muted: string) => {
        const col = t.dates === "column" ? body.size * 10.5 : 0;
        const run: Run[] = [];
        if (e.strong.trim()) run.push({ text: e.strong.trim(), bold: true, link: e.link });
        if (e.rest?.trim()) run.push({ text: (run.length ? ", " : "") + e.rest.trim() });
        const dateWidth = e.date ? sheet.widthOf(e.date, style) : 0;
        f.need(sheet.lineHeight(style) * (e.points?.length || e.notes ? 2 : 1));
        const page = f.page, y = f.y;
        if (e.date) {
          if (col) sheet.text(page, e.date, f.x, y, col - 8, { ...style, color: muted });
          else sheet.text(page, e.date, f.x, y, f.width, { ...style, color: muted, align: "right" });
        }
        if (run.length) f.text(run, style, col, f.width - col - (col ? 0 : dateWidth ? dateWidth + 14 : 0));
        else if (e.date && !col) f.y += sheet.lineHeight(style);
        if (e.notes?.trim()) f.text(marked(e.notes.trim()), style, col);
        for (const p of e.points ?? []) {
          f.y += 1 * k;
          f.bullet(marked(p), style, body.size * 1.5, col);
        }
        // A long date in its own column can be taller than the text beside it.
        if (col && e.date && f.page === page) f.y = Math.max(f.y, y + sheet.heightOf(e.date, style, col - 8));
        f.y += gap * 0.35;
      };
      const span = (a: string, b: string) => [a.trim(), b.trim()].filter(Boolean).join(" – ");

      const section = (f: Flow, key: SectionKey, style: TextStyle, color: string, muted: string) => {
        if (key === "extra") {
          for (const x of used.extra(cv)) {
            heading(f, x.title.trim(), color);
            const l = lines(x.body);
            if (l.length === 1) f.text(marked(l[0]!), style);
            else for (const p of l) f.bullet(marked(p), style, body.size * 1.5);
          }
          return;
        }
        heading(f, title(key), color);
        const narrow = f !== main;
        switch (key) {
          case "profile":
            for (const p of lines(cv.profile)) f.text(marked(p), style);
            break;
          case "skills":
            for (const s of used.skills(cv)) {
              if (narrow) {
                if (s.label.trim()) f.text(s.label.trim(), { ...style, bold: true });
                f.text(lines(s.items).join(", "), style);
                f.y += gap * 0.4;
              } else f.text([...(s.label.trim() ? [{ text: `${s.label.trim().replace(/:$/, "")}: `, bold: true }] : []), ...marked(lines(s.items).join(", "))], style);
            }
            break;
          case "experience":
            for (const j of used.experience(cv)) entry(f, { strong: j.role, rest: j.org, date: span(j.start, j.end), points: lines(j.points) }, style, muted);
            break;
          case "projects":
            for (const p of used.projects(cv)) {
              const l = lines(p.body);
              const shown = p.link.trim().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
              const lead: Run[] = p.name.trim() ? [{ text: p.name.trim(), bold: true, link: webLink(p.link) }, ...(shown ? [{ text: ` (${shown})`, link: webLink(p.link) }] : []), ...(l.length ? [{ text: ": " }] : [])] : [];
              f.bullet([...lead, ...marked(l.join(" "))], style, body.size * 1.5);
              f.y += 1 * k;
            }
            break;
          case "education":
            for (const e of used.education(cv)) entry(f, { strong: e.award, rest: e.school, date: span(e.start, e.end), notes: lines(e.details).join("\n") }, style, muted);
            break;
          case "certificates":
            for (const c of used.certificates(cv)) {
              if (narrow) {
                f.text(c.name.trim(), { ...style, bold: true });
                const sub = [c.issuer.trim(), c.year.trim()].filter(Boolean).join(", ");
                if (sub) f.text(sub, { ...style, color: muted });
                f.y += gap * 0.4;
              } else entry(f, { strong: c.name, rest: c.issuer, date: c.year.trim() }, style, muted);
            }
            break;
          case "publications": case "awards":
            for (const p of lines(cv[key])) f.bullet(marked(p), style, body.size * 1.5);
            break;
          case "languages":
            f.text(marked(lines(cv.languages).join(", ")), style);
            break;
          case "referees": {
            const list = used.referees(cv);
            if (!list.length) f.text("Available on request.", style);
            for (const r of list) {
              f.need(sheet.lineHeight(style) * 2);
              f.text([{ text: r.name.trim(), bold: true }, ...(r.role.trim() ? [{ text: `, ${r.role.trim()}` }] : [])], style);
              if (r.contact.trim()) f.text(r.contact.trim(), { ...style, color: muted });
              f.y += gap * 0.35;
            }
          }
        }
      };

      // The main column is written first, so software that reads the PDF meets it first.
      for (const key of order) if (!side || !sideSections.includes(key)) section(main, key, body, accent, GREY);
      if (side) {
        const f = new Flow(sheet, 24, side - 44);
        const style = { ...body, size: body.size * 0.95, color: onAccent };
        if (contact.length) {
          heading(f, "Contact", onAccent);
          for (const c of contact) f.text(c, style);
        }
        for (const key of order) if (sideSections.includes(key)) section(f, key, style, onAccent, onAccent);
      }
    },
  );
}

/** Mixes a colour with white. */
function mix(c: string, amount: number): string {
  const n = parseInt(c.slice(1), 16);
  return "#" + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * amount + 255 * (1 - amount)).toString(16).padStart(2, "0")).join("");
}

export const cvFileName = (cv: Cv) => `${fileName(cv.name, "CV")}.pdf`;
