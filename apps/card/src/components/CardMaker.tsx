import { useMemo, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Colours, Field, Group, Select, Workbench } from "@devsam/ui/react/form";
import { LogoField } from "@devsam/ui/react/LogoField";
import { PdfPages, pdfBlob, usePdf } from "@devsam/ui/react/PdfPreview";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { celebrateResult } from "@devsam/ui/lib/celebrate";
import { downloadBlob } from "@devsam/ui/lib/files";
import type { Family } from "@devsam/ui/lib/pdfdoc";
import { cardFile, designs, emptyCard, problems, renderCard, sampleCard, sizes, type Back, type BuiltCard, type Card, type Design } from "../lib/card";

const presets = [
  { value: "#1f3a5f", name: "Navy" },
  { value: "#111111", name: "Black" },
  { value: "#0f5c5c", name: "Teal" },
  { value: "#1b5e3b", name: "Green" },
  { value: "#8a1c3b", name: "Wine" },
  { value: "#f2b705", name: "Yellow" },
];
const fontNames: { value: Family; label: string }[] = [
  { value: "lato", label: "Lato" },
  { value: "fira", label: "Fira Sans" },
  { value: "carlito", label: "Carlito" },
  { value: "gentium", label: "Gentium (serif)" },
];
/** Smaller print than this is hard to read on a card. */
const READABLE = 6;

export default function CardMaker() {
  const [stored, setStored, loaded] = useStored<Card>("devsam-card", emptyCard);
  const [paper, setPaper] = useState<"a4" | "letter">("a4");
  const [ask, setAsk] = useState(false);
  const [working, setWorking] = useState<"" | "print" | "sheet">("");
  const [error, setError] = useState("");
  const c = useMemo(() => ({ ...emptyCard, ...stored }), [stored]);
  const set = (patch: Partial<Card>) => setStored((x) => ({ ...emptyCard, ...x, ...patch }));

  const started = [c.name, c.title, c.company, c.tagline, c.phone, c.email, c.website, c.address, c.logo].some((x) => x.trim());
  const look = { design: c.design, font: c.font, accent: c.accent, size: c.size, back: c.back, qr: c.qr };
  const shown = started ? c : { ...sampleCard, ...look };
  const wrong = problems(c);
  // A QR code that can't be made yet is left off the preview.
  const drawn: Card = started && wrong.length && c.back === "qr" ? { ...shown, back: "none" } : shown;
  const state = usePdf(loaded ? JSON.stringify(drawn) : null, () => renderCard(drawn, "screen"), 3);
  const smallest = (state.built as BuiltCard | null)?.smallest ?? 99;
  const ready = started && !wrong.length && !!state.built && !state.busy && !working;

  const download = async (output: "print" | "sheet") => {
    setWorking(output);
    setError("");
    try {
      downloadBlob(pdfBlob(await renderCard(c, output, paper)), cardFile(c, output));
      celebrateResult();
    } catch (e) {
      setError((e as Error).message || "The PDF couldn't be made. Please try again.");
    } finally {
      setWorking("");
    }
  };

  const form = (
    <>
      <Group title="Details" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={c.name} onChange={(name) => set({ name })} autoComplete="name" />
          <Field label="Role" value={c.title} onChange={(title) => set({ title })} autoComplete="organization-title" />
          <Field label="Company" value={c.company} onChange={(company) => set({ company })} autoComplete="organization" />
          <Field label="Tagline (optional)" value={c.tagline} onChange={(tagline) => set({ tagline })} />
          <Field label="Phone" value={c.phone} onChange={(phone) => set({ phone })} inputMode="tel" autoComplete="tel" />
          <Field label="Email" value={c.email} onChange={(email) => set({ email })} inputMode="email" autoComplete="email" />
          <Field label="Website" value={c.website} onChange={(website) => set({ website })} inputMode="url" placeholder="example.com" />
          <Field label="Address" value={c.address} onChange={(address) => set({ address })} />
        </div>
        <LogoField value={c.logo} onChange={(logo) => set({ logo })} />
      </Group>
      <Group title="Back of the card" open>
        <Segmented<Back> label="Back" value={c.back} onChange={(back) => set({ back })} options={[{ value: "none", label: "None" }, { value: "brand", label: "Company" }, { value: "qr", label: "QR code" }]} />
        {c.back === "qr" && <Select label="Scanning it" value={c.qr} onChange={(qr) => set({ qr })} options={[{ value: "contact", label: "Saves your contact" }, { value: "website", label: "Opens your website" }]} />}
      </Group>
      <button type="button" className="btn btn-sm" disabled={!started} onClick={() => setAsk(true)}>
        Clear details
      </button>
    </>
  );

  const preview = (
    <>
      <Select<Design> className="max-w-60" label="Design" value={c.design} onChange={(design) => set({ design })} options={designs.map((d) => ({ value: d.id, label: d.name }))} />
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        <Select<Family> className="w-44" label="Font" value={c.font} onChange={(font) => set({ font })} options={fontNames} />
        <Select className="w-44" label="Size" value={c.size} onChange={(size) => set({ size })} options={[{ value: "eu", label: sizes.eu.label }, { value: "us", label: sizes.us.label }]} />
      </div>
      <Colours label="Colour" value={c.accent} onChange={(accent) => set({ accent })} presets={presets} />

      <div className="mx-auto max-w-md">
        <PdfPages state={state} label={started ? "Your card" : "Sample card"} ratio={85 / 55} />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => void download("print")}>
          {working === "print" ? <Spinner /> : <Icon d={icons.download} />} PDF for a print shop
        </button>
        <button type="button" className="btn" disabled={!ready} onClick={() => void download("sheet")}>
          {working === "sheet" ? <Spinner /> : <Icon d={icons.download} />} Sheet of 10
        </button>
        {c.size === "us" && <Select label="Sheet paper" value={paper} onChange={setPaper} options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }]} />}
      </div>
      {!started && <p className="text-sm font-semibold" role="status">Showing a sample. Fill in your details to download.</p>}
      {started && wrong.length > 0 && (
        <ul className="text-sm font-semibold text-danger" role="alert">
          {wrong.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
      {started && smallest < READABLE && <p className="text-sm font-semibold" role="status">Some text had to shrink below 6 pt to fit. Shorten a detail or try another design.</p>}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      <p className="text-xs text-subtle">The print shop PDF has extra colour around the edges for cutting. The preview shows the finished card.</p>
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog open={ask} title="Clear your details?" confirmLabel="Clear" destructive onConfirm={() => { setStored({ ...emptyCard, ...look }); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes your details and logo from this browser. The design stays as it is.
      </ConfirmDialog>
    </>
  );
}
