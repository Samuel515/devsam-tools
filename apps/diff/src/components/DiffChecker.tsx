import { createTwoFilesPatch } from "diff";
import { useEffect, useMemo, useState, type ClipboardEvent, type DragEvent, type ReactNode } from "react";
import { Check } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, Spinner, useCopy } from "@devsam/ui/react/ui";
import { useWorker } from "@devsam/ui/react/worker";
import { downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { fold, linesOf, type Options, type Part, type Row, type Side } from "../lib/compare";
import { decode } from "@devsam/ui/lib/decode";
import type { In, Out } from "../lib/diff.worker";

type View = "side" | "inline";
type Doc = { text: string; name: string };
const EMPTY: Doc = { text: "", name: "" };
const BIGGEST = 5_000_000;
/** Drawing more lines than this at once makes phones slow. */
const PAGE = 2000;
/** Longer texts aren't put in a text box. With a screen reader or a writing helper running, that can freeze the page for many seconds. */
const EDITABLE = 200_000;
const SAMPLE: [Doc, Doc] = [
  { name: "", text: "Shopping list\n\n2 bags of rice\n1 crate of eggs\nTomatoes\nPalm oil\n\nBudget: 45,000 naira" },
  { name: "", text: "Shopping list\n\n3 bags of rice\n1 crate of eggs\nPalm oil\nOnions\n\nBudget: 52,000 naira" },
];

const tint = { add: "bg-[color-mix(in_oklab,#17a34a_16%,transparent)]", remove: "bg-[color-mix(in_oklab,#e11d48_14%,transparent)]" };
const strong = { add: "bg-[color-mix(in_oklab,#17a34a_42%,transparent)]", remove: "bg-[color-mix(in_oklab,#e11d48_38%,transparent)]" };

function Words({ parts, as }: { parts: Part[]; as: "add" | "remove" | "same" }) {
  // A line that's completely new or gone is already coloured as a whole.
  const partly = parts.some((p) => !p.changed);
  return parts.map((p, i): ReactNode => {
    if (as === "same" || !p.changed || !partly) return p.text;
    const Tag = as === "add" ? "ins" : "del";
    return <Tag key={i} className={`rounded-sm no-underline ${strong[as]}`}>{p.text}</Tag>;
  });
}

function Cells({ side, as }: { side?: Side; as: "add" | "remove" | "same" }) {
  if (!side) return <><td className="bg-sunken" /><td className="bg-sunken" /></>;
  const c = as === "same" ? "" : tint[as];
  return (
    <>
      <td className={`w-10 px-1.5 text-right align-top text-subtle select-none ${c}`}>{side.n}</td>
      <td className={`px-2 align-top break-words whitespace-pre-wrap [overflow-wrap:anywhere] ${c}`}>
        {as !== "same" && <span className="mr-1 font-bold select-none" aria-hidden="true">{as === "add" ? "+" : "−"}</span>}
        {as !== "same" && <span className="sr-only">{as === "add" ? "Added: " : "Removed: "}</span>}
        <Words parts={side.parts} as={as} />
      </td>
    </>
  );
}

function Line({ row, view }: { row: Row; view: View }) {
  const l = row.kind === "same" ? "same" : "remove", r = row.kind === "same" ? "same" : "add";
  if (view === "side") return <tr><Cells side={row.left} as={l} /><Cells side={row.right} as={r} /></tr>;
  if (row.kind === "same") return <tr><Cells side={row.right} as="same" /></tr>;
  return <>{row.left && <tr><Cells side={row.left} as="remove" /></tr>}{row.right && <tr><Cells side={row.right} as="add" /></tr>}</>;
}

/** In the inline view, a changed block reads better as all removed lines, then all added ones. */
function grouped(rows: Row[], view: View): Row[] {
  if (view === "side") return rows;
  const out: Row[] = [];
  for (let i = 0; i < rows.length; ) {
    if (rows[i]!.kind !== "change") {
      out.push(rows[i++]!);
      continue;
    }
    const from = i;
    while (rows[i]?.kind === "change") i++;
    const run = rows.slice(from, i);
    out.push(...run.map((r): Row => ({ kind: "remove", left: r.left })), ...run.map((r): Row => ({ kind: "add", right: r.right })));
  }
  return out;
}

function Editor({ label, doc, onChange, onError }: { label: string; doc: Doc; onChange: (d: Doc) => void; onError: (m: string) => void }) {
  const open = async (f?: File) => {
    if (!f) return;
    onError("");
    if (f.size > BIGGEST) return onError(`${f.name} is ${formatBytes(f.size)}. The largest file this page compares is 5 MB.`);
    const text = decode(new Uint8Array(await f.arrayBuffer()));
    if (text === null) return onError(`${f.name} isn't a text file. For Word or PDF files, copy the text and paste it here.`);
    onChange({ text, name: f.name });
  };
  const drop = (e: DragEvent) => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    void open(e.dataTransfer.files[0]);
  };
  /** Long pasted text skips the text box too. */
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const text = e.clipboardData.getData("text/plain");
    if (text.length <= EDITABLE) return;
    e.preventDefault();
    onError("");
    if (text.length > BIGGEST) return onError("That text is too long. The most this page compares is about 5 million characters.");
    const { selectionStart: from, selectionEnd: to } = e.currentTarget;
    onChange({ ...doc, text: doc.text.slice(0, from) + text + doc.text.slice(to) });
  };
  const lines = useMemo(() => (doc.text.length > EDITABLE ? linesOf(doc.text).length : 0), [doc.text]);
  return (
    <div className="min-w-0">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <p className="min-w-0 truncate text-sm font-bold">{label}{doc.name && `: ${doc.name}`}</p>
        <label className="btn btn-ghost btn-sm cursor-pointer">
          <Icon d={icons.file} /> Open file
          <input type="file" className="sr-only" aria-label={`Open a file as the ${label.toLowerCase()}`} onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
      </div>
      {doc.text.length > EDITABLE ? (
        <div className="flex h-56 flex-col rounded-xl border-[2.5px] border-ink bg-elev p-3" role="group" aria-label={label} onDragOver={(e) => e.preventDefault()} onDrop={drop}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">{lines.toLocaleString("en")} lines. Too long to edit here.</p>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(EMPTY)}>Remove</button>
          </div>
          <pre className="mt-2 min-h-0 flex-1 overflow-hidden font-mono text-[13px] leading-relaxed text-subtle">{doc.text.slice(0, 1500)}</pre>
        </div>
      ) : (
      <textarea className="textarea h-56 font-mono text-[13px] leading-relaxed" value={doc.text} placeholder="Paste text here, or drop a file" aria-label={label} spellCheck={false} autoCapitalize="off" autoCorrect="off" onDragOver={(e) => e.preventDefault()} onDrop={drop} onPaste={paste} onChange={(e) => onChange({ ...doc, text: e.target.value })} />
      )}
    </div>
  );
}

