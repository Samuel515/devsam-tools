/// <reference types="vite/client" />
// Fonts under the SIL Open Font Licence, served from this site.
import { loadFont, type FontFiles } from "@devsam/ui/lib/canvasfont";
import type { FontId, Line } from "./invite";
import vibes400a from "@fontsource/great-vibes/files/great-vibes-latin-400-normal.woff2?url";
import vibes400b from "@fontsource/great-vibes/files/great-vibes-latin-ext-400-normal.woff2?url";
import vibes400c from "@fontsource/great-vibes/files/great-vibes-vietnamese-400-normal.woff2?url";
import dancing400a from "@fontsource/dancing-script/files/dancing-script-latin-400-normal.woff2?url";
import dancing400b from "@fontsource/dancing-script/files/dancing-script-latin-ext-400-normal.woff2?url";
import dancing400c from "@fontsource/dancing-script/files/dancing-script-vietnamese-400-normal.woff2?url";
import pinyon400a from "@fontsource/pinyon-script/files/pinyon-script-latin-400-normal.woff2?url";
import pinyon400b from "@fontsource/pinyon-script/files/pinyon-script-latin-ext-400-normal.woff2?url";
import pinyon400c from "@fontsource/pinyon-script/files/pinyon-script-vietnamese-400-normal.woff2?url";
import garamond600a from "@fontsource/eb-garamond/files/eb-garamond-latin-600-normal.woff2?url";
import garamond600b from "@fontsource/eb-garamond/files/eb-garamond-latin-ext-600-normal.woff2?url";
import garamond600c from "@fontsource/eb-garamond/files/eb-garamond-vietnamese-600-normal.woff2?url";
import garamond700a from "@fontsource/eb-garamond/files/eb-garamond-latin-700-normal.woff2?url";
import garamond700b from "@fontsource/eb-garamond/files/eb-garamond-latin-ext-700-normal.woff2?url";
import garamond700c from "@fontsource/eb-garamond/files/eb-garamond-vietnamese-700-normal.woff2?url";
import playfair400a from "@fontsource/playfair-display/files/playfair-display-latin-400-normal.woff2?url";
import playfair400b from "@fontsource/playfair-display/files/playfair-display-latin-ext-400-normal.woff2?url";
import playfair400c from "@fontsource/playfair-display/files/playfair-display-vietnamese-400-normal.woff2?url";
import montserrat400a from "@fontsource/montserrat/files/montserrat-latin-400-normal.woff2?url";
import montserrat400b from "@fontsource/montserrat/files/montserrat-latin-ext-400-normal.woff2?url";
import montserrat400c from "@fontsource/montserrat/files/montserrat-vietnamese-400-normal.woff2?url";
import montserrat700a from "@fontsource/montserrat/files/montserrat-latin-700-normal.woff2?url";
import montserrat700b from "@fontsource/montserrat/files/montserrat-latin-ext-700-normal.woff2?url";
import montserrat700c from "@fontsource/montserrat/files/montserrat-vietnamese-700-normal.woff2?url";
import baloo400a from "@fontsource/baloo-2/files/baloo-2-latin-400-normal.woff2?url";
import baloo400b from "@fontsource/baloo-2/files/baloo-2-latin-ext-400-normal.woff2?url";
import baloo400c from "@fontsource/baloo-2/files/baloo-2-vietnamese-400-normal.woff2?url";
import baloo700a from "@fontsource/baloo-2/files/baloo-2-latin-700-normal.woff2?url";
import baloo700b from "@fontsource/baloo-2/files/baloo-2-latin-ext-700-normal.woff2?url";
import baloo700c from "@fontsource/baloo-2/files/baloo-2-vietnamese-700-normal.woff2?url";

const files: Record<FontId, FontFiles[]> = {
  "great-vibes": [{ family: "Invite Vibes", weight: "400", files: [vibes400a, vibes400b, vibes400c] }],
  "dancing-script": [{ family: "Invite Dancing", weight: "400", files: [dancing400a, dancing400b, dancing400c] }],
  "pinyon-script": [{ family: "Invite Pinyon", weight: "400", files: [pinyon400a, pinyon400b, pinyon400c] }],
  "eb-garamond": [{ family: "Invite Garamond", weight: "600", files: [garamond600a, garamond600b, garamond600c] }, { family: "Invite Garamond", weight: "700", files: [garamond700a, garamond700b, garamond700c] }],
  "playfair-display": [{ family: "Invite Playfair", weight: "400", files: [playfair400a, playfair400b, playfair400c] }],
  "montserrat": [{ family: "Invite Montserrat", weight: "400", files: [montserrat400a, montserrat400b, montserrat400c] }, { family: "Invite Montserrat", weight: "700", files: [montserrat700a, montserrat700b, montserrat700c] }],
  "baloo-2": [{ family: "Invite Baloo", weight: "400", files: [baloo400a, baloo400b, baloo400c] }, { family: "Invite Baloo", weight: "700", files: [baloo700a, baloo700b, baloo700c] }],
};
export const css = (font: FontId, weight: string, size: number) => `${weight} ${size}px "${files[font][0]!.family}", serif`;

/** Loads every font these lines use, for the letters in them. */
export const loadFor = (uses: Pick<Line, "font" | "weight" | "text">[]) =>
  Promise.all(uses.map((l) => { const all = files[l.font]; return loadFont(all.find((f) => f.weight === l.weight) ?? all[0]!, l.text); }));
