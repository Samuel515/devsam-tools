import { useEffect, useMemo, useRef, useState, type ClipboardEvent } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check, Select } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner, useCopy } from "@devsam/ui/react/ui";
import { useWorker } from "@devsam/ui/react/worker";
import { baseName, downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import type { Format, In, Out } from "../lib/csv.worker";

type Source = { key: number; name: string; data: File | string };
const ACCEPT = ".csv,.tsv,.tab,.txt,.json,.jsonl,.ndjson,.xlsx,.xlsm,.xls";
const BIGGEST = 100_000_000;
/** Longer pasted text isn't put in the text box, because that can freeze the page. */
const EDITABLE = 200_000;
const LABEL: Record<Format, string> = { csv: "CSV", json: "JSON", xlsx: "Excel" };
const SEPARATORS = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Vertical bar" },
];
const SAMPLE = `name,phone,city,balance,active
Ada Obi,08031234567,Lagos,12500.50,true
Tunde Bello,08129876543,"Ikeja, Lagos",830.00,false
Zainab Musa,07055550123,Kano,41200.75,true
`;
const make = () => new Worker(new URL("../lib/csv.worker.ts", import.meta.url), { type: "module" });

export default function CsvConverter() {
  const [source, setSource] = useState<Source>({ key: 0, name: "", data: "" });
  const [problem, setProblem] = useState("");
  const [header, setHeader] = useState(true);
  const [delimiter, setDelimiter] = useState("");
  const [part, setPart] = useState(0);
  const [to, setTo] = useState<Format | "">("");
  const [typed, setTyped] = useState(true);
  const [outDelimiter, setOutDelimiter] = useState(",");
  const [bom, setBom] = useState(true);
  const [indent, setIndent] = useState(true);
  const [save, setSave] = useState(0);
  const { copied, copy } = useCopy();

  const typedIn = typeof source.data === "string" && !source.name;
  const empty = typeof source.data === "string" && !source.data.trim();
  const name = source.name ? baseName(source.name) : "table";
  const input = useMemo<In | null>(
    () => (empty ? null : { key: source.key, source: source.data, header, delimiter, part, to, typed, outDelimiter, bom, indent, name, save }),
    [empty, source, header, delimiter, part, to, typed, outDelimiter, bom, indent, name, save],
  );
  const { done, busy, slow, failed } = useWorker<In, Out>(make, input, 300_000);
  // While a new file is being read, the old one's result shouldn't stay.
  const out = done && done.input.key === source.key ? done.out : null;

  const change = (data: File | string, label: string) => {
    setProblem("");
    setSave(0);
    if (label || source.name) {
      setPart(0);
      setDelimiter("");
      // CSV may have been chosen for an Excel file. For a CSV file, that would change nothing.
      setTo((t) => (t === "csv" ? "" : t));
    }
    setSource((s) => ({ key: s.key + 1, name: label, data }));
  };
  const open = ([f]: File[]) => {
    if (!f) return;
    if (f.size > BIGGEST) return setProblem(`${f.name} is ${formatBytes(f.size)}. The largest file this page converts is 95 MB.`);
    change(f, f.name);
  };
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData("text/plain");
    if (text.length <= EDITABLE) return;
    e.preventDefault();
    change(text, "Pasted text");
  };

  // The finished file arrives with the answer that asked for it, and is only saved once.
  const saved = useRef(0);
  useEffect(() => {
    const failure = slow ? "This took too long, so it was stopped. Try a smaller file." : done?.input.save && !done.out.file ? (done.out.error ?? "The file couldn't be made.") : "";
    if (save && failure) {
      // Asking again without the file keeps the table and the other formats on the page.
      setProblem(failure);
      return setSave(0);
    }
    if (!done?.out.file || done.input.save === saved.current) return;
    saved.current = done.input.save;
    downloadBlob(done.out.file, `${done.input.name}.${done.out.to === "csv" && done.input.outDelimiter === "\t" ? "tsv" : done.out.to}`);
    setSave(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, slow]);
  const next = useRef(0);
  const start = () => {
    setProblem("");
    setSave(++next.current);
  };

  const from = out?.from, target = out?.to;
  const formats = (["csv", "json", "xlsx"] as const).filter((f) => f === "csv" || f !== from);
  const parts = out?.parts ?? [];
  const count = (n: number, one: string, many: string) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
  const error = problem || out?.error || (slow ? "This took too long, so it was stopped. Try a smaller file." : failed ? "The converter couldn't load. Check your connection and reload the page." : "");

  return (
    <div className="space-y-5">
      {typedIn ? (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <div className="min-w-0">
            <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
              <label htmlFor="csv-text" className="font-bold">Paste CSV, JSON or cells from a spreadsheet</label>
              {empty ? (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => change(SAMPLE, "")}>Try an example</button>
              ) : (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => change("", "")}>Clear</button>
              )}
            </div>
            <textarea id="csv-text" className="textarea h-52 resize-y font-mono text-[13px] leading-relaxed whitespace-pre" value={source.data as string} onChange={(e) => change(e.target.value, "")} onPaste={paste} spellCheck={false} autoCapitalize="off" autoCorrect="off" />
          </div>
          <div className="lg:pt-10">
            <Dropzone onFiles={open} accept={ACCEPT} multiple={false} compact title="Or open a file" hint="CSV, TSV, JSON, XLSX" />
          </div>
        </div>
      ) : (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="min-w-0 font-bold break-words">
            {source.name} <span className="font-normal text-subtle">{typeof source.data === "string" ? count(source.data.length, "character", "characters") : formatBytes(source.data.size)}</span>
          </p>
          <button type="button" className="btn btn-sm" onClick={() => change("", "")}>Use another file</button>
        </div>
      )}

      {error && <p className="font-semibold text-danger" role="alert">{error}</p>}
      {busy && !out && <p className="flex items-center gap-2 font-semibold" role="status"><Spinner /> Reading…</p>}

      {from && (
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          {from === "csv" && (
            <Select
              label="Columns are separated by"
              value={delimiter}
              onChange={setDelimiter}
              options={[{ value: "", label: `Automatic${delimiter ? "" : ` (${(SEPARATORS.find((s) => s.value === out?.delimiter)?.label ?? out?.delimiter ?? "").toLowerCase()})`}` }, ...SEPARATORS]}
            />
          )}
          {parts.length > 1 && <Select label={from === "xlsx" ? "Sheet" : "List to use"} value={String(Math.min(part, parts.length - 1))} onChange={(v) => setPart(Number(v))} options={parts.map((p, i) => ({ value: String(i), label: p }))} />}
          <div className="space-y-2 pb-1">
            <Check label="First row has the column names" checked={header} onChange={setHeader} />
            {from === "csv" && <Check label="Recognise numbers, dates and true or false" checked={typed} onChange={setTyped} />}
          </div>
        </div>
      )}

      {out && target && (
        <>
          <section aria-labelledby="table-title">
            <h2 id="table-title" className="mb-2 font-bold">
              {count(out.rows!, "row", "rows")}, {count(out.columns!, "column", "columns")}
            </h2>
            {!!out.open && <p className="mb-2 text-sm font-semibold text-danger">A quotation mark on line {out.open.toLocaleString("en")} is never closed, so everything after it became one value. Check that line.</p>}
            {!!out.uneven && <p className="mb-2 text-sm font-semibold">{count(out.uneven, "row has", "rows have")} a different number of values from the first row. Empty cells were added to fill the gaps.</p>}
            <div className="max-h-80 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev" tabIndex={0} role="region" aria-label="Table preview">
              <table className="w-full text-left text-[13px]">
                {out.head && (
                  <thead className="sticky top-0 bg-sunken">
                    <tr>{out.head.map((h, i) => <th key={i} scope="col" className="border-b-2 border-ink px-3 py-2 whitespace-nowrap">{h || <span className="font-normal text-subtle">Column {i + 1}</span>}</th>)}</tr>
                  </thead>
                )}
                <tbody className="divide-y divide-line">
                  {out.sample!.map((r, i) => (
                    <tr key={i}>{r.map((c, k) => <td key={k} className={`max-w-72 truncate px-3 py-1.5 font-mono ${c.number ? "text-right" : ""}`}>{c.text}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(out.rows! > 100 || out.columns! > 40) && <p className="mt-1 text-xs text-subtle">This shows the first {out.rows! > 100 ? "100 rows" : ""}{out.rows! > 100 && out.columns! > 40 ? " and " : ""}{out.columns! > 40 ? "40 columns" : ""}. The file will have everything.</p>}
          </section>

          <section className="space-y-4 border-t-2 border-ink pt-5" aria-labelledby="result-title">
            <h2 id="result-title" className="sr-only">Result</h2>
            <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
              <div>
                <span className="field-label">Convert to</span>
                <Segmented label="Convert to" value={target} onChange={(f) => { setProblem(""); setTo(f); }} options={formats.map((f) => ({ value: f, label: LABEL[f] }))} />
              </div>
              {target === "csv" && <Select label="Separate columns with" value={outDelimiter} onChange={setOutDelimiter} options={SEPARATORS} />}
              <div className="pb-1">
                {target === "csv" && <Check label="Show accents correctly in Excel" checked={bom} onChange={setBom} />}
                {target === "json" && <Check label="Easy to read" checked={indent} onChange={setIndent} />}
              </div>
            </div>
            {target !== "xlsx" && (
              <div>
                <pre className="max-h-80 overflow-auto rounded-xl border-[2.5px] border-ink bg-elev p-3 font-mono text-[13px] leading-relaxed" tabIndex={0} role="region" aria-label={`${LABEL[target]} result`}>{out.text!.slice(0, 20_000)}</pre>
                {(!out.whole || out.text!.length > 20_000) && <p className="mt-1 text-xs text-subtle">Only the start is shown. {out.whole ? "Copy and download give you everything." : "Download the file to get everything."}</p>}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button type="button" className="btn btn-primary" disabled={busy} onClick={start}>
                {save ? <Spinner /> : <Icon d={icons.download} />} {save ? "Making the file…" : `Download ${LABEL[target]}`}
              </button>
              {target !== "xlsx" && out.whole && (
                <button type="button" className="btn" disabled={busy} onClick={() => void copy(out.text!)}>
                  <Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
