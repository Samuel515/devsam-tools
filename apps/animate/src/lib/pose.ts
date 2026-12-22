// Where the logo is at each moment. Used by both the preview and the saved file, so they always match.
export const EFFECTS = [
  { value: "pop", label: "Pop up" },
  { value: "fade", label: "Fade in" },
  { value: "slide", label: "Slide in" },
  { value: "drop", label: "Drop and bounce" },
  { value: "roll", label: "Roll in" },
  { value: "spin", label: "Spin in" },
  { value: "wipe", label: "Wipe across" },
  { value: "pulse", label: "Pulse" },
  { value: "swing", label: "Swing" },
  { value: "turn", label: "Keep turning" },
] as const;
export type Effect = (typeof EFFECTS)[number]["value"];
export type Side = "left" | "right" | "top" | "bottom";
/** These never arrive or leave. They repeat without a visible join. */
export const isLoop = (e: Effect) => e === "pulse" || e === "swing" || e === "turn";

/** `x` and `y`: 0 is the middle, and 1 or -1 is just outside the picture. `shown` is the part uncovered from the left. */
export type Pose = { x: number; y: number; scale: number; turn: number; alpha: number; shown: number };
const REST: Pose = { x: 0, y: 0, scale: 1, turn: 0, alpha: 1, shown: 1 };

const smooth = (t: number) => 1 - (1 - t) ** 3;
/** Goes a little too far, then settles. */
const spring = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const bounce = (t: number): number => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t - 1.5 / d) ** 2 + 0.75;
  if (t < 2.5 / d) return n * (t - 2.25 / d) ** 2 + 0.9375;
  return n * (t - 2.625 / d) ** 2 + 0.984375;
};

/** `t` runs from 0, before the logo arrives, to 1, when it's at rest. For the looping effects it's one round. */
export function pose(effect: Effect, t: number, from: Side): Pose {
  t = Math.min(1, Math.max(0, t));
  const wave = Math.sin(t * Math.PI * 2);
  const away = { left: [-1, 0], right: [1, 0], top: [0, -1], bottom: [0, 1] }[from];
  switch (effect) {
    case "pop":
      return { ...REST, scale: Math.max(0, spring(t)) };
    case "fade":
      return { ...REST, alpha: t };
    case "slide":
      return { ...REST, x: away[0]! * (1 - smooth(t)), y: away[1]! * (1 - smooth(t)) };
    case "drop":
      return { ...REST, y: bounce(t) - 1 };
    case "roll":
      return { ...REST, x: (from === "right" ? 1 : -1) * (1 - smooth(t)), turn: (from === "right" ? 1 : -1) * (1 - smooth(t)) };
    case "spin":
      return { ...REST, scale: smooth(t), turn: smooth(t) - 1 };
    case "wipe":
      return { ...REST, shown: t };
    case "pulse":
      return { ...REST, scale: 1 + 0.08 * wave };
    case "swing":
      return { ...REST, turn: 0.035 * wave };
    case "turn":
      return { ...REST, turn: t };
  }
}

export type Plan = { effect: Effect; from: Side; /** Seconds. */ move: number; hold: number; leave: boolean };

export const lengthOf = (p: Plan) => (isLoop(p.effect) ? p.move : p.move + p.hold + (p.leave ? p.move : 0));

export function poseAt(p: Plan, seconds: number): Pose {
  if (isLoop(p.effect)) return pose(p.effect, (seconds % p.move) / p.move, p.from);
  if (seconds < p.move) return pose(p.effect, seconds / p.move, p.from);
  if (!p.leave || seconds < p.move + p.hold) return REST;
  return pose(p.effect, 1 - (seconds - p.move - p.hold) / p.move, p.from);
}

export const framesOf = (p: Plan, fps: number) => Math.max(2, Math.round(lengthOf(p) * fps));

/** The logo's size in the picture. It fits both ways at 100%. */
export function logoSize(logo: { width: number; height: number }, width: number, height: number, percent: number) {
  const k = Math.min(width / logo.width, height / logo.height) * (percent / 100);
  return { w: logo.width * k, h: logo.height * k };
}

type Ctx = Pick<CanvasRenderingContext2D, "save" | "restore" | "translate" | "rotate" | "scale" | "drawImage" | "clearRect" | "fillRect" | "globalAlpha" | "fillStyle" | "imageSmoothingQuality">;

export function drawAt(ctx: Ctx, logo: CanvasImageSource & { width: number; height: number }, width: number, height: number, look: { percent: number; background: string | null }, p: Pose) {
  ctx.clearRect(0, 0, width, height);
  if (look.background) {
    ctx.fillStyle = look.background;
    ctx.fillRect(0, 0, width, height);
  }
  if (p.scale <= 0.001 || p.alpha <= 0 || p.shown <= 0) return;
  const { w, h } = logoSize(logo, width, height, look.percent);
  // Turning logos need their corners outside the picture too.
  const reach = p.turn ? Math.hypot(w, h) : 0;
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.globalAlpha = p.alpha;
  ctx.translate(width / 2 + (p.x * (width + Math.max(w, reach))) / 2, height / 2 + (p.y * (height + Math.max(h, reach))) / 2);
  ctx.rotate(p.turn * Math.PI * 2);
  ctx.scale(p.scale, p.scale);
  ctx.drawImage(logo, 0, 0, logo.width * p.shown, logo.height, -w / 2, -h / 2, w * p.shown, h);
  ctx.restore();
}
