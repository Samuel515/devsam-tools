/// <reference types="vite/client" />
// Anton, a heavy poster typeface under the SIL Open Font Licence. Impact isn't on every phone, so the page brings its own.
import latin from "@fontsource/anton/files/anton-latin-400-normal.woff2?url";
import more from "@fontsource/anton/files/anton-latin-ext-400-normal.woff2?url";
import vietnamese from "@fontsource/anton/files/anton-vietnamese-400-normal.woff2?url";

export const MEME_FONT = "Anton, Impact, 'Arial Black', sans-serif";
export const PLAIN_FONT = "Arial, Helvetica, sans-serif";

let added = false;

/** Fetches only the parts of the font that these letters need. A picture drawn before this would use another font. */
export async function loadMemeFont(text: string): Promise<void> {
  if (!added) {
    added = true;
    const sets: [string, string][] = [
      [latin, "U+0000-00FF, U+2000-206F, U+20AC, U+2122"],
      [more, "U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0"],
      [vietnamese, "U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9"],
    ];
    for (const [url, unicodeRange] of sets) document.fonts.add(new FontFace("Anton", `url(${url}) format("woff2")`, { unicodeRange }));
  }
  await document.fonts.load("40px Anton", text || "A").catch(() => []);
}
