// Movement for the homepage stickers: drift, slow down, bounce off the edges
// and off the areas they must never cover (headline, search, drop box).

export type Body = { x: number; y: number; vx: number; vy: number; r: number; vr: number; size: number; held: boolean };
export type Rect = { x: number; y: number; w: number; h: number };

const FRICTION = 0.985;
const SPIN_DAMPING = 0.97;
const BOUNCE = 0.8;

/** Push a body out of a rect along the shallowest side and reverse that velocity. */
function bounceOut(b: Body, a: Rect) {
  const left = b.x + b.size - a.x;
  const right = a.x + a.w - b.x;
  const top = b.y + b.size - a.y;
  const bottom = a.y + a.h - b.y;
  if (left <= 0 || right <= 0 || top <= 0 || bottom <= 0) return;
  const min = Math.min(left, right, top, bottom);
  if (min === left) { b.x = a.x - b.size; b.vx = -Math.abs(b.vx) * BOUNCE; }
  else if (min === right) { b.x = a.x + a.w; b.vx = Math.abs(b.vx) * BOUNCE; }
  else if (min === top) { b.y = a.y - b.size; b.vy = -Math.abs(b.vy) * BOUNCE; }
  else { b.y = a.y + a.h; b.vy = Math.abs(b.vy) * BOUNCE; }
}

export function step(bodies: Body[], width: number, height: number, avoid: Rect[]): void {
  for (const b of bodies) {
    if (b.held) continue;
    b.x += b.vx;
    b.y += b.vy;
    b.r += b.vr;
    b.vx *= FRICTION;
    b.vy *= FRICTION;
    b.vr *= SPIN_DAMPING;
    for (const a of avoid) bounceOut(b, a);
    if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * BOUNCE; }
    if (b.x > width - b.size) { b.x = width - b.size; b.vx = -Math.abs(b.vx) * BOUNCE; }
    if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy) * BOUNCE; }
    if (b.y > height - b.size) { b.y = height - b.size; b.vy = -Math.abs(b.vy) * BOUNCE; }
  }
}
