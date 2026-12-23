/// <reference types="vite/client" />
// Handwriting fonts, served from this site. All are under the SIL Open Font Licence, except Homemade Apple (Apache 2.0).
import { loadFont, type FontFiles } from "@devsam/ui/lib/canvasfont";
import { hand, SPARE, type Hand, type HandId } from "./layout";
import caveat400a from "@fontsource/caveat/files/caveat-latin-400-normal.woff2?url";
import caveat400b from "@fontsource/caveat/files/caveat-latin-ext-400-normal.woff2?url";
import mali400a from "@fontsource/mali/files/mali-latin-400-normal.woff2?url";
import mali400b from "@fontsource/mali/files/mali-latin-ext-400-normal.woff2?url";
import mali400c from "@fontsource/mali/files/mali-vietnamese-400-normal.woff2?url";
import patrick400a from "@fontsource/patrick-hand/files/patrick-hand-latin-400-normal.woff2?url";
import patrick400b from "@fontsource/patrick-hand/files/patrick-hand-latin-ext-400-normal.woff2?url";
import patrick400c from "@fontsource/patrick-hand/files/patrick-hand-vietnamese-400-normal.woff2?url";
import apple400a from "@fontsource/homemade-apple/files/homemade-apple-latin-400-normal.woff2?url";
import cedarville400a from "@fontsource/cedarville-cursive/files/cedarville-cursive-latin-400-normal.woff2?url";
import nothing400a from "@fontsource/nothing-you-could-do/files/nothing-you-could-do-latin-400-normal.woff2?url";
import shadows400a from "@fontsource/shadows-into-light/files/shadows-into-light-latin-400-normal.woff2?url";
import shadows400b from "@fontsource/shadows-into-light/files/shadows-into-light-latin-ext-400-normal.woff2?url";
import reenie400a from "@fontsource/reenie-beanie/files/reenie-beanie-latin-400-normal.woff2?url";

const files: Record<HandId, FontFiles[]> = {
  "caveat": [{ family: "Hand Caveat", weight: "400", files: [caveat400a, caveat400b] }],
  "mali": [{ family: "Hand Mali", weight: "400", files: [mali400a, mali400b, mali400c] }],
  "patrick-hand": [{ family: "Hand Patrick", weight: "400", files: [patrick400a, patrick400b, patrick400c] }],
  "homemade-apple": [{ family: "Hand Apple", weight: "400", files: [apple400a] }],
  "cedarville-cursive": [{ family: "Hand Cedarville", weight: "400", files: [cedarville400a] }],
  "nothing-you-could-do": [{ family: "Hand Nothing", weight: "400", files: [nothing400a] }],
  "shadows-into-light": [{ family: "Hand Shadows", weight: "400", files: [shadows400a, shadows400b] }],
  "reenie-beanie": [{ family: "Hand Reenie", weight: "400", files: [reenie400a] }],
};
export const css = (h: Hand, size: number) => `${size}px "${h.family}", cursive`;

/** Loads the chosen hand, and the spare one for words it can't write. */
export const loadHands = (id: string, text: string) => Promise.all([hand(id), SPARE].map((h) => loadFont(files[h.id][0]!, text)));
