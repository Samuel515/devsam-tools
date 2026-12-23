// Writes references in three styles. Checked against university library guides:
// APA 7: Quinnipiac University and Atlantic Technological University. MLA 9: Connecticut State, Xavier University of
// Louisiana and Northern Colorado. Harvard: Newcastle University's Cite Them Right style sheet.

export type Style = "apa" | "mla" | "harvard";
export type Kind = "book" | "chapter" | "article" | "web" | "news";
/** An organisation has only a `last` name. */
export type Person = { id: string; first: string; last: string; org: boolean };
export type Source = {
  id: string;
  kind: Kind;
  authors: Person[];
  editors: Person[];
  title: string;
  /** The book, journal, website or newspaper it's in. */
  within: string;
  edition: string;
  publisher: string;
  year: string;
  /** 1 to 12, or empty. */
  month: string;
  day: string;
  volume: string;
  issue: string;
  pages: string;
  /** A web address or a DOI. */
  url: string;
  doi: string;
  /** YYYY-MM-DD */
  accessed: string;
};
export type Run = { text: string; italic?: boolean };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const SHORT = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "June", "July", "Aug.", "Sept.", "Oct.", "Nov.", "Dec."];

const tidy = (s: string) => s.trim().replace(/\s+/g, " ");
const it = (text: string): Run => ({ text, italic: true });
/** Adds a full stop unless the text already ends with a mark. */
const stop = (s: string) => (/[.?!…]["”’']?$/.test(s) ? s : `${s}.`);
const list = (names: string[], last: string, comma = false) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")}${comma ? "," : ""} ${last} ${names.at(-1)}`;

/** "Jean-Paul Marie" → "J.-P. M." */
export function initials(first: string, space = " "): string {
  return tidy(first.replace(/\./g, ". "))
    .split(" ")
    .filter((w) => /\p{L}/u.test(w))
    .map((w) => w.split("-").map((p) => p.match(/\p{L}\p{M}*/u)?.[0].toLocaleUpperCase("en") ?? "").filter(Boolean).map((l) => `${l}.`).join("-"))
    .join(space);
}
export const people = (list: Person[]) => list.map((p) => ({ ...p, first: p.org ? "" : tidy(p.first), last: tidy(p.last) })).filter((p) => p.last || p.first).map((p) => (p.last ? p : { ...p, last: p.first, first: "" }));

export function doiLink(doi: string): string {
  const d = doi.trim().replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, "");
  return d ? `https://doi.org/${d}` : "";
}
const address = (s: Source) => doiLink(s.doi) || s.url.trim();
const edition = (s: string) => {
  const n = s.trim().match(/^(\d{1,3})(st|nd|rd|th)?(\s*(ed|edn|edition)\.?)?$/i)?.[1];
  if (!n) return tidy(s).replace(/\s*\b(ed|edn|edition)\.?$/i, "");
  if (Number(n) === 1) return "";
  const k = Number(n) % 100;
  return `${Number(n)}${k > 10 && k < 14 ? "th" : (["th", "st", "nd", "rd"][k % 10] ?? "th")}`;
};
const pages = (s: string) => tidy(s).replace(/^pp?\.\s*/i, "").replace(/\s*[-–—]\s*/g, "–");
const pp = (s: string) => (/[–,]/.test(pages(s)) ? "pp." : "p.") + ` ${pages(s)}`;
const month = (s: Source) => (Number(s.month) >= 1 && Number(s.month) <= 12 ? Number(s.month) - 1 : -1);
const day = (s: Source) => (month(s) >= 0 && /^\d{1,2}$/.test(s.day.trim()) ? String(Number(s.day)) : "");
function accessed(s: Source, months: string[]) {
  const m = s.accessed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}` : "";
}
const inItalics = (s: Source, style: Style) => s.kind === "book" || (s.kind === "web" && style !== "mla");
const same = (a: string, b: string) => tidy(a).toLowerCase() === tidy(b).toLowerCase();

/** Authors to name. In MLA, an organisation that is also the publisher or website isn't named twice, so the title comes first. */
function authorsOf(s: Source, style: Style) {
  const a = people(s.authors);
  return style === "mla" && a.length === 1 && a[0]!.org && (same(a[0]!.last, s.publisher) || (s.kind === "web" && same(a[0]!.last, s.within))) ? [] : a;
}
/** A book can stand under its editors when it has no author. */
const lead = (s: Source, style: Style) => {
  const authors = authorsOf(s, style);
  if (authors.length || s.kind !== "book") return { names: authors, edited: false };
  const editors = people(s.editors);
  return { names: editors, edited: editors.length > 0 };
};

const apaName = (p: Person) => (p.first ? `${p.last}, ${initials(p.first)}` : p.last);
const harvardName = (p: Person) => (p.first ? `${p.last}, ${initials(p.first, "")}` : p.last);
const straight = (p: Person) => tidy(`${p.first} ${p.last}`);
const mlaName = (p: Person) => (p.first ? `${p.last}, ${p.first}` : p.last);

function apaNames(p: Person[]): string {
  const n = p.map(apaName);
  if (n.length > 20) return `${n.slice(0, 19).join(", ")}, . . . ${n.at(-1)}`;
  return list(n, "&", true);
}
const mlaNames = (p: Person[]) => (p.length > 2 ? `${mlaName(p[0]!)}, et al.` : p.length === 2 ? `${mlaName(p[0]!)}, and ${straight(p[1]!)}` : p[0] ? mlaName(p[0]) : "");

/** Glues runs together and drops empty ones. */
function build(...parts: (Run | string | false | "" | undefined)[]): Run[] {
  const out: Run[] = [];
  for (const p of parts) {
    if (!p) continue;
    const r = typeof p === "string" ? { text: p } : p;
    if (!r.text) continue;
    const prev = out.at(-1);
    if (prev && !!prev.italic === !!r.italic) prev.text += r.text;
    else out.push({ ...r });
  }
  const last = out.at(-1);
  if (last) last.text = last.text.trimEnd();
  return out;
}

function apa(s: Source, letter: string): Run[] {
  const { names, edited } = lead(s, "apa");
  const title = tidy(s.title), within = tidy(s.within), link = address(s), year = tidy(s.year), ed = edition(s.edition);
  const dated = s.kind === "web" || s.kind === "news";
  const date = `(${year ? year + letter : `n.d.${letter && `-${letter}`}`}${year && dated && month(s) >= 0 ? `, ${MONTHS[month(s)]}${day(s) && ` ${day(s)}`}` : ""}). `;
  const extra = s.kind === "book" && ed ? ` (${ed} ed.)` : "";
  const name: (Run | string)[] = inItalics(s, "apa") ? (extra ? [it(title), `${extra}. `] : [it(stop(title)), " "]) : [`${stop(title)} `];
  const who = names.length ? `${stop(apaNames(names) + (edited ? ` (Ed${names.length > 1 ? "s" : ""}.)` : ""))} ` : "";
  // With no author, the title moves to the front.
  const start = who ? [who, date, ...name] : [...name, date];
  const by = tidy(s.publisher);
  const publisher = by && !(names.length === 1 && same(names[0]!.last, by)) ? `${stop(by)} ` : "";
  if (s.kind === "book") return build(...start, publisher, link);
  if (s.kind === "chapter") {
    const eds = people(s.editors);
    const inside = [ed && `${ed} ed.`, s.pages.trim() && pp(s.pages)].filter(Boolean).join(", ");
    return build(...start, "In ", eds.length > 0 && `${list(eds.map((p) => tidy(`${initials(p.first)} ${p.last}`)), "&", eds.length > 2)} (Ed${eds.length > 1 ? "s" : ""}.), `, ...(inside ? [it(within), ` (${inside}). `] : [it(stop(within)), " "]), publisher, link);
  }
  if (s.kind === "article") {
    const vol = tidy(s.volume), no = tidy(s.issue), pg = pages(s.pages);
    const rest = `${no && `(${no})`}${pg && `, ${pg}`}`;
    return build(...start, it(vol ? `${within}, ${vol}` : within), vol || !no ? rest : ` ${rest}`, ". ", link);
  }
  if (s.kind === "news") return build(...start, it(within), pages(s.pages) && `, ${pages(s.pages)}`, within && ". ", link);
  return build(...start, within && !(names.length === 1 && same(names[0]!.last, within)) && `${stop(within)} `, link);
}

function mla(s: Source): Run[] {
  const { names, edited } = lead(s, "mla");
  const title = tidy(s.title), within = tidy(s.within);
  const who = names.length ? `${stop(mlaNames(names) + (edited ? `, editor${names.length > 1 ? "s" : ""}` : ""))} ` : "";
  const start: (Run | string)[] = s.kind === "book" ? [who, it(stop(title)), " "] : [who, `“${stop(title)}” `];
  const year = tidy(s.year);
  const date = year && s.kind !== "book" && s.kind !== "chapter" && month(s) >= 0 ? `${day(s) && `${day(s)} `}${SHORT[month(s)]} ${year}` : year;
  const eds = s.kind === "chapter" ? people(s.editors) : [];
  const ed = edition(s.edition);
  const parts = [
    eds.length > 0 && `edited by ${eds.length > 2 ? `${straight(eds[0]!)} et al.` : list(eds.map(straight), "and")}`,
    (s.kind === "book" || s.kind === "chapter") && ed && `${ed} ed.`,
    s.kind === "article" && s.volume.trim() && `vol. ${tidy(s.volume)}`,
    s.kind === "article" && s.issue.trim() && `no. ${tidy(s.issue)}`,
    (s.kind === "book" || s.kind === "chapter") && tidy(s.publisher),
    date,
    s.kind !== "book" && s.kind !== "web" && s.pages.trim() && pp(s.pages),
    address(s),
  ].filter(Boolean) as string[];
  const box = s.kind === "book" ? "" : within;
  const rest = parts.join(", ");
  // In a book's own entry, the edition or publisher follows a full stop.
  const seen = accessed(s, SHORT);
  return build(...start, box && it(box), box && (rest ? ", " : ". "), rest && `${stop(rest)} `, address(s) && seen && `Accessed ${seen}.`);
}

function harvard(s: Source, letter: string): Run[] {
  const { names, edited } = lead(s, "harvard");
  const title = tidy(s.title), within = tidy(s.within), year = tidy(s.year), ed = edition(s.edition);
  const date = `(${year || "no date"}${letter && (year ? letter : ` ${letter}`)}) `;
  const who = names.length ? `${list(names.map(harvardName), "and")}${edited ? ` (ed${names.length > 1 ? "s" : ""}.)` : ""} ` : "";
  const seen = accessed(s, MONTHS);
  const link = address(s) && `Available at: ${address(s)}${!doiLink(s.doi) && seen ? ` (Accessed: ${seen})` : ""}.`;
  const publisher = tidy(s.publisher);
  if (inItalics(s, "harvard")) {
    const start = who ? [who, date, it(stop(title)), " "] : [it(title), ` ${date}`];
    return build(...start, s.kind === "book" && ed && `${ed} edn. `, s.kind === "book" && publisher && !(names.length === 1 && same(names[0]!.last, publisher)) && `${stop(publisher)} `, link);
  }
  const start = who ? `${who}${date}‘${title}’, ` : `‘${title}’ ${date}`;
  if (s.kind === "chapter") {
    const eds = people(s.editors).map((p) => tidy(`${initials(p.first, "")} ${p.last}`));
    const end = [publisher, s.pages.trim() && pp(s.pages)].filter(Boolean).join(", ");
    return build(start, "in ", eds.length > 0 && `${list(eds, "and")} (ed${eds.length > 1 ? "s" : ""}.) `, it(stop(within)), " ", ed && `${ed} edn. `, end && `${stop(end)} `, link);
  }
  const issue = `${tidy(s.volume)}${s.issue.trim() && `(${tidy(s.issue)})`}`;
  const on = month(s) >= 0 ? `${day(s) && `${day(s)} `}${MONTHS[month(s)]}` : "";
  const more = [s.kind === "article" ? issue : on, s.pages.trim() && pp(s.pages)].filter(Boolean).join(", ");
  return build(start, it(within), more && `, ${more}`, ". ", link);
}

export const reference = (s: Source, style: Style, letter = ""): Run[] => (style === "apa" ? apa(s, letter) : style === "mla" ? mla(s) : harvard(s, letter));

/** A title cut down for use in the text: without the subtitle, and four words when it's long. */
function brief(title: string) {
  const main = tidy(title).split(/[:?!]\s/)[0]!.replace(/[.,;:]$/, "");
  const words = main.split(" ");
  return words.length > 6 ? words.slice(0, 4).join(" ") : main;
}

/** The citation for the text: in brackets, and as part of a sentence. */
export function inText(s: Source, style: Style, letter = "", page = ""): { brackets: Run[]; sentence: Run[] } {
  const { names } = lead(s, style);
  const last = names.map((p) => p.last);
  const pg = page.trim();
  const etal = last.length > (style === "harvard" ? 3 : 2);
  const who = (and: string): Run[] => {
    if (!last.length) {
      const t = brief(s.title);
      return [inItalics(s, style) ? it(t) : { text: style === "harvard" ? `‘${t}’` : `“${t}”` }];
    }
    if (etal) return style === "harvard" ? [{ text: `${last[0]} ` }, it("et al.")] : [{ text: `${last[0]} et al.` }];
    return [{ text: list(last, and) }];
  };
  if (style === "mla") return { brackets: build("(", ...who("and"), pg && ` ${pages(pg)}`, ")"), sentence: build(...who("and").map((r) => ({ ...r, text: r.text.replace(/ et al\.$/, " and others") })), pg && ` (${pages(pg)})`) };
  const year = tidy(s.year);
  const when = year ? year + letter : style === "apa" ? `n.d.${letter && `-${letter}`}` : `no date${letter && ` ${letter}`}`;
  const at = pg ? `, ${pp(pg)}` : "";
  // In APA, the comma goes inside the quotation marks.
  const quoted = style === "apa" && !last.length && !inItalics(s, style);
  return {
    brackets: quoted ? build(`(“${brief(s.title)},” ${when}${at})`) : build("(", ...who(style === "apa" ? "&" : "and"), `, ${when}${at})`),
    sentence: build(...who("and"), ` (${when}${at})`),
  };
}

export const plain = (runs: Run[]) => runs.map((r) => r.text).join("");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const html = (runs: Run[]) => runs.map((r) => (r.italic ? `<i>${esc(r.text)}</i>` : esc(r.text))).join("");

const sortKey = (s: Source, style: Style) => {
  const { names } = lead(s, style);
  const title = tidy(s.title).replace(/^(a|an|the)\s+/i, "");
  return { who: names.length ? names.map((p) => `${p.last} ${p.first}`).join(" ") : title, year: tidy(s.year), title };
};

/** Puts sources in order. Works by the same people in the same year get a, b and c. */
export function arrange(sources: Source[], style: Style): { source: Source; letter: string }[] {
  const cmp = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base", numeric: true });
  const keyed = sources.map((source) => ({ source, k: sortKey(source, style), who: plain(inText({ ...source, year: "x" }, style).brackets) + sortKey(source, style).who }));
  // A work with no date comes before the dated ones.
  keyed.sort((a, b) => cmp(a.k.who, b.k.who) || (style === "mla" ? 0 : cmp(a.k.year, b.k.year)) || cmp(a.k.title, b.k.title));
  return keyed.map((x) => {
    const group = style === "mla" || !lead(x.source, style).names.length ? [] : keyed.filter((y) => y.who === x.who && y.k.year === x.k.year);
    return { source: x.source, letter: group.length > 1 ? String.fromCharCode(97 + (group.indexOf(x) % 26)) : "" };
  });
}

/** Details that are missing, in words. */
export function gaps(s: Source): string[] {
  const out: string[] = [];
  if (!people(s.authors).length && !(s.kind === "book" && people(s.editors).length)) out.push("No author. The title is used in its place.");
  if (!s.title.trim()) out.push("Add the title.");
  if (!s.year.trim()) out.push("No year. Look for one at the bottom of the page or in the front of the book.");
  if (!s.within.trim() && s.kind !== "book") out.push(`Add the name of the ${{ chapter: "book", article: "journal", web: "website", news: "newspaper" }[s.kind]}.`);
  if ((s.kind === "book" || s.kind === "chapter") && !s.publisher.trim()) out.push("Add the publisher.");
  if (s.kind === "web" && !address(s)) out.push("Add the web address.");
  if (s.kind === "chapter" && !s.pages.trim()) out.push("Add the pages of the chapter.");
  return out;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const nobody = (): Person => ({ id: uid(), first: "", last: "", org: false });
export const blank = (kind: Kind = "book"): Source => ({ id: uid(), kind, authors: [nobody()], editors: [], title: "", within: "", edition: "", publisher: "", year: "", month: "", day: "", volume: "", issue: "", pages: "", url: "", doi: "", accessed: "" });
export const listTitle: Record<Style, string> = { apa: "References", mla: "Works Cited", harvard: "Reference list" };
