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
