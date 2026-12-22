import { useEffect, useId, useRef, useState, type ClipboardEvent } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Check } from "@devsam/ui/react/form";
import { Icon, icons, Segmented, useCopy } from "@devsam/ui/react/ui";
import { formatBytes } from "@devsam/ui/lib/files";
import { ALGORITHMS, compare, type Hashes } from "../lib/hash";
import type { In, Out } from "../lib/hash.worker";

function Row({ name, value, match }: { name: string; value: string; match: boolean }) {
  const { copied, copy } = useCopy();
  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 ${match ? "bg-yellow text-[#111]" : ""}`}>
      <div className="min-w-0 flex-1">
        <dt className="text-xs font-bold">{name}</dt>
        <dd className="font-mono text-[13px] break-all">{value}</dd>
      </div>
      <button type="button" className="btn btn-sm btn-icon shrink-0" onClick={() => void copy(value)} aria-label={copied ? `${name} copied` : `Copy ${name}`}>
        <Icon d={copied ? icons.check : icons.copy} />
      </button>
    </div>
  );
}

export function HashTool() {
  const [from, setFrom] = useState<"text" | "file">("text");
  // Never stored: people hash private things.
  const [text, setText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<{ hashes?: Hashes; read?: number; error?: string }>({});
  const [want, setWant] = useState("");
  const [upper, setUpper] = useState(false);
  const worker = useRef<Worker | null>(null);
  const count = useRef(0);
  const ids = useId();

  const source = from === "text" ? text : file;
  useEffect(() => {
    const id = ++count.current;
    if (!source) return setState({});
    const isFile = typeof source !== "string";
    if (isFile) setState({ read: 0 });
    let finished = false;
    const timer = setTimeout(() => {
      const w = (worker.current ??= new Worker(new URL("../lib/hash.worker.ts", import.meta.url), { type: "module" }));
      w.onerror = () => {
        worker.current = null;
        setState({ error: "The hash calculator couldn't load. Check your connection and reload the page." });
      };
      w.onmessage = ({ data }: MessageEvent<Out | "ready">) => {
        if (data === "ready" || data.id !== id) return;
        finished = !!data.hashes || !!data.error;
        setState(data);
      };
      w.postMessage({ id, source } satisfies In);
    }, isFile ? 0 : 100);
    return () => {
      clearTimeout(timer);
      // A large file would keep the worker busy long after it's needed.
      if (isFile && !finished) {
        worker.current?.terminate();
        worker.current = null;
      }
    };
  }, [source]);
  useEffect(() => () => worker.current?.terminate(), []);

  /** Very long text can freeze a text box, so it's treated as a file. */
  const paste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const long = e.clipboardData.getData("text/plain");
    if (long.length <= 200_000) return;
    e.preventDefault();
    setFile(new File([long.replace(/\r\n?/g, "\n")], "Pasted text"));
    setFrom("file");
  };

  const { hashes, error } = state;
  const check = hashes ? compare(want, hashes) : null;
  const pct = file && state.read !== undefined ? Math.floor((state.read / Math.max(1, file.size)) * 100) : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="min-w-0 space-y-4">
        <Segmented label="What to hash" value={from} onChange={setFrom} options={[{ value: "text", label: "Text" }, { value: "file", label: "File" }]} />
        {from === "text" ? (
          <div>
            <div className="mb-2 flex min-h-8 items-center justify-between gap-2">
              <label className="text-sm font-medium text-muted" htmlFor={`${ids}t`}>Text to hash</label>
              <button type="button" className="btn btn-ghost btn-sm" disabled={!text} onClick={() => setText("")}>Clear</button>
            </div>
            <textarea id={`${ids}t`} className="textarea h-52 resize-y font-mono text-[13px] leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} onPaste={paste} spellCheck={false} autoCapitalize="off" autoCorrect="off" />
            <p className="mt-1 text-xs text-subtle">Every space and line break counts.</p>
          </div>
        ) : file ? (
          <div className="card space-y-3 p-4">
            <p className="font-bold break-words">{file.name} <span className="font-normal text-subtle">{formatBytes(file.size)}</span></p>
            {!hashes && !error && (
              <div className="h-5 overflow-hidden rounded-full border-[2.5px] border-ink bg-elev" role="progressbar" aria-label="Reading the file" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
                <div className="h-full bg-yellow" style={{ width: `${pct}%` }} />
              </div>
            )}
            <button type="button" className="btn btn-sm" onClick={() => setFile(null)}>{hashes || error ? "Use another file" : "Stop"}</button>
          </div>
        ) : (
          <Dropzone onFiles={([f]) => f && setFile(f)} multiple={false} title="Drop a file here" hint="Any type, any size" />
        )}
        {error && <p className="font-semibold text-danger" role="alert">{error}</p>}
        <div>
          <label className="field-label" htmlFor={`${ids}c`}>Compare with a hash you were given (optional)</label>
          <input id={`${ids}c`} className="input font-mono" value={want} onChange={(e) => setWant(e.target.value)} spellCheck={false} autoComplete="off" autoCapitalize="off" />
          <p className="mt-2 min-h-6 font-bold" role="status">
            {check?.state === "match" && <span className="text-success">They match. This is the same {from}, by its {check.name} hash.</span>}
            {check?.state === "different" && <span className="text-danger">They don't match. The {check.name} hash is different.</span>}
            {check?.state === "unknown" && <span className="text-danger">That doesn't look like any of these hashes. Check that you copied all of it.</span>}
          </p>
        </div>
      </div>
      <div className="min-w-0 space-y-3">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <h2 className="font-bold">Hashes</h2>
          <Check label="Capital letters" checked={upper} onChange={setUpper} />
        </div>
        {hashes ? (
          <dl className="divide-y-2 divide-ink overflow-hidden rounded-xl border-[2.5px] border-ink bg-elev">
            {ALGORITHMS.map((a) => <Row key={a.id} name={a.name} value={upper ? hashes[a.id].toUpperCase() : hashes[a.id]} match={check?.state === "match" && check.name === a.name} />)}
          </dl>
        ) : (
          <p className="rounded-xl border-[2.5px] border-dashed border-ink p-6 text-sm text-muted">{file && from === "file" && !error ? "Reading the file…" : "Add text or a file to see its MD5, SHA-1, SHA-256, SHA-384, SHA-512 and CRC32."}</p>
        )}
      </div>
    </div>
  );
}
