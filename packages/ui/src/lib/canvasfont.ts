// Fonts for drawing on a canvas. A canvas quietly uses another font for letters its own font lacks,
// so tools keep a list of what each font has, and choose another one for the whole word or line.

/** Files for one weight: latin first, then latin-ext and vietnamese when the font has them. */
export type FontFiles = { family: string; weight?: string; files: [latin: string, more?: string, vietnamese?: string] };

// The same ranges Fontsource uses for its files.
const RANGES = [
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215",
  "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF",
  "U+0300-0301, U+0303, U+0309, U+0323, U+1EA0-1EF1",
];
const added = new Set<string>();

/** Fetches only the files these letters need. A picture drawn before this would use another font. */
export async function loadFont(f: FontFiles, text: string): Promise<void> {
  const weight = f.weight ?? "400", key = `${f.family} ${weight}`;
  if (!added.has(key)) {
    added.add(key);
    f.files.forEach((url, i) => url && document.fonts.add(new FontFace(f.family, `url(${url}) format("woff2")`, { weight, unicodeRange: RANGES[i] })));
  }
  const got = await document.fonts.load(`${weight} 40px "${f.family}"`, `a${text}`).catch(() => null);
  if (!got) throw new Error("A font couldn't be loaded. Check your connection and try again.");
}

/** Reads a list such as "20-7e,a0-17f". */
export function readCoverage(list: string): (code: number) => boolean {
  const spans = list.split(",").map((s) => s.split("-").map((h) => parseInt(h, 16)) as [number, number?]);
  return (code) => spans.some(([a, b = a]) => code >= a && code <= b);
}

/** Characters in the text that a font lacks. Spaces and invisible marks don't count. */
export const lacking = (text: string, has: (code: number) => boolean): string[] => [
  ...new Set([...text.normalize("NFC")].filter((c) => !/[\s\u200B-\u200F\u2060\uFE0E\uFE0F]/.test(c) && !has(c.codePointAt(0)!))),
];
