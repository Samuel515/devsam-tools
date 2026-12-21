import { useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Colours, Field, Group, Select, Workbench } from "@devsam/ui/react/form";
import { LogoField } from "@devsam/ui/react/LogoField";
import { PdfPages, pdfBlob, usePdf } from "@devsam/ui/react/PdfPreview";
import { Icon, icons, Spinner, useStored } from "@devsam/ui/react/ui";
import { downloadBlob, zipBlobs } from "@devsam/ui/lib/files";
import type { Family } from "@devsam/ui/lib/pdfdoc";
import { certificateFile, designs, emptyCertificate, problems, renderCertificates, sampleCertificate, warnings, type Certificate, type Design, type Signer } from "../lib/certificate";
import { readPeople } from "../lib/people";

const presets = [
  { value: "#1f3a5f", name: "Navy" },
  { value: "#7a5a12", name: "Gold" },
  { value: "#8a1c3b", name: "Wine" },
  { value: "#1b5e3b", name: "Green" },
  { value: "#4b2a7b", name: "Purple" },
  { value: "#111111", name: "Black" },
];
const fontNames: { value: Family; label: string }[] = [
  { value: "gentium", label: "Gentium (serif)" },
  { value: "lato", label: "Lato" },
  { value: "fira", label: "Fira Sans" },
  { value: "carlito", label: "Carlito" },
];

