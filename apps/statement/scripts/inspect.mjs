// Prints a statement's layout with the private parts masked, for adding support for a bank.
// Usage: node scripts/inspect.mjs <file.pdf> [password]     (or set PDF_PASSWORD)
// Digits become 9 and every word that isn't a known heading becomes x's. Nothing is written or sent.
import { readFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { extractPages } from "../src/lib/extract.ts";
import { parseStatement } from "../src/lib/parse.ts";

const [file, password = process.env.PDF_PASSWORD] = process.argv.slice(2);
const KEEP = new Set(
  "account after amount available balance branch brought by channel cheque closing counterparty cr credit credits currency date debit debits deposit description detail details dr effective forward from id in money narration ngn no number of opening out page paid particulars period post posting ref reference remarks running savings statement status summary time to total trans transaction transactions txn type value wallet withdrawal jan feb mar apr may jun jul aug sep oct nov dec am pm".split(" "),
);
const mask = (s) => s.replace(/\p{L}+/gu, (w) => (KEEP.has(w.toLowerCase()) ? w : "x".repeat(w.length))).replace(/\d/g, "9");

const doc = await getDocument({ data: new Uint8Array(await readFile(file)), password, verbosity: 0 }).promise;
const pages = await extractPages(doc);
const show = [...new Set([0, 1, pages.length - 1])].filter((i) => i >= 0 && i < pages.length);
for (const i of show) {
  console.log(`\n--- page ${i + 1} of ${pages.length}`);
  const lines = new Map();
  for (const t of pages[i]) lines.set(Math.round(t.y), [...(lines.get(Math.round(t.y)) ?? []), t]);
  for (const [y, items] of [...lines].sort((a, b) => a[0] - b[0]).slice(0, 45)) {
    console.log(String(y).padStart(4), items.sort((a, b) => a.x - b.x).map((t) => `[${Math.round(t.x)}-${Math.round(t.x + t.w)}] ${mask(t.text)}`).join("  "));
  }
}
const st = parseStatement(pages);
console.log(`\n--- result: ${st.sections.length} table(s), text: ${st.hasText}`);
for (const s of st.sections) {
  const n = (c) => s.txns.filter((t) => t.check === c).length;
  console.log({ rows: s.txns.length, ok: n("ok"), mismatch: n("mismatch"), unchecked: n("unchecked"), hasBalance: s.hasBalance, newestFirst: s.newestFirst, noDate: s.txns.filter((t) => !t.date).length, noText: s.txns.filter((t) => !t.description).length });
}
