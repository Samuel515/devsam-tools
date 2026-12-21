import { useMemo, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Colours, Field, Group, Select, Workbench } from "@devsam/ui/react/form";
import { LogoField } from "@devsam/ui/react/LogoField";
import { PdfPages, pdfBlob, usePdf } from "@devsam/ui/react/PdfPreview";
import { Icon, icons, Segmented, useStored } from "@devsam/ui/react/ui";
import { downloadBlob } from "@devsam/ui/lib/files";
import { DOCX, renderDocx } from "../lib/docx";
import { emptyLetterhead, fonts, letterheadFile, renderPdf, sampleLetterhead, started as hasDetails, type FontKey, type Layout, type Letterhead } from "../lib/letterhead";

const presets = [
  { value: "#1f3a5f", name: "Navy" },
  { value: "#111111", name: "Black" },
  { value: "#0f5c5c", name: "Teal" },
  { value: "#1b5e3b", name: "Green" },
  { value: "#8a1c3b", name: "Wine" },
  { value: "#4b2a7b", name: "Purple" },
];

export default function LetterheadMaker() {
  const [stored, setStored, loaded] = useStored<Letterhead>("devsam-letterhead", emptyLetterhead);
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState("");
  const l = useMemo(() => ({ ...emptyLetterhead, ...stored }), [stored]);
  const set = (patch: Partial<Letterhead>) => setStored((x) => ({ ...emptyLetterhead, ...x, ...patch }));

  const started = hasDetails(l);
  const look = { layout: l.layout, font: l.font, accent: l.accent, paper: l.paper };
  const shown = started ? l : { ...sampleLetterhead, ...look };
  const state = usePdf(loaded ? JSON.stringify(shown) : null, () => renderPdf(shown), 1.6);
  const named = !!(l.company.trim() || l.logo);
  const ready = named && !!state.built && !state.busy;

  const word = () => {
    setError("");
    try {
      downloadBlob(new Blob([renderDocx(l) as BlobPart], { type: DOCX }), letterheadFile(l, "docx"));
    } catch (e) {
      setError((e as Error).message || "The Word file couldn't be made. Please try again.");
    }
  };

  const form = (
    <>
      <Group title="Your company" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company" value={l.company} onChange={(company) => set({ company })} autoComplete="organization" />
          <Field label="Tagline (optional)" value={l.tagline} onChange={(tagline) => set({ tagline })} />
          <Field label="Phone" value={l.phone} onChange={(phone) => set({ phone })} inputMode="tel" autoComplete="tel" />
          <Field label="Email" value={l.email} onChange={(email) => set({ email })} inputMode="email" autoComplete="email" />
          <Field label="Website" value={l.website} onChange={(website) => set({ website })} inputMode="url" placeholder="example.com" />
          <Field label="Address" value={l.address} onChange={(address) => set({ address })} />
        </div>
        <LogoField value={l.logo} onChange={(logo) => set({ logo })} max={900} />
      </Group>
      <Group title="Footer" open>
        <Field label="Small print at the bottom" rows={2} value={l.footer} onChange={(footer) => set({ footer })} placeholder="Registered company name, registration number, directors" />
      </Group>
      <Group title="Letter (optional)">
        <Field label="Write a letter now" rows={10} value={l.letter} onChange={(letter) => set({ letter })} hint="Leave this empty for a blank letterhead. Put ** around words to make them bold." />
      </Group>
      <button type="button" className="btn btn-sm" disabled={!started && !l.letter.trim()} onClick={() => setAsk(true)}>
        Clear details
      </button>
    </>
  );

  const preview = (
    <>
      <div>
        <span className="field-label">Layout</span>
        <Segmented<Layout> label="Layout" value={l.layout} onChange={(layout) => set({ layout })} options={[{ value: "left", label: "Left" }, { value: "centred", label: "Centred" }, { value: "split", label: "Split" }, { value: "band", label: "Band" }]} />
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        <Select<FontKey> className="w-40" label="Font" value={l.font} onChange={(font) => set({ font })} options={(Object.keys(fonts) as FontKey[]).map((k) => ({ value: k, label: fonts[k].name }))} />
        <Select className="w-32" label="Paper" value={l.paper} onChange={(paper) => set({ paper })} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />
      </div>
      <Colours label="Colour" value={l.accent} onChange={(accent) => set({ accent })} presets={presets} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={word}>
          <Icon d={icons.download} /> Word file
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => state.built && downloadBlob(pdfBlob(state.built), letterheadFile(l, "pdf"))}>
          <Icon d={icons.download} /> PDF
        </button>
      </div>
      {!named && <p className="text-sm font-semibold" role="status">{started ? "Add a company name or logo to download." : "Showing a sample. Fill in your details to download."}</p>}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      <PdfPages state={state} label={started ? "Your letterhead" : "Sample letterhead"} />
      <p className="text-xs text-subtle">The preview shows the PDF. The Word file uses {fonts[l.font].word}, so its text can look slightly different.</p>
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog open={ask} title="Clear your details?" confirmLabel="Clear" destructive onConfirm={() => { setStored({ ...emptyLetterhead, ...look }); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes your company details, logo and letter from this browser.
      </ConfirmDialog>
    </>
  );
}
