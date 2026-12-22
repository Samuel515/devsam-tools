// Turns JSON into rows and back.
import { names, Num, toTable, type Cell, type Table } from "./table.ts";

type Value = string | boolean | null | Num | Value[] | { [k: string]: Value };
const isObject = (v: unknown): v is { [k: string]: Value } => typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Num);

/** Keeps numbers as they were written. JSON.parse alone would round long ones. */
function parse(text: string): Value {
  return JSON.parse(text, (_, v: unknown, ctx?: { source?: string }) => (typeof v === "number" ? new Num(ctx?.source ?? String(v)) : v)) as Value;
}

export function readJson(text: string): Value {
  text = text.replace(/^\ufeff/, "").trim();
  if (!text) throw new Error("This file is empty.");
  try {
    return parse(text);
  } catch (e) {
    // JSON Lines: one value on each line.
    const lines = text.split(/\r\n|\r|\n/).filter((l) => l.trim());
    if (lines.length > 1) {
      try {
        return lines.map(parse);
      } catch {}
    }
    throw new Error(`This isn't valid JSON. ${(e as Error).message}`);
  }
}

/** The lists in the data that could be a table, as paths such as "data.items". "" is the whole file. */
export function lists(v: Value): string[] {
  if (!isObject(v)) return [""];
  const out: { path: string; size: number }[] = [];
  const look = (o: { [k: string]: Value }, before: string, depth: number) => {
    for (const [k, x] of Object.entries(o)) {
      const path = before + k;
      if (Array.isArray(x) && x.some((y) => isObject(y) || Array.isArray(y))) out.push({ path, size: x.length });
      else if (isObject(x) && depth < 4) look(x, `${path}.`, depth + 1);
    }
  };
  look(v, "", 0);
  return out.length ? out.sort((a, b) => b.size - a.size).map((x) => x.path) : [""];
}

function at(v: Value, path: string): Value {
  if (!path || !isObject(v)) return v;
  let found: Value | undefined;
  const look = (o: { [k: string]: Value }, before: string, depth: number) => {
    for (const [k, x] of Object.entries(o)) {
      if (before + k === path && Array.isArray(x)) found ??= x;
      else if (isObject(x) && depth < 4) look(x, `${before + k}.`, depth + 1);
    }
  };
  look(v, "", 0);
  return found ?? v;
}

/** Writes a value back as JSON, with numbers unchanged. */
const text = (v: Value): string =>
  v instanceof Num ? v.raw : Array.isArray(v) ? `[${v.map(text).join(",")}]` : isObject(v) ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}:${text(x)}`).join(",")}}` : JSON.stringify(v);

const cell = (v: Value): Cell => (Array.isArray(v) || isObject(v) ? text(v) : v);

/** Objects inside a row become columns such as "address.city". Lists inside a row stay as JSON text. */
function flatten(o: { [k: string]: Value }, before: string, to: Map<string, Cell>, depth = 0) {
  for (const [k, v] of Object.entries(o)) {
    if (isObject(v) && depth < 8 && Object.keys(v).length) flatten(v, `${before}${k}.`, to, depth + 1);
    else to.set(before + k, cell(v));
  }
}

export function jsonTable(data: Value, path: string, header: boolean): Table {
  const v = at(data, path);
  const list = Array.isArray(v) ? v : [v];
  // A list of lists is already a grid.
  if (list.length && list.every(Array.isArray)) return toTable((list as Value[][]).map((r) => r.map(cell)), header);
  const columns = new Map<string, number>();
  const maps = list.map((x) => {
    const m = new Map<string, Cell>();
    if (isObject(x)) flatten(x, "", m);
    else m.set("value", cell(x));
    for (const k of m.keys()) if (!columns.has(k)) columns.set(k, columns.size);
    return m;
  });
  const head = [...columns.keys()];
  return { head, rows: maps.map((m) => head.map((k) => m.get(k) ?? null)), width: head.length, uneven: 0 };
}

const NUMBER = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/;
const value = (c: Cell) => (c instanceof Num ? (NUMBER.test(c.raw) ? c.raw : JSON.stringify(c.raw)) : JSON.stringify(c));

/** Objects when there are column names, and lists when there aren't. In pieces, like writeCsv. */
export function writeJson(t: Table, indent: boolean): string[] {
  const nl = indent ? "\n" : "", tab = indent ? "  " : "", sp = indent ? " " : "";
  const keys = t.head && names(t.head).map((k) => JSON.stringify(k));
  const line = (r: Cell[]) =>
    keys ? `${tab}{${nl}${r.map((c, i) => `${tab}${tab}${keys[i]}:${sp}${value(c)}`).join(`,${nl}`)}${nl}${tab}}` : `${tab}[${r.map(value).join(`,${sp}`)}]`;
  if (!t.rows.length) return ["[]\n"];
  const parts = [`[${nl}`];
  for (let i = 0; i < t.rows.length; i += 5000) parts.push((i ? `,${nl}` : "") + t.rows.slice(i, i + 5000).map(line).join(`,${nl}`));
  parts.push(`${nl}]\n`);
  return parts;
}
