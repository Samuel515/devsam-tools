// Where the watermark goes. Everything is worked out from the photo's size, so one setting suits a mixed batch.
export type Spot = "tl" | "tc" | "tr" | "ml" | "mc" | "mr" | "bl" | "bc" | "br";
export type Mode = "once" | "repeat";

export type Settings = {
  kind: "text" | "logo";
  text: string;
  /** PNG or JPG as a data URL. */
  logo: string;
  font: "sans" | "serif" | "mono";
  colour: string;
  shadow: boolean;
  mode: Mode;
  spot: Spot;
  /** Width as a percentage of the photo's width. */
  size: number;
  opacity: number;
  /** Degrees, anticlockwise. */
  angle: number;
};

export const startSettings: Settings = { kind: "text", text: "", logo: "", font: "sans", colour: "#ffffff", shadow: true, mode: "once", spot: "br", size: 30, opacity: 70, angle: 0 };

export const spots: { id: Spot; name: string }[] = [
  { id: "tl", name: "Top left" }, { id: "tc", name: "Top centre" }, { id: "tr", name: "Top right" },
  { id: "ml", name: "Middle left" }, { id: "mc", name: "Centre" }, { id: "mr", name: "Middle right" },
  { id: "bl", name: "Bottom left" }, { id: "bc", name: "Bottom centre" }, { id: "br", name: "Bottom right" },
];

export type Place = { x: number; y: number };
export type Plan = { width: number; height: number; places: Place[] };

/** Size of a box after turning it. */
export function turned(w: number, h: number, degrees: number) {
  const r = (degrees * Math.PI) / 180;
  const c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  return { width: w * c + h * s, height: w * s + h * c };
}

/**
 * The mark's size and the centre of each copy. `ratio` is the mark's width divided by its height.
 * A single mark always stays inside the photo.
 */
export function plan(photoW: number, photoH: number, ratio: number, s: Pick<Settings, "mode" | "spot" | "size" | "angle">): Plan {
  let width = (photoW * s.size) / 100, height = width / ratio;
  const margin = Math.min(photoW, photoH) * 0.03;
  const box = turned(width, height, s.angle);
  const fit = Math.min(1, (photoW - margin * 2) / box.width, (photoH - margin * 2) / box.height);
  if (s.mode === "once") {
    width *= fit; height *= fit; box.width *= fit; box.height *= fit;
    const [v, h] = s.spot;
    const x = h === "l" ? margin + box.width / 2 : h === "r" ? photoW - margin - box.width / 2 : photoW / 2;
    const y = v === "t" ? margin + box.height / 2 : v === "b" ? photoH - margin - box.height / 2 : photoH / 2;
    return { width, height, places: [{ x, y }] };
  }
  const gap = Math.max(width, height) * 0.35;
  const stepX = box.width + gap, stepY = box.height + gap;
  const places: Place[] = [];
  const cols = Math.ceil(photoW / stepX) + 1, rows = Math.ceil(photoH / stepY) + 1;
  // Every other row is shifted, so a crop can't slip between the columns.
  for (let r = -rows; r <= rows; r++)
    for (let c = -cols; c <= cols; c++) {
      const x = photoW / 2 + (c + (r % 2 ? 0.5 : 0)) * stepX, y = photoH / 2 + r * stepY;
      if (x + box.width / 2 > 0 && x - box.width / 2 < photoW && y + box.height / 2 > 0 && y - box.height / 2 < photoH) places.push({ x, y });
    }
  return { width, height, places };
}

export const problem = (s: Settings) => (s.kind === "text" && !s.text.trim() ? "Type the text to stamp on your photos." : s.kind === "logo" && !s.logo ? "Choose a logo to stamp on your photos." : "");
