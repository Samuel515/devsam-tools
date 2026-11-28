// Everything added on top of a page. Coordinates are in page units at scale 1 (PDF points in the
// page's displayed orientation), origin top-left, so they're independent of zoom.

export type FontKey = "helv" | "times" | "courier";

type Base = { id: string; page: number; x: number; y: number; w: number; h: number };

export type TextItem = Base & { kind: "text"; text: string; size: number; font: FontKey; bold: boolean; color: string };
export type BoxItem = Base & { kind: "whiteout" | "highlight" | "rect" | "ellipse" | "redact"; fill: string | null; stroke: string | null; strokeWidth: number };
/** A line from (x, y) to (x + w, y + h); w and h may be negative. */
export type LineItem = Base & { kind: "line"; stroke: string; strokeWidth: number };
export type ImageItem = Base & { kind: "image" | "signature"; src: string; png: boolean };
export type MarkItem = Base & { kind: "check" | "cross"; stroke: string };

export type Item = TextItem | BoxItem | LineItem | ImageItem | MarkItem;

export type Tool = "select" | "text" | "whiteout" | "highlight" | "rect" | "ellipse" | "line" | "check" | "cross" | "date" | "redact";

export type FieldKind = "text" | "checkbox" | "dropdown" | "radio";

/** A fillable form field widget, positioned like an Item. */
export type Field = {
  key: string; // field name + widget index
  name: string;
  kind: FieldKind;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  multiline?: boolean;
  options?: string[];
  /** For radio widgets: the option this widget selects. */
  onValue?: string;
};

/** Keyed by field name. */
export type FieldValues = Record<string, string | boolean>;

export const FONTS: Record<FontKey, { label: string; css: string; baseline: number }> = {
  // `baseline`: distance from the top of a 1.2 line box to the baseline, as a fraction of the size.
  helv: { label: "Sans", css: "Arial, Helvetica, 'Liberation Sans', sans-serif", baseline: 0.947 },
  times: { label: "Serif", css: "'Times New Roman', Times, 'Liberation Serif', serif", baseline: 0.938 },
  courier: { label: "Mono", css: "'Courier New', Courier, 'Liberation Mono', monospace", baseline: 0.867 },
};

export const LINE_HEIGHT = 1.2;

const measureCtx = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;

/** Box size for a text item, in page units. */
export function measureText(t: Pick<TextItem, "text" | "size" | "font" | "bold">) {
  const lines = t.text.split("\n");
  let w = 0;
  if (measureCtx) {
    measureCtx.font = `${t.bold ? "bold " : ""}${t.size}px ${FONTS[t.font].css}`;
    for (const l of lines) w = Math.max(w, measureCtx.measureText(l || " ").width);
  } else {
    w = Math.max(...lines.map((l) => l.length)) * t.size * 0.55;
  }
  return { w: Math.ceil(w + 2), h: lines.length * t.size * LINE_HEIGHT };
}

export const COLORS = ["#111111", "#1d4ed8", "#dc2626", "#16a34a", "#ffffff"];
export const HIGHLIGHTS = ["#fde047", "#86efac", "#93c5fd", "#f9a8d4"];
