// Draws the framed screenshot at any size, so the preview and the download match.
import type { Frame, Layout } from "./layout";

export type Look = { frame: Frame; /** One colour, two for a blend, or none for clear. */ background: string[]; shadow: number; address: string };

type Ctx = CanvasRenderingContext2D;
const rounded = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, r));
};

export function drawShot(ctx: Ctx, shot: HTMLCanvasElement, l: Layout, look: Look, scale = 1) {
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, l.width, l.height);
  const [one, two] = look.background;
  if (one) {
    if (two) {
      const g = ctx.createLinearGradient(0, 0, l.width, l.height);
      g.addColorStop(0, one);
      g.addColorStop(1, two);
      ctx.fillStyle = g;
    } else ctx.fillStyle = one;
    ctx.fillRect(0, 0, l.width, l.height);
  }
  const { frame: f, screen: s, unit, bar } = l;
  const dark = look.frame.endsWith("dark") || look.frame === "phone";

  if (look.shadow) {
    ctx.save();
    // Shadows ignore the canvas scale, so it's applied here.
    ctx.shadowColor = `rgb(0 0 0 / ${0.2 + look.shadow / 400})`;
    ctx.shadowBlur = (unit * look.shadow * scale) / 12;
    ctx.shadowOffsetY = (unit * look.shadow * scale) / 30;
    ctx.fillStyle = dark ? "#1b1b1d" : "#ffffff";
    rounded(ctx, f.x, f.y, f.w, f.h, l.radius);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  rounded(ctx, f.x, f.y, f.w, f.h, l.radius);
  ctx.clip();
  if (look.frame !== "none") {
    ctx.fillStyle = look.frame === "phone" ? "#141416" : dark ? "#2a2a2e" : "#ececef";
    ctx.fillRect(f.x, f.y, f.w, f.h);
  }
  if (bar) {
    const mid = f.y + bar / 2, r = unit * 0.62;
    // On very round corners the dots move in, so they aren't cut off.
    const from = f.x + Math.max(unit * 2, l.radius * 0.45);
    ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(from + i * unit * 2, mid, r, 0, Math.PI * 2);
      ctx.fill();
    });
    if (look.frame.startsWith("browser")) {
      const h = unit * 2.9, w = Math.min(f.w * 0.56, f.w - (from - f.x + unit * 7) * 2), x = f.x + (f.w - w) / 2;
      ctx.fillStyle = dark ? "#1b1b1d" : "#ffffff";
      rounded(ctx, x, mid - h / 2, w, h, h / 2);
      ctx.fill();
      if (look.address.trim()) {
        ctx.save();
        rounded(ctx, x, mid - h / 2, w, h, h / 2);
        ctx.clip();
        ctx.fillStyle = dark ? "#d5d5da" : "#3b3b40";
        ctx.font = `${unit * 1.45}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        let t = look.address.trim();
        const room = w - h;
        if (ctx.measureText(t).width > room) {
          while (t && ctx.measureText(`${t}…`).width > room) t = t.slice(0, -1);
          t += "…";
        }
        ctx.fillText(t, x + w / 2, mid + unit * 0.08);
        ctx.restore();
      }
    }
  }
  if (look.frame === "phone") {
    rounded(ctx, s.x, s.y, s.w, s.h, l.radius - (s.x - f.x));
    ctx.clip();
  }
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(shot, s.x, s.y, s.w, s.h);
  ctx.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
