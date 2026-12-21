// Reads the list of names, with optional extra columns pasted from a spreadsheet.
export type People = { columns: string[]; rows: Record<string, string>[] };

/** Splits CSV or tab-separated text into cells. Handles quoted cells. */
export function cells(text: string, sep: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  const endCell = () => { row.push(cell.trim()); cell = ""; };
  const endRow = () => { endCell(); if (row.some(Boolean)) out.push(row); row = []; };
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell.trim()) { quoted = true; cell = ""; }
    else if (c === sep) endCell();
    else if (c === "\n") endRow();
    else if (c !== "\r") cell += c;
  }
  endRow();
  return out;
}

const key = (s: string) => s.trim().toLowerCase();

/**
 * One name per line, or a table whose first heading is "Name". Without that heading, a line is
 * a name even if it has a comma in it ("Okafor, Ngozi").
 */
export function readPeople(text: string): People {
  const clean = text.replace(/^\uFEFF/, "");
  const first = clean.split("\n").find((l) => l.trim()) ?? "";
  const sep = first.includes("\t") ? "\t" : first.includes(";") && !first.includes(",") ? ";" : ",";
  const table = cells(clean, sep);
  const head = table[0] ?? [];
  if (head.length > 1 && ["name", "full name", "names"].includes(key(head[0]!))) {
    const columns = ["name", ...head.slice(1).map(key)];
    return { columns: columns.filter(Boolean), rows: table.slice(1).filter((r) => r[0]).map((r) => Object.fromEntries(columns.map((c, i) => [c, r[i] ?? ""]).filter(([c]) => c))) };
  }
  const names = clean.split("\n").map((l) => l.replace(/\t.*$/, "").trim().replace(/^"(.*)"$/, "$1")).filter(Boolean);
  if (names.length > 1 && ["name", "full name", "names"].includes(key(names[0]!))) names.shift();
  return { columns: ["name"], rows: names.map((name) => ({ name })) };
}

/** Swaps {name} and other column names for this person's details. */
export const fillIn = (text: string, row: Record<string, string>) => text.replace(/\{([^{}\n]+)\}/g, (all, k: string) => row[key(k)] ?? all);

export const placeholders = (text: string) => [...text.matchAll(/\{([^{}\n]+)\}/g)].map((m) => key(m[1]!));

/** "CERT-007" moved on by 3 is "CERT-010". */
export function numberAt(start: string, by: number): string {
  const m = start.trim().match(/^(.*?)(\d+)(\D*)$/s);
  if (!m) return start.trim();
  return m[1]! + (BigInt(m[2]!) + BigInt(by)).toString().padStart(m[2]!.length, "0") + m[3]!;
}
