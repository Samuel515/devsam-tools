// A photo inside a frame it always fills, which can be zoomed and dragged.
export type Box = { x: number; y: number; w: number; h: number };
type Size = { width: number; height: number };

/** `x` and `y` run from -1 to 1, and 0 is the middle. */
export type View = { zoom: number; x: number; y: number };
export const START_VIEW: View = { zoom: 1, x: 0, y: 0 };

/** The part of the photo that shows. */
export function visible(photo: Size, cell: { w: number; h: number }, v: View): Box {
  const k = Math.max(cell.w / photo.width, cell.h / photo.height) * v.zoom;
  const w = Math.min(photo.width, cell.w / k), h = Math.min(photo.height, cell.h / k);
  return { x: ((photo.width - w) / 2) * (1 + v.x), y: ((photo.height - h) / 2) * (1 + v.y), w, h };
}

const limit = (v: number) => Math.min(1, Math.max(-1, v));

/** Moves the photo with the pointer. `dx` and `dy` are in the frame's own pixels. */
export function dragView(photo: Size, cell: { w: number; h: number }, v: View, dx: number, dy: number): View {
  const s = visible(photo, cell, v);
  const spareX = (photo.width - s.w) / 2, spareY = (photo.height - s.h) / 2;
  const k = s.w / cell.w;
  return { ...v, x: spareX > 0.01 ? limit(v.x - (dx * k) / spareX) : v.x, y: spareY > 0.01 ? limit(v.y - (dy * k) / spareY) : v.y };
}