export default function DiffChecker() {
  const [a, setA] = useState<Doc>(EMPTY);
  const [b, setB] = useState<Doc>(EMPTY);
  const [options, setOptions] = useState<Options>({ ignoreCase: false, ignoreSpace: false });
  const [view, setView] = useState<View>("side");
  const [folded, setFolded] = useState(true);
  const [opened, setOpened] = useState<number[]>([]);
  const [most, setMost] = useState(PAGE);
  const [error, setError] = useState("");
  const { copied, copy } = useCopy();
  useEffect(() => {
    if (matchMedia("(max-width: 640px)").matches) setView("inline");
  }, []);

  const input = useMemo<Omit<In, "id"> | null>(() => (a.text || b.text ? { a: a.text, b: b.text, options } : null), [a.text, b.text, options]);
  const { done, busy, slow, failed } = useWorker<Omit<In, "id">, Out>(() => new Worker(new URL("../lib/diff.worker.ts", import.meta.url), { type: "module" }), input, 12_000, 200);
  const r = done?.out.result;
  useEffect(() => {
    setOpened([]);
    setMost(PAGE);
  }, [r]);
  const blocks = useMemo(() => (r ? (folded && !r.same ? fold(r.rows) : [{ hidden: false as const, rows: r.rows }]) : []), [r, folded]);

  const patch = () => createTwoFilesPatch(a.name || "original.txt", b.name || "changed.txt", a.text, b.text, "", "", { timeout: 5000 });
  const make = (then: (text: string) => void) => {
    const p = patch();
    if (p) then(p);
    else setError("These texts are too different to make a patch from.");
  };
  let left = most;
  const plural = (n: number, w: string) => `${n.toLocaleString("en")} ${n === 1 ? "line" : "lines"} ${w}`;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <Editor label="Original text" doc={a} onChange={setA} onError={setError} />
        <Editor label="Changed text" doc={b} onChange={setB} onError={setError} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Segmented<View> label="View" value={view} onChange={setView} options={[{ value: "side", label: "Side by side" }, { value: "inline", label: "One column" }]} />
        <Check label="Ignore capitals" checked={options.ignoreCase} onChange={(ignoreCase) => setOptions({ ...options, ignoreCase })} />
        <Check label="Ignore extra spaces" checked={options.ignoreSpace} onChange={(ignoreSpace) => setOptions({ ...options, ignoreSpace })} />
        <Check label="Hide unchanged parts" checked={folded} onChange={setFolded} />
        <span className="flex gap-2">
          <button type="button" className="btn btn-sm" disabled={!input} onClick={() => { setA(b); setB(a); }}>Swap</button>
          {input ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setA(EMPTY); setB(EMPTY); setError(""); }}>Clear</button>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => { setA(SAMPLE[0]); setB(SAMPLE[1]); }}>Try an example</button>
          )}
        </span>
      </div>
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      {slow && <p className="text-sm font-semibold text-danger" role="alert">These texts are too long and too different to compare here. Try a smaller part.</p>}
      {done && !r && <p className="text-sm font-semibold text-danger" role="alert">These texts are too long and too different to compare here. Try a smaller part.</p>}
      {failed && <p className="text-sm font-semibold text-danger" role="alert">The comparison couldn't start. Check your connection and reload the page.</p>}
      {busy && !r && <p className="flex items-center gap-2 text-sm" role="status"><Spinner /> Comparing…</p>}

      {r && (
        <section aria-label="Differences" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-2 font-bold" role="status">
              {busy && <Spinner />}
              {r.same ? (options.ignoreCase || options.ignoreSpace ? "No differences, apart from what you chose to ignore." : "The two texts are the same.") : [r.changed && plural(r.changed, "changed"), r.added && plural(r.added, "added"), r.removed && plural(r.removed, "removed")].filter(Boolean).join(", ")}
            </p>
            {!r.same && (
              <span className="flex gap-2">
                <button type="button" className="btn btn-sm" onClick={() => make((p) => void copy(p))}><Icon d={copied ? icons.check : icons.copy} /> {copied ? "Copied" : "Copy patch"}</button>
                <button type="button" className="btn btn-sm" onClick={() => make((p) => downloadBlob(new Blob([p], { type: "text/x-diff" }), "changes.patch"))}><Icon d={icons.download} /> Patch file</button>
              </span>
            )}
          </div>
          {r.endings && <p className="text-sm">The line endings are different: one text uses Windows style and the other doesn't. That isn't shown as a change below.</p>}
          {!r.same && (
            <div className="overflow-hidden rounded-xl border-[2.5px] border-ink bg-elev">
              <table className="w-full table-fixed border-collapse font-mono text-[13px] leading-relaxed">
                <colgroup>{view === "side" ? <><col className="w-10" /><col /><col className="w-10" /><col /></> : <><col className="w-10" /><col /></>}</colgroup>
                <tbody>
                  {blocks.map((bl, i) => {
                    if (left <= 0) return null;
                    if (bl.hidden && !opened.includes(bl.id))
                      return (
                        <tr key={i}>
                          <td colSpan={view === "side" ? 4 : 2} className="border-y border-line bg-sunken p-0">
                            <button type="button" className="w-full px-3 py-1.5 text-left font-sans text-sm font-semibold hover:underline" onClick={() => setOpened([...opened, bl.id])}>Show {bl.rows.length.toLocaleString("en")} unchanged lines</button>
                          </td>
                        </tr>
                      );
                    const part = grouped(bl.rows, view).slice(0, left);
                    left -= part.length;
                    return part.map((row, k) => <Line key={`${i}-${k}`} row={row} view={view} />);
                  })}
                </tbody>
              </table>
              {left <= 0 && <button type="button" className="w-full border-t-2 border-ink p-3 font-bold" onClick={() => setMost(most + PAGE)}>Show more lines</button>}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
