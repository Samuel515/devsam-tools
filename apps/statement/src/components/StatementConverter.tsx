import { useRef, useState } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { baseName, downloadBlob } from "@devsam/ui/lib/files";
import { openPdf, PdfPasswordError } from "@devsam/ui/lib/pdf";
import { extractPages } from "../lib/extract";
import { parseStatement, type Section, type Statement, type Txn } from "../lib/parse";
import { sectionName, toCsv, toXlsx } from "../lib/export";
import { Pro } from "./Pro";

const naira = new Intl.NumberFormat("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (kobo: number | null) => (kobo === null ? "–" : naira.format(kobo / 100));
const PREVIEW = 100;

export default function StatementConverter() {
  const [file, setFile] = useState<File | null>(null);
  const [buffer, setBuffer] = useState<ArrayBuffer | null>(null);
  const [locked, setLocked] = useState<false | "ask" | "wrong">(false);
  const [password, setPassword] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Statement | null>(null);
  const [extra, setExtra] = useState(0);
  const job = useRef(0);

  const reset = () => {
    job.current++;
    setFile(null);
    setBuffer(null);
    setLocked(false);
    setPassword("");
    setProgress("");
    setError("");
    setResult(null);
    setExtra(0);
  };

  async function read(buf: ArrayBuffer, pw?: string) {
    const id = ++job.current;
    const live = () => id === job.current;
    setError("");
    setProgress("Opening…");
    try {
      const doc = await openPdf(buf, pw);
      try {
        const pages = await extractPages(doc, (n) => live() && setProgress(`Reading page ${n} of ${doc.numPages}…`));
        if (!live()) return;
        setLocked(false);
        setPassword("");
        const st = parseStatement(pages);
        if (st.sections.length) setResult(st);
        else if (!st.hasText) setError("This PDF is a scan or photo, so there's no text to read. Download the statement from your bank's app or ask them to email it, then try that file.");
        else setError("We couldn't find a transaction table in this PDF. Check that it's an account statement. If it is, this bank's layout isn't supported yet.");
      } finally {
        void doc.loadingTask.destroy();
      }
    } catch (e) {
      if (!live()) return;
      if (e instanceof PdfPasswordError) setLocked(e.wrong ? "wrong" : "ask");
      else setError((e as Error).message);
    } finally {
      if (live()) setProgress("");
    }
  }

  const onFiles = async ([f, ...rest]: File[]) => {
    if (!f) return;
    reset();
    setExtra(rest.length);
    setFile(f);
    const buf = await f.arrayBuffer();
    setBuffer(buf);
    await read(buf);
  };

  if (!file) {
    return (
      <div>
        <Dropzone onFiles={onFiles} accept="application/pdf,.pdf" title="Drop your bank statement here" hint="PDF, including password-protected files" />
        <Pro extra={0} />
      </div>
    );
  }

  const name = baseName(file.name);
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
        <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
          <Icon d={icons.file} />
        </span>
        <p className="min-w-0 flex-1 truncate text-sm font-medium">{file.name}</p>
        <button type="button" className="btn btn-sm btn-ghost" onClick={reset}>
          Choose another
        </button>
      </div>

      {progress && (
        <p className="flex items-center justify-center gap-3 py-14 text-sm text-muted" role="status">
          <Spinner /> {progress}
        </p>
      )}

      {locked && !progress && (
        <form
          className="mx-auto max-w-sm py-10"
          onSubmit={(e) => {
            e.preventDefault();
            if (buffer && password) void read(buffer, password);
          }}
        >
          <label className="field-label" htmlFor="pdf-password">
            This statement needs a password
          </label>
          <div className="flex gap-2">
            <input id="pdf-password" type="password" className="input" autoComplete="off" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} aria-describedby="pdf-password-help" />
            <button type="submit" className="btn btn-primary" disabled={!password}>
              Open
            </button>
          </div>
          <p id="pdf-password-help" className={`mt-2 text-sm ${locked === "wrong" ? "text-danger" : "text-muted"}`} role={locked === "wrong" ? "alert" : undefined}>
            {locked === "wrong" ? "That password didn't work. Try again." : "Your bank usually explains the password in its email. It stays in your browser."}
          </p>
        </form>
      )}

      {error && (
        <p className="mx-auto max-w-lg py-12 text-center text-sm leading-relaxed text-danger" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="fade-up mt-4 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Verdict sections={result.sections} />
            <div className="flex gap-2">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => downloadBlob(new Blob([toXlsx(result) as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${name}.xlsx`)}
              >
                <Icon d={icons.download} /> Download Excel
              </button>
              <button type="button" className="btn" onClick={() => downloadBlob(new Blob([toCsv(result)], { type: "text/csv;charset=utf-8" }), `${name}.csv`)}>
                CSV
              </button>
            </div>
          </div>
          {result.sections.map((s, i) => (
            <SectionView key={i} section={s} title={result.sections.length > 1 ? sectionName(result, i) : ""} />
          ))}
        </div>
      )}

      <Pro extra={extra} />
    </div>
  );
}

function Verdict({ sections }: { sections: Section[] }) {
  const bad = sections.reduce((n, s) => n + s.mismatches, 0);
  // The first row of a table has nothing before it to check against.
  const gaps = sections.some((s) => s.txns.filter((t) => t.check === "unchecked").length > 1);
  const differ = sections.some((s) => s.totals === "differ");
  const match = sections.every((s) => s.totals === "match");
  const [tone, title, body] = bad
    ? ["text-danger", `${bad} ${bad === 1 ? "row needs" : "rows need"} checking`, "The balance doesn't follow from the row before. These rows are marked below and in the file."]
    : differ
      ? ["text-danger", "The totals don't match your statement", "Your bank's summary shows different figures, so a row may be missing or misread. Compare before you use the file."]
      : match
        ? ["text-success", "Everything adds up", gaps ? "Money in and money out match the totals your bank printed. There's no running balance to check row by row." : "The running balance is right and the totals match the ones your bank printed."]
        : gaps
          ? ["text-fg", "Compare the totals with your statement", "Some rows have no running balance, so we can't check them for you."]
          : ["text-success", "The running balance adds up", "Make sure the opening and closing balances match your statement too."];
  return (
    <div className="min-w-0 flex-1 basis-72" role="status">
      <p className={`font-semibold ${tone}`}>{title}</p>
      <p className="mt-0.5 text-sm text-muted">{body}</p>
    </div>
  );
}

function SectionView({ section: s, title }: { section: Section; title: string }) {
  const [onlyBad, setOnlyBad] = useState(false);
  const [all, setAll] = useState(false);
  const rows = onlyBad ? s.txns.filter((t) => t.check === "mismatch") : s.txns;
  const shown = all ? rows : rows.slice(0, PREVIEW);
  const stats: [string, string][] = [
    ["Opening balance", money(s.opening)],
    ["Money in", money(s.totalCredit)],
    ["Money out", money(s.totalDebit)],
    ["Closing balance", money(s.closing)],
  ];
  return (
    <section aria-label={title || "Transactions"}>
      {title && <h2 className="mb-3 font-semibold">{title}</h2>}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
        {stats.map(([k, v]) => (
          <div key={k} className="bg-elev p-3 sm:p-4">
            <dt className="text-xs text-muted">{k}</dt>
            <dd className="mt-1 font-mono text-sm tabular-nums sm:text-base">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex min-h-8 items-center justify-between gap-3 text-sm text-muted">
        <span>
          {s.txns.length} {s.txns.length === 1 ? "transaction" : "transactions"}
        </span>
        {s.mismatches > 0 && (
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} /> Only rows to check
          </label>
        )}
      </div>
      <div className="mt-2 max-h-[32rem] overflow-auto rounded-xl border border-line" tabIndex={0} role="region" aria-label="Transaction preview">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="sticky top-0 bg-sunken text-xs text-muted">
            <tr>
              {["Date", "Description", "Money out", "Money in", "Balance"].map((h, i) => (
                <th key={h} scope="col" className={`px-3 py-2.5 font-medium ${i > 1 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {shown.map((t, i) => (
              <Row key={i} t={t} />
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > shown.length && (
        <button type="button" className="btn btn-sm mt-3" onClick={() => setAll(true)}>
          Show all {rows.length}
        </button>
      )}
    </section>
  );
}

function Row({ t }: { t: Txn }) {
  const bad = t.check === "mismatch";
  const num = "px-3 py-2.5 text-right font-mono whitespace-nowrap tabular-nums";
  return (
    <tr className="align-top">
      <td className="px-3 py-2.5 font-mono whitespace-nowrap">{t.date || "Unreadable"}</td>
      <td className="px-3 py-2.5 break-words">
        {t.description || <span className="text-subtle">No description</span>}
        {bad && <span className="mt-1 block text-xs text-danger">Check against page {t.page}</span>}
      </td>
      <td className={num}>{t.debit ? money(t.debit) : ""}</td>
      <td className={`${num} text-success`}>{t.credit ? money(t.credit) : ""}</td>
      <td className={`${num} ${bad ? "text-danger" : ""}`}>{t.balance === null ? "" : money(t.balance)}</td>
    </tr>
  );
}
