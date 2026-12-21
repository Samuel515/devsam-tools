// Font loader for tests: reads the fonts from disk instead of downloading them.
import { readFileSync } from "node:fs";
import type { Family, FontLoader } from "../src/lib/pdfdoc.ts";

const files: Record<Family, [string, string]> = {
  carlito: ["Carlito-Regular", "Carlito-Bold"],
  lato: ["Lato-Regular", "Lato-Bold"],
  fira: ["FiraSans-Regular", "FiraSans-SemiBold"],
  gentium: ["Gentium-Regular", "Gentium-Bold"],
};
const read = (n: string) => new Uint8Array(readFileSync(new URL(`../src/fonts/${n}.ttf`, import.meta.url)));
export const diskFonts: FontLoader = async (f) => ({ regular: read(files[f][0]), bold: read(files[f][1]) });

/** The text of each page, in the order it was written. */
export async function pdfText(bytes: Uint8Array): Promise<string[]> {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map((t) => ("str" in t ? t.str + (t.hasEOL ? "\n" : "") : "")).join(""));
  return out;
}
