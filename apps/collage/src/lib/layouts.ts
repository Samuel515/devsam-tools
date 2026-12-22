// Where each photo goes. All sizes are parts of the picture, from 0 to 1.
export type Cell = { x: number; y: number; w: number; h: number };

/** Photos in each row. "|" means the same thing turned on its side, in columns. */
const PLANS: Record<number, string[]> = {
  1: ["1"],
  2: ["2", "1 1"],
  3: ["3", "1 1 1", "1 2", "2 1", "|1 2", "|2 1"],
  4: ["2 2", "1 3", "3 1", "|1 3", "|3 1", "4"],
  5: ["2 3", "3 2", "|2 3", "|3 2", "1 4", "|1 4"],
  6: ["3 3", "2 2 2", "1 2 3", "3 2 1", "|1 2 3", "2 4"],
  7: ["2 3 2", "3 4", "3 1 3", "|2 3 2", "1 3 3", "|1 3 3"],
  8: ["4 4", "2 2 2 2", "3 2 3", "|3 2 3", "2 3 3", "1 3 4"],
  9: ["3 3 3", "4 5", "2 3 4", "|2 3 4", "1 4 4", "|1 4 4"],
};
export const MAX_PHOTOS = 9;

export function layoutsFor(count: number): Cell[][] {
  return (PLANS[count] ?? []).map((plan) => {
    const side = plan.startsWith("|");
    const rows = plan.replace("|", "").split(" ").map(Number);
    // Rows with fewer photos are taller, so one photo on its own gets a bigger share.
    const weight = rows.map((n) => 1 / Math.sqrt(n));
    const total = weight.reduce((a, b) => a + b, 0);
    let y = 0;
    return rows.flatMap((n, r) => {
      const h = weight[r]! / total;
      const cells = Array.from({ length: n }, (_, i) => ({ x: i / n, y, w: 1 / n, h }));
      y += h;
      return side ? cells.map((c) => ({ x: c.y, y: c.x, w: c.h, h: c.w })) : cells;
    });
  });
}

/** A cell in pixels. The gap is the same between photos and around the outside. */
export function cellBox(c: Cell, width: number, height: number, gap: number): Cell {
  const w = width - gap, h = height - gap;
  return { x: gap + c.x * w, y: gap + c.y * h, w: Math.max(1, c.w * w - gap), h: Math.max(1, c.h * h - gap) };
}

/** How a photo sits in its cell. `x` and `y` run from -1 to 1, and 0 is the middle. */
export type View = { zoom: number; x: number; y: number };
export const START_VIEW: View = { zoom: 1, x: 0, y: 0 };
type Size = { width: number; height: number };

/** The part of the photo that shows. It always fills the cell. */
export function visible(photo: Size, cell: { w: number; h: number }, v: View): Cell {
  const k = Math.max(cell.w / photo.width, cell.h / photo.height) * v.zoom;
  const w = Math.min(photo.width, cell.w / k), h = Math.min(photo.height, cell.h / k);
  return { x: ((photo.width - w) / 2) * (1 + v.x), y: ((photo.height - h) / 2) * (1 + v.y), w, h };
}

const limit = (v: number) => Math.min(1, Math.max(-1, v));

/** Moves the photo with the pointer. `dx` and `dy` are in the cell's own pixels. */
export function dragView(photo: Size, cell: { w: number; h: number }, v: View, dx: number, dy: number): View {
  const s = visible(photo, cell, v);
  const spareX = (photo.width - s.w) / 2, spareY = (photo.height - s.h) / 2;
  const k = s.w / cell.w;
  return { ...v, x: spareX > 0.01 ? limit(v.x - (dx * k) / spareX) : v.x, y: spareY > 0.01 ? limit(v.y - (dy * k) / spareY) : v.y };
}
