import { useEffect, useState } from "react";
import { PdfThumb } from "@devsam/ui/react/PdfThumb";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { baseName, downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import { build, parseRanges } from "../../lib/ops";
import { ErrorNote, FileBar, pdfBlob, PdfDrop, savePdf, usePdf } from "./common";

/** "1, 3-5" from a set of 0-based indices. */
function toRanges(sel: Set<number>) {
  const s = [...sel].sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j + 1 < s.length && s[j + 1] === s[j]! + 1) j++;
    out.push(j > i ? `${s[i]! + 1}-${s[j]! + 1}` : `${s[i]! + 1}`);
    i = j;
  }
  return out.join(", ");
}

export default function PagePicker({ action }: { action: "remove" | "extract" }) {
  const { loaded, error, busy, open, reset } = usePdf();
  const [sel, setSel] = useState<Set<number>>(new Set());
  const [ranges, setRanges] = useState("");
  const [rangeError, setRangeError] = useState("");
  const [separate, setSeparate] = useState(false);
  const [working, setWorking] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    setSel(new Set());
    setRanges("");
  }, [loaded]);

  if (!loaded) return <PdfDrop open={open} busy={busy} error={error} title={action === "remove" ? "Drop a PDF to remove pages from" : "Drop a PDF to extract pages from"} />;

  const n = loaded.doc.numPages;
  const toggle = (i: number) => {
    const next = new Set(sel);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    setSel(next);
    setRanges(toRanges(next));
    setRangeError("");
  };
  const typed = (v: string) => {
    setRanges(v);
    if (!v.trim()) {
      setSel(new Set());
      setRangeError("");
      return;
    }
    try {
      setSel(new Set(parseRanges(v, n).flat()));
      setRangeError("");
    } catch (e) {
      setRangeError((e as Error).message);
    }
  };
  const setAll = (s: Set<number>) => {
    setSel(s);
    setRanges(toRanges(s));
    setRangeError("");
  };

  const count = sel.size;
  const keep = action === "remove" ? [...Array(n).keys()].filter((i) => !sel.has(i)) : [...sel].sort((a, b) => a - b);
  const blocked = count === 0 || keep.length === 0;

  const run = async () => {
    setWorking(true);
    setSaveError("");
    try {
      const name = baseName(loaded.file.name);
      if (action === "extract" && separate) {
        const files = [];
        for (const i of keep) files.push({ name: `${name}-page-${i + 1}.pdf`, blob: pdfBlob(await build(loaded.buf, [{ index: i, rotation: 0 }])) });
        downloadBlob(await zipBlobs(files), `${name}-pages.zip`);
      } else {
        const bytes = await build(loaded.buf, keep.map((index) => ({ index, rotation: 0 })));
        savePdf(bytes, `${name}-${action === "remove" ? "edited" : "extract"}.pdf`);
      }
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="space-y-4">
      <FileBar file={loaded.file} pages={n} onReset={reset} />

      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-56 flex-1">
          <span className="field-label">{action === "remove" ? "Pages to remove" : "Pages to keep"}</span>
          <input className="input w-full" value={ranges} onChange={(e) => typed(e.target.value)} placeholder="Click pages below, or type e.g. 2, 5-7" />
        </label>
        <div className="flex gap-2">
          <button type="button" className="btn btn-sm" onClick={() => setAll(new Set([...Array(n).keys()]))}>
            All
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setAll(new Set([...Array(n).keys()].filter((i) => !sel.has(i))))}>
            Invert
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setAll(new Set())}>
            Clear
          </button>
        </div>
      </div>
      {rangeError && <p className="text-sm text-danger">{rangeError}</p>}

      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {[...Array(n).keys()].map((i) => {
          const on = sel.has(i);
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => toggle(i)}
                aria-pressed={on}
                className={`relative block w-full rounded-lg border-2 p-1.5 transition-colors ${on ? (action === "remove" ? "border-danger bg-danger/10" : "border-accent bg-accent-soft") : "border-line hover:border-line-strong"}`}
              >
                <span className={on && action === "remove" ? "block opacity-40" : "block"}>
                  <PdfThumb doc={loaded.doc} pageNumber={i + 1} width={140} />
                </span>
                {on && (
                  <span className={`absolute top-2 right-2 grid size-6 place-items-center rounded-full border-2 border-ink ${action === "remove" ? "bg-danger text-white" : "bg-accent text-accent-fg"}`}>
                    <Icon d={action === "remove" ? icons.close : icons.check} className="size-3.5" />
                  </span>
                )}
                <span className="mt-1 block text-center font-mono text-xs text-subtle">{i + 1}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <p className="text-sm text-muted">
          {count === 0
            ? action === "remove"
              ? "Click the pages you want to delete."
              : "Click the pages you want to keep."
            : action === "remove"
              ? keep.length === 0
                ? "You can't remove every page."
                : `Removing ${count} of ${n} pages. ${keep.length} will remain.`
              : `${count} ${count === 1 ? "page" : "pages"} selected.`}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {action === "extract" && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={separate} onChange={(e) => setSeparate(e.target.checked)} />
              One file per page
            </label>
          )}
          <button type="button" className="btn btn-primary" disabled={blocked || working} onClick={() => void run()}>
            {working ? <Spinner /> : <Icon d={icons.download} />}
            {action === "remove" ? "Remove pages" : "Extract pages"}
          </button>
        </div>
      </div>
      {saveError && <ErrorNote>{saveError}</ErrorNote>}
    </div>
  );
}
