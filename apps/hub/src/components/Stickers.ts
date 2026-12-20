// Drag-and-throw stickers in the homepage hero. Movement comes from step() in @devsam/ui.
import { step, type Body, type Rect } from "@devsam/ui/lib/stickers";

const sizeNow = () => (innerWidth < 640 ? 56 : 64);

export function startStickers() {
  const SIZE = sizeNow();
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (!hero) return;
  const els = [...hero.querySelectorAll<HTMLElement>("[data-sticker]")].filter((el) => getComputedStyle(el).display !== "none");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const note = hero.querySelector<HTMLElement>("[data-note]");

  let width = hero.clientWidth;
  let height = hero.clientHeight;
  let avoid: Rect[] = [];

  const measure = () => {
    width = hero.clientWidth;
    height = hero.clientHeight;
    const box = hero.getBoundingClientRect();
    avoid = [...hero.querySelectorAll<HTMLElement>("[data-avoid]")].map((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left - 8, y: r.top - box.top - 8, w: r.width + 16, h: r.height + 16 };
    });
  };
  measure();

  const overlaps = (x: number, y: number, rects: Rect[]) =>
    rects.some((a) => x < a.x + a.w && x + SIZE > a.x && y < a.y + a.h && y + SIZE > a.y);

  // Scatter them in the free space around the headline and the drop box.
  const placed: Rect[] = [];
  const bodies: Body[] = els.map((_, i) => {
    let x = 0;
    let y = 0;
    let found = false;
    for (let tries = 0; tries < 400 && !found; tries++) {
      if (tries < 40 && width >= 640) {
        // First try the space beside the headline.
        const band = Math.max(SIZE, Math.min(width * 0.28, (width - 600) / 2));
        x = i % 2 === 0 ? 12 + Math.random() * Math.max(1, band - SIZE) : width - 12 - SIZE - Math.random() * Math.max(1, band - SIZE);
      } else {
        x = 12 + Math.random() * Math.max(1, width - SIZE - 24);
      }
      y = 12 + Math.random() * Math.max(1, height - SIZE - 24);
      // Never on the text or the drop box; other stickers may touch after many tries.
      found = !overlaps(x, y, avoid) && (tries > 300 || !overlaps(x, y, placed));
    }
    placed.push({ x: x - 6, y: y - 6, w: SIZE + 12, h: SIZE + 12 });
    return { x, y, vx: 0, vy: 0, r: (Math.random() - 0.5) * 24, vr: 0, size: SIZE, held: false };
  });

  const paint = () => {
    bodies.forEach((b, i) => {
      const el = els[i]!;
      el.style.setProperty("--x", `${b.x}px`);
      el.style.setProperty("--y", `${b.y}px`);
      el.style.setProperty("--r", `${b.r}deg`);
    });
  };
  paint();

  els.forEach((el, i) => {
    el.classList.add("ready");
    if (!reduced) {
      el.style.animationDelay = `${i * 70}ms`;
      el.classList.add("dropping");
      el.addEventListener("animationend", () => el.classList.remove("dropping"), { once: true });
    }
  });
  if (reduced) return;

  let running = false;
  const loop = () => {
    step(bodies, width, height, avoid);
    paint();
    const moving = bodies.some((b) => b.held || Math.abs(b.vx) > 0.05 || Math.abs(b.vy) > 0.05 || Math.abs(b.vr) > 0.05);
    if (moving) requestAnimationFrame(loop);
    else running = false;
  };
  const wake = () => {
    if (running) return;
    running = true;
    requestAnimationFrame(loop);
  };

  els.forEach((el, i) => {
    const b = bodies[i]!;
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.remove("dropping");
      b.held = true;
      let lastX = e.clientX;
      let lastY = e.clientY;
      let lastT = performance.now();
      const move = (ev: PointerEvent) => {
        const now = performance.now();
        const dt = Math.max(1, now - lastT);
        const dx = ev.clientX - lastX;
        const dy = ev.clientY - lastY;
        b.x = Math.min(Math.max(b.x + dx, 0), width - SIZE);
        b.y = Math.min(Math.max(b.y + dy, 0), height - SIZE);
        b.vx = (dx / dt) * 16;
        b.vy = (dy / dt) * 16;
        b.vr = b.vx * 0.4;
        lastX = ev.clientX;
        lastY = ev.clientY;
        lastT = now;
      };
      const up = () => {
        b.held = false;
        if (performance.now() - lastT > 80) b.vx = b.vy = 0;
        note?.classList.add("gone");
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      wake();
    });
  });

  new ResizeObserver(() => {
    measure();
    for (const b of bodies) {
      b.x = Math.min(b.x, width - SIZE);
      b.y = Math.min(b.y, height - SIZE);
    }
    wake();
  }).observe(hero);
}
