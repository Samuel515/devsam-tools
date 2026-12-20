// Grid cells light up under the pointer and ripple out on click, then fade.
import { fills } from "@devsam/ui/palette.ts";

const CELL = 26;
const HOVER = 70;
const CLICK = 170;
const DECAY = 0.955;

export function startPixelGrid() {
  const section = document.querySelector<HTMLElement>("[data-pixels]");
  const canvas = section?.querySelector("canvas");
  if (!section || !canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d")!;
  const colours = Object.values(fills);

  let cols = 0;
  let rows = 0;
  let level = new Float32Array(0);
  let colour = new Uint8Array(0);
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = section.clientWidth * dpr;
    canvas.height = section.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(section.clientWidth / CELL);
    rows = Math.ceil(section.clientHeight / CELL);
    level = new Float32Array(cols * rows);
    colour = new Uint8Array(cols * rows);
  };
  resize();
  new ResizeObserver(resize).observe(section);

  let visible = false;
  let running = false;

  const light = (x: number, y: number, radius: number) => {
    const c0 = Math.max(0, Math.floor((x - radius) / CELL));
    const c1 = Math.min(cols - 1, Math.floor((x + radius) / CELL));
    const r0 = Math.max(0, Math.floor((y - radius) / CELL));
    const r1 = Math.min(rows - 1, Math.floor((y + radius) / CELL));
    for (let r = r0; r <= r1; r++)
      for (let col = c0; col <= c1; col++) {
        const d = Math.hypot(col * CELL + CELL / 2 - x, r * CELL + CELL / 2 - y);
        if (d > radius) continue;
        const v = 1 - d / radius;
        const i = r * cols + col;
        if (v > level[i]!) {
          // Each square picks its own colour when it lights up from dark.
          if (level[i]! < 0.15) colour[i] = Math.floor(Math.random() * colours.length);
          level[i] = v;
        }
      }
    wake();
  };

  const frame = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let any = false;
    for (let i = 0; i < level.length; i++) {
      const v = level[i]!;
      if (v < 0.02) {
        level[i] = 0;
        continue;
      }
      any = true;
      ctx.globalAlpha = v * 0.85;
      ctx.fillStyle = colours[colour[i]! % colours.length]!;
      ctx.fillRect((i % cols) * CELL + 1, Math.floor(i / cols) * CELL + 1, CELL - 1, CELL - 1);
      level[i] = v * DECAY;
    }
    ctx.globalAlpha = 1;
    if (any && visible) requestAnimationFrame(frame);
    else running = false;
  };
  const wake = () => {
    if (running || !visible) return;
    running = true;
    requestAnimationFrame(frame);
  };

  new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting;
    if (visible) wake();
  }).observe(section);

  const at = (e: PointerEvent) => {
    const r = section.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  section.addEventListener("pointermove", (e) => {
    const [x, y] = at(e);
    light(x, y, HOVER);
  });
  section.addEventListener("pointerdown", (e) => {
    const [x, y] = at(e);
    level.fill(0);
    light(x, y, CLICK);
  });
}
