// Pro: many statements at once, combined into one workbook. Built but not shown on the live site yet.
import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { downloadBlob } from "@devsam/ui/lib/files";
import { openPdf, PdfPasswordError } from "@devsam/ui/lib/pdf";
import { extractPages } from "../lib/extract";
import { parseStatement, type Statement } from "../lib/parse";
import { accounts, combined, toCsvMany, toXlsxMany } from "../lib/export";
import { toneClass, verdict } from "../lib/verdict";

type Status = "waiting" | "reading" | "locked" | "wrong" | "done" | "failed" | "duplicate";
type Item = { id: number; file: File; status: Status; progress?: string; st?: Statement; message?: string; hash?: string };

const naira = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (kobo: number) => naira.format(kobo / 100);
const hashOf = async (buf: ArrayBuffer) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", buf)), (b) => b.toString(16).padStart(2, "0")).join("");

export default function BulkConverter() {
  const [items, setItems] = useState<Item[]>([]);
  const busy = useRef(false);
  const nextId = useRef(1);
  const update = (id: number, patch: Partial<Item>) => setItems((list) => list.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const add = (files: File[]) => setItems((list) => [...list, ...files.map((file) => ({ id: nextId.current++, file, status: "waiting" as const }))]);

  async function read(item: Item, password?: string) {
    update(item.id, { status: "reading", progress: "Opening…", message: "" });
    try {
      const buf = await item.file.arrayBuffer();
      const hash = item.hash ?? (await hashOf(buf));
      const twin = itemsRef.current.find((x) => x.id !== item.id && x.hash === hash && x.status !== "duplicate");
      if (twin) return update(item.id, { status: "duplicate", hash, message: `Same file as ${twin.file.name}, so it's left out.` });
      update(item.id, { hash });
      const doc = await openPdf(buf, password);
      try {
        const pages = await extractPages(doc, (n) => update(item.id, { progress: `Page ${n} of ${doc.numPages}` }));
        const st = parseStatement(pages);
        if (st.sections.length) update(item.id, { status: "done", st });
        else update(item.id, { status: "failed", message: st.hasText ? "No transaction table found. This layout may not be supported yet." : "This is a scan, so there's no text to read." });
      } finally {
        void doc.loadingTask.destroy();
      }
    } catch (e) {
      if (e instanceof PdfPasswordError) update(item.id, { status: e.wrong ? "wrong" : "locked" });
      else update(item.id, { status: "failed", message: (e as Error).message });
    }
  }

  // Files are read one at a time, in the order they were added.
  const itemsRef = useRef(items);
  itemsRef.current = items;
  useEffect(() => {
    if (busy.current) return;
    const next = items.find((x) => x.status === "waiting");
    if (!next) return;
    busy.current = true;
    void read(next).finally(() => {
      busy.current = false;
      setItems((list) => [...list]);
    });
  }, [items]);

  const done = items.filter((x) => x.status === "done" && x.st);
  const sources = done.map((x) => ({ name: x.file.name, st: x.st! }));
  const working = items.some((x) => x.status === "waiting" || x.status === "reading");
  const all = sources.length ? accounts(sources) : [];
  const rows = all.length ? combined(all) : [];
  const dates = rows.map((r) => r.txn.date).filter(Boolean);

  if (!items.length) {
    return <Dropzone onFiles={add} accept="application/pdf,.pdf" title="Drop your bank statements here" hint="As many PDFs as you like, from any of your banks" />;
  }

  return (
    <div className="space-y-4">
      <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line">
        {items.map((x) => (
          <FileRow key={x.id} item={x} onPassword={(pw) => void read(x, pw)} onRemove={() => setItems((list) => list.filter((y) => y.id !== x.id))} />
        ))}
      </ul>

      <Dropzone onFiles={add} accept="application/pdf,.pdf" title="Add more statements" compact />

      {sources.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-sunken p-4">
          <div className="min-w-0 flex-1 basis-64 text-sm" role="status">
            <p className="font-semibold">
              {rows.length} transactions from {all.length} {all.length === 1 ? "account" : "accounts"}
            </p>
            <p className="mt-0.5 text-muted">
              {dates.length ? `${dates[0]} to ${dates.at(-1)}. ` : ""}
              One workbook: every transaction by date, a sheet for each account, and a summary.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={working}
              onClick={() => downloadBlob(new Blob([toXlsxMany(sources) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), "statements.xlsx")}
            >
              <Icon d={icons.download} /> Download Excel
            </button>
            <button type="button" className="btn" disabled={working} onClick={() => downloadBlob(new Blob([toCsvMany(sources)], { type: "text/csv;charset=utf-8" }), "statements.csv")}>
              CSV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FileRow({ item: x, onPassword, onRemove }: { item: Item; onPassword: (pw: string) => void; onRemove: () => void }) {
  const [pw, setPw] = useState("");
  const v = x.st ? verdict(x.st.sections) : null;
  const count = x.st?.sections.reduce((n, s) => n + s.txns.length, 0) ?? 0;
  const net = x.st?.sections.reduce((n, s) => n + s.totalCredit - s.totalDebit, 0) ?? 0;
  return (
    <li className="flex flex-wrap items-start gap-3 bg-elev px-4 py-3">
      <span className="mt-0.5 shrink-0 text-subtle">{x.status === "reading" || x.status === "waiting" ? <Spinner /> : <Icon d={icons.file} />}</span>
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate text-sm font-medium">{x.file.name}</p>
        {x.status === "waiting" && <p className="text-xs text-subtle">Waiting</p>}
        {x.status === "reading" && <p className="text-xs text-subtle">{x.progress}</p>}
        {(x.status === "failed" || x.status === "duplicate") && <p className={`text-xs ${x.status === "failed" ? "text-danger" : "text-subtle"}`}>{x.message}</p>}
        {v && (
          <p className="text-xs">
            <span className={`font-medium ${toneClass[v.tone]}`}>{v.title}</span>
            <span className="text-subtle">
              {" "}
              · {count} {count === 1 ? "transaction" : "transactions"} · net {net < 0 ? "−" : "+"}₦{money(Math.abs(net))}
            </span>
          </p>
        )}
        {(x.status === "locked" || x.status === "wrong") && (
          <form
            className="mt-2 flex max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (pw) onPassword(pw);
            }}
          >
            <input type="password" className="input h-8 min-w-0 flex-1 text-sm" aria-label={`Password for ${x.file.name}`} placeholder="PDF password" autoComplete="off" value={pw} onChange={(e) => setPw(e.target.value)} />
            <button type="submit" className="btn btn-sm" disabled={!pw}>
              Open
            </button>
          </form>
        )}
        {x.status === "wrong" && (
          <p className="mt-1 text-xs text-danger" role="alert">
            That password didn't work.
          </p>
        )}
      </div>
      <button type="button" className="btn btn-ghost btn-icon -my-1 shrink-0" aria-label={`Remove ${x.file.name}`} onClick={onRemove}>
        <Icon d={icons.close} />
      </button>
    </li>
  );
}
