import assert from "node:assert/strict";
import { test } from "node:test";
import { arrange, blank, doiLink, html, initials, inText, plain, reference, type Kind, type Person, type Run, type Source, type Style } from "../src/lib/cite.ts";

const who = (s: string): Person[] => (s ? s.split("; ").map((n) => { const [last, first] = n.split(", "); return { id: n, last: last!, first: first ?? "", org: first === undefined }; }) : []);
const src = (kind: Kind, authors: string, o: Partial<Source> & { eds?: string }): Source => ({ ...blank(kind), authors: who(authors), editors: who(o.eds ?? ""), ...o });
/** Italics shown as _text_. */
const mark = (r: Run[]) => r.map((x) => (x.italic ? `_${x.text}_` : x.text)).join("");
const is = (s: Source, style: Style, want: string) => assert.equal(mark(reference(s, style)), want);

// The expected lines are examples published by the libraries named in cite.ts, with en dashes in page ranges.
test("APA: published examples", () => {
  is(src("book", "Davis, D. E.", { title: "The American chestnut: An environmental history", year: "2021", publisher: "The University of Georgia Press" }), "apa", "Davis, D. E. (2021). _The American chestnut: An environmental history._ The University of Georgia Press.");
  is(src("book", "Hayes, Nóirín", { title: "Early years practice: Getting it right from the start", year: "2024", edition: "2", publisher: "Routledge" }), "apa", "Hayes, N. (2024). _Early years practice: Getting it right from the start_ (2nd ed.). Routledge.");
  is(src("chapter", "Kearney, J.", { title: "Food consumption trends and drivers", within: "Marketing of organic food produce", eds: "Lacal, C. T.", pages: "91-125", year: "2019", publisher: "Delve Publishing" }), "apa", "Kearney, J. (2019). Food consumption trends and drivers. In C. T. Lacal (Ed.), _Marketing of organic food produce_ (pp. 91–125). Delve Publishing.");
  is(src("article", "Collins, P.; Mahon, M.; Murtagh, A.", { title: "Creative industries and the creative economy of the West of Ireland: evidence of sustainable change?", within: "Creative Industries Journal", volume: "11", issue: "1", pages: "70-86", year: "2018" }), "apa", "Collins, P., Mahon, M., & Murtagh, A. (2018). Creative industries and the creative economy of the West of Ireland: evidence of sustainable change? _Creative Industries Journal, 11_(1), 70–86.");
  is(src("news", "Selig, K.; Karlamangla, S.", { title: "What to know about the Park fire, the 4th largest in California history", within: "The New York Times", year: "2024", month: "8", day: "8", url: "https://www.nytimes.com/2024/08/08/us/park-fire-california.html" }), "apa", "Selig, K., & Karlamangla, S. (2024, August 8). What to know about the Park fire, the 4th largest in California history. _The New York Times_. https://www.nytimes.com/2024/08/08/us/park-fire-california.html");
  is(src("news", "Barnes, B.", { title: "Disney details expansions for theme parks and cruises", within: "The New York Times", year: "2024", month: "8", day: "12", pages: "B2" }), "apa", "Barnes, B. (2024, August 12). Disney details expansions for theme parks and cruises. _The New York Times_, B2.");
});
test("APA: more than 20 authors, organisations, no author, no date", () => {
  const many = Array.from({ length: 22 }, (_, i) => `N${String.fromCharCode(97 + i)}, A.`).join("; ");
  const t = plain(reference(src("article", many, { title: "T", within: "J", year: "2020" }), "apa"));
  assert.ok(t.startsWith("Na, A., Nb, A.,") && t.includes("Ns, A., . . . Nv, A. (2020)") && !t.includes("Nt,") && !t.includes("&"));
  assert.ok(plain(reference(src("article", many.split("; ").slice(0, 20).join("; "), { title: "T", within: "J", year: "2020" }), "apa")).includes("Ns, A., & Nt, A. (2020)"));
  is(src("web", "World Health Organization", { title: "Malaria", within: "World Health Organization", url: "https://who.int/x" }), "apa", "World Health Organization. (n.d.). _Malaria._ https://who.int/x");
  is(src("book", "", { title: "A guide", year: "2020", publisher: "Pub" }), "apa", "_A guide._ (2020). Pub.");
  is(src("book", "", { title: "Essays", eds: "Obi, A.; Eze, B.", year: "2020", publisher: "Pub" }), "apa", "Obi, A., & Eze, B. (Eds.). (2020). _Essays._ Pub.");
});
test("MLA: published examples", () => {
  is(src("book", "Madigan, Michael L.", { title: "First Responders Handbook: An Introduction", edition: "2nd ed.", publisher: "CRC Press", year: "2018" }), "mla", "Madigan, Michael L. _First Responders Handbook: An Introduction._ 2nd ed., CRC Press, 2018.");
  is(src("book", "Verdier, Thierry; B, C.; D, E.", { title: "The Organization of Firms in a Global Economy", publisher: "Harvard UP", year: "2008" }), "mla", "Verdier, Thierry, et al. _The Organization of Firms in a Global Economy._ Harvard UP, 2008.");
  is(src("article", "Alonso, Alvaro; Camargo, Julio A.", { title: "Toxicity of Nitrite to Three Species of Freshwater Invertebrates", within: "Environmental Toxicology", volume: "21", issue: "1", year: "2006", month: "2", day: "3", pages: "90-94", doi: "10.1002/tox.20155" }), "mla", "Alonso, Alvaro, and Julio A. Camargo. “Toxicity of Nitrite to Three Species of Freshwater Invertebrates.” _Environmental Toxicology_, vol. 21, no. 1, 3 Feb. 2006, pp. 90–94, https://doi.org/10.1002/tox.20155.");
  is(src("chapter", "Morris, Kimberly", { title: "Shine Brightly, Diamonds", within: "Overworked and Undervalued: Black Women in America", eds: "Davis, Rosalyn; Bowman, Sharon", publisher: "Lexington Books", year: "2023", pages: "1-16" }), "mla", "Morris, Kimberly. “Shine Brightly, Diamonds.” _Overworked and Undervalued: Black Women in America_, edited by Rosalyn Davis and Sharon Bowman, Lexington Books, 2023, pp. 1–16.");
  is(src("news", "Donze, Beth", { title: "Faith in Action Propels 2024 Regina Matrum", within: "Clarion Herald", year: "2024", month: "5", day: "10", url: "https://clarionherald.org/news/x" }), "mla", "Donze, Beth. “Faith in Action Propels 2024 Regina Matrum.” _Clarion Herald_, 10 May 2024, https://clarionherald.org/news/x.");
  is(src("web", "Lundman, Susan", { title: "How to Make Vegetarian Chili", within: "eHow", url: "www.ehow.com/x.html", accessed: "2015-07-06" }), "mla", "Lundman, Susan. “How to Make Vegetarian Chili.” _eHow_, www.ehow.com/x.html. Accessed 6 July 2015.");
  is(src("book", "Modern Language Association of America", { title: "MLA Handbook", edition: "9", publisher: "Modern Language Association of America", year: "2021" }), "mla", "_MLA Handbook._ 9th ed., Modern Language Association of America, 2021.");
});
test("Harvard: published examples", () => {
  is(src("book", "Grix, J.; Watkins, G.", { title: "Information skills: finding and using the right resources", year: "2010", publisher: "Palgrave Macmillan" }), "harvard", "Grix, J. and Watkins, G. (2010) _Information skills: finding and using the right resources._ Palgrave Macmillan.");
  is(src("chapter", "Isenhour, C.", { title: "Sustainable consumption and its discontents", within: "Sustainability: key issues", eds: "Kopnina, H.; Shoreman-Ouimet, E.", publisher: "Routledge", year: "2015", pages: "133-154" }), "harvard", "Isenhour, C. (2015) ‘Sustainable consumption and its discontents’, in H. Kopnina and E. Shoreman-Ouimet (eds.) _Sustainability: key issues._ Routledge, pp. 133–154.");
  is(src("news", "Geddes, L.", { title: "Long Covid has more than 200 symptoms, study finds", within: "The Guardian", year: "2021", month: "7", day: "16", url: "https://www.theguardian.com/x", accessed: "2021-08-03" }), "harvard", "Geddes, L. (2021) ‘Long Covid has more than 200 symptoms, study finds’, _The Guardian_, 16 July. Available at: https://www.theguardian.com/x (Accessed: 3 August 2021).");
  is(src("web", "Magee, A.", { title: "How to keep your eyes healthy and protect your vision?", year: "2023", url: "https://www.bupa.co.uk/x", accessed: "2025-03-26" }), "harvard", "Magee, A. (2023) _How to keep your eyes healthy and protect your vision?_ Available at: https://www.bupa.co.uk/x (Accessed: 26 March 2025).");
  is(src("web", "", { title: "The Salle des États", year: "2021", url: "https://www.louvre.fr/x", accessed: "2021-08-03" }), "harvard", "_The Salle des États_ (2021) Available at: https://www.louvre.fr/x (Accessed: 3 August 2021).");
  is(src("article", "Borden, S. L.; Tew, C.", { title: "The role of journalist", within: "Journal of Mass Media Ethics", volume: "22", issue: "4", pages: "300-314", year: "2007" }), "harvard", "Borden, S.L. and Tew, C. (2007) ‘The role of journalist’, _Journal of Mass Media Ethics_, 22(4), pp. 300–314.");
});
test("in the text", () => {
  const b = (n: string) => src("book", n, { title: "Purple hibiscus: a novel", year: "2011" });
  const t = (s: Source, style: Style, p = "") => mark(inText(s, style, "", p).brackets);
  const one = "Jones, A.", two = `${one}; Henry, B.`, three = `${two}; Obi, C.`, four = `${three}; Eze, D.`;
  assert.deepEqual([one, two, three].map((n) => t(b(n), "apa")), ["(Jones, 2011)", "(Jones & Henry, 2011)", "(Jones et al., 2011)"]);
  assert.deepEqual([one, two, three].map((n) => t(b(n), "mla", "12")), ["(Jones 12)", "(Jones and Henry 12)", "(Jones et al. 12)"]);
  assert.deepEqual([two, three, four].map((n) => t(b(n), "harvard")), ["(Jones and Henry, 2011)", "(Jones, Henry and Obi, 2011)", "(Jones _et al._, 2011)"]);
  assert.equal(t(b(two), "harvard", "1150"), "(Jones and Henry, 2011, p. 1150)");
  assert.equal(t(b(one), "apa", "3-5"), "(Jones, 2011, pp. 3–5)");
  assert.equal(mark(inText(b(two), "apa").sentence), "Jones and Henry (2011)");
  assert.equal(mark(inText(b(three), "mla", "", "7").sentence), "Jones and others (7)");
  assert.equal(t(b(""), "apa"), "(_Purple hibiscus_, 2011)");
  assert.equal(t(src("news", "", { title: "Rain falls", year: "2011" }), "apa"), "(“Rain falls,” 2011)");
  assert.equal(t(src("web", "Obi, A.", { title: "x" }), "apa"), "(Obi, n.d.)");
});
test("the list is in order, with letters for the same authors and year", () => {
  const a = src("book", "Smith, L.", { title: "Who said life would be easy", year: "2001" }), b = src("book", "Smith, L.", { title: "Another life", year: "2001" }), c = src("book", "", { title: "The Bible", year: "1999" }), d = src("book", "Smith, L.", { title: "Z", year: "1990" });
  const r = arrange([a, b, c, d], "harvard");
  assert.deepEqual(r.map((x) => [x.source.title, x.letter]), [["The Bible", ""], ["Z", ""], ["Another life", "a"], ["Who said life would be easy", "b"]]);
  assert.ok(plain(reference(b, "harvard", "a")).startsWith("Smith, L. (2001a)"));
  assert.deepEqual(arrange([a, b], "mla").map((x) => x.letter), ["", ""]);
});
test("small pieces", () => {
  assert.deepEqual([initials("Jean-Paul"), initials("J.R.R."), initials("Ọlá Ṣọlá"), initials("J. R.", "")], ["J.-P.", "J. R. R.", "Ọ. Ṣ.", "J.R."]);
  assert.equal(doiLink("doi: 10.1/ab"), "https://doi.org/10.1/ab");
  assert.equal(doiLink("http://dx.doi.org/10.1/ab"), "https://doi.org/10.1/ab");
  assert.equal(html([{ text: "<b>&", italic: true }]), "<i>&lt;b&gt;&amp;</i>");
  for (const [n, w] of [["3", "3rd"], ["11", "11th"], ["22nd edition", "22nd"], ["Revised edition", "Revised"]]) assert.ok(plain(reference(src("book", "A, B.", { title: "T", edition: n, publisher: "P" }), "harvard")).includes(` ${w} edn. `), n);
  assert.ok(!plain(reference(src("book", "A, B.", { title: "T", edition: "1", publisher: "P" }), "apa")).includes("ed."));
});
