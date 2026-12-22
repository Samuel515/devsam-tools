// Works out how a picture is cut into posts.
//
// A profile shows the middle of every post in a 3:4 box. For 4:5 and square posts that hides a strip on
// both sides, so neighbouring posts share those strips. The picture then joins up on the profile, and each
// post still looks complete when it's opened.
export const WIDTH = 1080;
export const SHAPES = {
  "3:4": 1440,
  "4:5": 1350,
  "1:1": 1080,
} as const;
export type Shape = keyof typeof SHAPES;
export type Mode = "profile" | "carousel";

export type Piece = {
  /** In the finished picture's pixels. */
  x: number;
  y: number;
  /** 1 is the one to post first. */
  order: number;
};
export type Cut = {
  width: number;
  height: number;
  pieceHeight: number;
  /** The part of each post that the profile shows, from its left edge. For a carousel it's the whole post. */
  shown: { x: number; w: number };
  /** Row by row, from the top left. */
  pieces: Piece[];
};

export function plan(mode: Mode, shape: Shape, across: number, down: number): Cut {
  const pieceHeight = SHAPES[shape];
  const w = mode === "carousel" ? WIDTH : (pieceHeight * 3) / 4;
  const rows = mode === "carousel" ? 1 : down;
  const count = across * rows;
  const pieces = Array.from({ length: count }, (_, i) => ({
    x: Math.round((i % across) * w),
    y: Math.floor(i / across) * pieceHeight,
    // The newest post goes to the top left of a profile, so the bottom right is posted first.
    order: mode === "carousel" ? i + 1 : count - i,
  }));
  return { width: Math.round((across - 1) * w) + WIDTH, height: rows * pieceHeight, pieceHeight, shown: { x: (WIDTH - w) / 2, w }, pieces };
}