export default function CertificateMaker() {
  const [stored, setStored, loaded] = useStored<Certificate>("devsam-certificate", emptyCertificate);
  const [ask, setAsk] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [at, setAt] = useState(0);
  const stop = useRef(false);
  const file = useRef<HTMLInputElement>(null);
  const c = useMemo(() => ({ ...emptyCertificate, ...stored }), [stored]);
  const set = (patch: Partial<Certificate>) => setStored((x) => ({ ...emptyCertificate, ...x, ...patch }));
  const setSigner = (i: 0 | 1, patch: Partial<Signer>) => set({ signers: c.signers.map((s, j) => (j === i ? { ...s, ...patch } : s)) as [Signer, Signer] });

  const people = useMemo(() => readPeople(c.names), [c.names]);
  const n = people.rows.length;
  const index = Math.min(at, Math.max(0, n - 1));
  const started = [c.names, c.org, c.body, c.logo].some((x) => x.trim());
  const look = { design: c.design, font: c.font, accent: c.accent, paper: c.paper };
  const shown: Certificate = started ? { ...c, names: n ? c.names : "Name goes here" } : { ...sampleCertificate, ...look };
  const wrong = problems(c, people);
  const notes = warnings(c, people);
  const state = usePdf(loaded ? JSON.stringify([shown, index]) : null, () => renderCertificates(shown, index, index + 1), 1.6);
  const ready = started && !wrong.length && !state.busy && !!state.built && !progress;
  const extra = people.columns.slice(1);

  const run = async (job: () => Promise<void>) => {
    setError("");
    stop.current = false;
    try {
      await job();
    } catch (e) {
      setError((e as Error).message || "The certificates couldn't be made. Please try again.");
    } finally {
      setProgress("");
    }
  };
  const together = () =>
    run(async () => {
      setProgress("Making the PDF…");
      await new Promise((r) => setTimeout(r, 30));
      const pause = async (done: number) => {
        if (n > 20) setProgress(`Making the PDF… ${Math.round((done / n) * 100)}%`);
        await new Promise((r) => setTimeout(r, 0));
      };
      downloadBlob(pdfBlob(await renderCertificates(c, 0, Infinity, undefined, pause)), certificateFile(c, n === 1 ? people.rows[0]!.name : ""));
    });
  const separate = () =>
    run(async () => {
      const files: { name: string; blob: Blob }[] = [];
      for (let i = 0; i < n; i++) {
        if (stop.current) return;
        setProgress(`Making ${i + 1} of ${n}…`);
        files.push({ name: certificateFile(c, people.rows[i]!.name), blob: pdfBlob(await renderCertificates(c, i, i + 1)) });
        await new Promise((r) => setTimeout(r, 0));
      }
      downloadBlob(await zipBlobs(files), "certificates.zip");
    });

  const form = (
    <>
      <Group title="Names" note={n ? `${n} ${n === 1 ? "person" : "people"}` : ""} open>
        <Field
          label="One name on each line"
          rows={5}
          value={c.names}
          onChange={(names) => set({ names })}
          placeholder={"Adaeze Bello\nTunde Sample"}
          hint={extra.length ? `Columns found: ${extra.map((k) => `{${k}}`).join(", ")}. Use them in the wording below.` : "You can also paste a table from Excel or Google Sheets. Make the first heading Name."}
        />
        <input
          ref={file}
          type="file"
          accept=".csv,.txt,.tsv,text/csv,text/plain"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            void f?.text().then((names) => set({ names }));
          }}
        />
        <button type="button" className="btn btn-sm" onClick={() => file.current?.click()}>
          <Icon d={icons.file} /> Open a CSV file
        </button>
      </Group>
      <Group title="Wording" open>
        <Field label="School, company or group" value={c.org} onChange={(org) => set({ org })} autoComplete="organization" />
        <Field label="Title" value={c.title} onChange={(title) => set({ title })} />
        <Field label="Line above the name" value={c.intro} onChange={(intro) => set({ intro })} />
        <Field label="What it's for" rows={3} value={c.body} onChange={(body) => set({ body })} placeholder="for completing the Basic Computer Skills course" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date" value={c.date} onChange={(date) => set({ date })} placeholder="28 November 2026" />
          <Field label="First number (optional)" value={c.number} onChange={(number) => set({ number })} placeholder="CERT-001" hint="Goes up by one for each person." />
        </div>
        <LogoField value={c.logo} onChange={(logo) => set({ logo })} />
      </Group>
      <Group title="Signatures">
        {([0, 1] as const).map((i) => (
          <fieldset key={i} className="min-w-0 space-y-3 rounded-xl border-2 border-ink p-3">
            <legend className="px-1 text-sm font-bold">Signature {i + 1}</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" value={c.signers[i].name} onChange={(name) => setSigner(i, { name })} />
              <Field label="Role" value={c.signers[i].role} onChange={(role) => setSigner(i, { role })} />
            </div>
            <LogoField label="Signature picture (optional)" value={c.signers[i].image} onChange={(image) => setSigner(i, { image })} hint="Leave it out to sign by hand after printing." />
          </fieldset>
        ))}
      </Group>
      <button type="button" className="btn btn-sm" disabled={!started} onClick={() => setAsk(true)}>
        Clear everything
      </button>
    </>
  );

  const preview = (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <Select<Design> label="Design" value={c.design} onChange={(design) => set({ design })} options={designs.map((d) => ({ value: d.id, label: d.name }))} />
        <Select<Family> label="Font" value={c.font} onChange={(font) => set({ font })} options={fontNames} />
        <Select label="Paper" value={c.paper} onChange={(paper) => set({ paper })} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
      </div>
      <Colours label="Colour" value={c.accent} onChange={(accent) => set({ accent })} presets={presets} />
      <PdfPages state={state} label={started ? "Your certificate" : "Sample certificate"} ratio={297 / 210} />
      {started && n > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button type="button" className="btn btn-sm btn-icon" disabled={index === 0} onClick={() => setAt(index - 1)} aria-label="Previous person">
            <Icon d={icons.left} />
          </button>
          <span className="min-w-0 truncate text-sm font-semibold">
            {index + 1} of {n}: {people.rows[index]?.name}
          </span>
          <button type="button" className="btn btn-sm btn-icon" disabled={index >= n - 1} onClick={() => setAt(index + 1)} aria-label="Next person">
            <Icon d={icons.right} />
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void together()}>
          <Icon d={icons.download} /> {n > 1 ? "One PDF, a page each" : "Download PDF"}
        </button>
        {n > 1 && (
          <button type="button" className="btn" disabled={!ready} onClick={() => void separate()}>
            <Icon d={icons.download} /> Separate PDFs (ZIP)
          </button>
        )}
        {progress && (
          <span className="flex items-center gap-2 text-sm font-semibold" role="status">
            <Spinner /> {progress}
            {progress.includes(" of ") && (
              <button type="button" className="btn btn-sm" onClick={() => { stop.current = true; }}>
                Stop
              </button>
            )}
          </span>
        )}
      </div>
      {!started && <p className="text-sm font-semibold" role="status">Showing a sample. Add your names and wording to download.</p>}
      {started && wrong.length > 0 && <ul className="text-sm font-semibold text-danger" role="alert">{wrong.map((w) => <li key={w}>{w}</li>)}</ul>}
      {started && notes.length > 0 && <ul className="text-sm font-semibold" role="status">{notes.map((w) => <li key={w}>{w}</li>)}</ul>}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog open={ask} title="Clear everything?" confirmLabel="Clear" destructive onConfirm={() => { setStored({ ...emptyCertificate, ...look }); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes the names, wording and pictures from this browser. The design stays as it is.
      </ConfirmDialog>
    </>
  );
}
