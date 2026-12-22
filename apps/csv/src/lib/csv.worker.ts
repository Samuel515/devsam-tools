import { decode } from "@devsam/ui/lib/decode";
import { readCsv, writeCsv } from "./csv";
import { jsonTable, lists, readJson, writeJson } from "./json";
import { Num, recognise, show, toTable, type Table } from "./table";
import { openXlsx, writeXlsx, type Book } from "./xlsx";

export type Format = "csv" | "json" | "xlsx";
export type In = {
  /** Changes when the source does, so it's only read once. */
  key: number;
  source: File | string;
  header: boolean;
  delimiter: string;
  /** Position in the list of sheets, or of lists inside a JSON file. */
  part: number;
  to: Format | "";
  typed: boolean;
  outDelimiter: string;
  bom: boolean;
  indent: boolean;
  name: string;
  /** Above 0 when the file is wanted, and not only the preview. */
  save: number;
};
export type Out = {
  id: number;
  error?: string;
  from?: Format;
  to?: Format;
  delimiter?: string;
  parts?: string[];
  rows?: number;
  columns?: number;
  uneven?: number;
  open?: number;
  head?: string[] | null;
  sample?: { text: string; number: boolean }[][];
  /** The start of the result. `whole` when that's all of it. */
  text?: string;
  whole?: boolean;
  file?: Blob;
};

const scope = self as unknown as { onmessage: (e: MessageEvent<In & { id: number }>) => void; postMessage: (m: Out | "ready") => void };
const PREVIEW_ROWS = 100, PREVIEW_COLUMNS = 40;
/** Text up to this length is sent whole, so it can be copied. */
const COPY = 1_000_000;

type Loaded = { from: "csv"; text: string } | { from: "json"; data: ReturnType<typeof readJson>; paths: string[] } | { from: "xlsx"; book: Book };
let loaded: { key: number; value: Loaded } | undefined;
let read: { id: string; table: Table; delimiter?: string; open?: number } | undefined;

async function load(source: File | string): Promise<Loaded> {
  let text: string, ext = "";
  if (typeof source === "string") text = source;
  else {
    const bytes = new Uint8Array(await source.arrayBuffer());
    ext = /\.([^.]+)$/.exec(source.name)?.[1]?.toLowerCase() ?? "";
    const zip = bytes[0] === 0x50 && bytes[1] === 0x4b, old = bytes[0] === 0xd0 && bytes[1] === 0xcf;
    if (zip || old) return { from: "xlsx", book: openXlsx(bytes) };
    const t = decode(bytes);
    if (t === null) throw new Error("This isn't a CSV, JSON or Excel file.");
    text = t;
  }
  const json = /^(json|jsonl|ndjson)$/.test(ext) || (!/^(csv|tsv)$/.test(ext) && /^\ufeff?\s*[[{]/.test(text));
  if (!json) return { from: "csv", text };
  const data = readJson(text);
  return { from: "json", data, paths: lists(data) };
}

const reason = (e: unknown) => {
  const m = (e as Error).message;
  return e instanceof RangeError || /memory|allocation|string length/i.test(m) ? "This file is too large for this browser to convert." : m || "This file couldn't be read.";
};

async function run(q: In): Promise<Omit<Out, "id">> {
  if (loaded?.key !== q.key) {
    loaded = undefined;
    read = undefined;
    loaded = { key: q.key, value: await load(q.source) };
  }
  const l = loaded.value;
  const parts = l.from === "xlsx" ? l.book.sheets : l.from === "json" ? l.paths : [];
  const part = Math.min(q.part, Math.max(0, parts.length - 1));
  const id = `${part}|${q.header}|${q.delimiter}|${q.typed}`;
  if (read?.id !== id) {
    read = undefined;
    if (l.from === "csv") {
      const r = readCsv(l.text, q.delimiter || undefined);
      const t = toTable(r.rows, q.header);
      read = { id, table: q.typed ? recognise(t) : t, delimiter: r.delimiter, open: r.open };
    } else read = { id, table: l.from === "json" ? jsonTable(l.data, parts[part]!, q.header) : l.book.read(part, q.header) };
  }
  const { table: t, delimiter, open } = read;
  const about = { from: l.from, parts, delimiter, open };
  if (!t.width) return { ...about, error: parts.length > 1 ? "This sheet or list is empty. Choose another one." : "There's no data in this." };
  const same = q.to === l.from && l.from !== "csv";
  const to: Format = q.to && !same ? q.to : l.from === "csv" ? "json" : "csv";

  const write = (table: Table) => (to === "json" ? writeJson(table, q.indent) : writeCsv(table, q.outDelimiter));
  let text: string | undefined, whole = false, file: Blob | undefined, error: string | undefined;
  if (to !== "xlsx") {
    const few = t.rows.length <= 20_000;
    text = write(few ? t : { ...t, rows: t.rows.slice(0, PREVIEW_ROWS) }).join("");
    whole = few && text.length <= COPY;
    if (!whole) text = text.slice(0, 20_000);
    if (q.save) file = new Blob([...(to === "csv" && q.bom ? ["\ufeff"] : []), ...(whole ? [text] : write(t))], { type: to === "json" ? "application/json" : "text/csv;charset=utf-8" });
  } else if (q.save) {
    try {
      file = new Blob([writeXlsx(t, l.from === "xlsx" ? parts[part]! : q.name, l.from !== "csv" || q.typed) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    } catch (e) {
      // The table is still fine, so the other formats have to stay on the page.
      error = reason(e);
    }
  }
  return {
    ...about,
    error,
    to,
    rows: t.rows.length,
    columns: t.width,
    uneven: t.uneven,
    head: t.head?.slice(0, PREVIEW_COLUMNS) ?? null,
    sample: t.rows.slice(0, PREVIEW_ROWS).map((r) => r.slice(0, PREVIEW_COLUMNS).map((c) => ({ text: show(c).slice(0, 200), number: c instanceof Num }))),
    text,
    whole,
    file,
  };
}

// One at a time, so a new question can't change the table while an older one is still using it.
let queue = Promise.resolve();
scope.onmessage = ({ data: { id, ...q } }) => {
  queue = queue.then(async () => {
    try {
      scope.postMessage({ id, ...(await run(q)) });
    } catch (e) {
      scope.postMessage({ id, error: reason(e) });
    }
  });
};
scope.postMessage("ready");
