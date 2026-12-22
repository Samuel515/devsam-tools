// Sizes and positions for the framed screenshot. Everything is in the finished picture's pixels.
export type Frame = "none" | "window-light" | "window-dark" | "browser-light" | "browser-dark" | "phone";
export type Ratio = "auto" | "1:1" | "4:5" | "16:9" | "4:3" | "9:16";
export type Box = { x: number; y: number; w: number; h: number };
export type Layout = { width: number; height: number; /** Outside of the frame. */ frame: Box; /** The screenshot itself. */ screen: Box; bar: number; radius: number; unit: number };

/** Large enough for any screen, and small enough for phones to make. */
export const LONGEST = 4096;

const ratios: Record<Exclude<Ratio, "auto">, number> = { "1:1": 1, "4:5": 4 / 5, "16:9": 16 / 9, "4:3": 4 / 3, "9:16": 9 / 16 };

export function layout(shot: { width: number; height: number }, frame: Frame, padding: number, corners: number, ratio: Ratio): Layout {
  const build = (k: number): Layout => {
    const w = shot.width * k, h = shot.height * k;
    // Screenshots from phones and sharp screens have more pixels, so bars and gaps grow with the picture.
    const unit = Math.max(8, Math.min(w, h * 1.6) / 100);
    const bezel = frame === "phone" ? w * 0.045 : 0;
    const bar = frame.startsWith("window") ? unit * 3.6 : frame.startsWith("browser") ? unit * 5 : 0;
    const fw = w + bezel * 2, fh = h + bezel * 2 + bar;
    const pad = (Math.max(fw, fh) * padding) / 100;
    let width = fw + pad * 2, height = fh + pad * 2;
    if (ratio !== "auto") {
      const r = ratios[ratio];
      if (width / height < r) width = height * r;
      else height = width / r;
    }
    const x = (width - fw) / 2, y = (height - fh) / 2;
    return {
      width: Math.round(width),
      height: Math.round(height),
      frame: { x, y, w: fw, h: fh },
      screen: { x: x + bezel, y: y + bezel + bar, w, h },
      bar,
      radius: frame === "phone" ? fw * 0.12 : (Math.min(fw, fh) * corners) / 100,
      unit,
    };
  };
  const full = build(1);
  const longest = Math.max(full.width, full.height);
  if (longest <= LONGEST) return full;
  // Bars have a smallest size, so shrinking once can land slightly over.
  const small = build(LONGEST / longest);
  return Math.max(small.width, small.height) <= LONGEST ? small : build((LONGEST / longest) * (LONGEST / Math.max(small.width, small.height)));
}
