import { useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Colours, Field, Group, Repeater, Select, Workbench } from "@devsam/ui/react/form";
import { LogoField } from "@devsam/ui/react/LogoField";
import { PdfPages, pdfBlob, usePdf } from "@devsam/ui/react/PdfPreview";
import { Icon, icons, Segmented, Spinner, useStored } from "@devsam/ui/react/ui";
import { downloadBlob } from "@devsam/ui/lib/files";
import { canvasToBlob, openPdf, renderPage } from "@devsam/ui/lib/pdf";
import type { Built } from "@devsam/ui/lib/pdfdoc";
import { currencies, emptyReceipt, lineTotal, getCurrency, money, nextNumber, problems, sampleReceipt, totals, type Receipt } from "../lib/receipt";
import { receiptFile, renderReceipt, type Layout, type Look } from "../lib/render";

const startLook: Look = { layout: "classic", paper: "a5", accent: "#1b5e3b" };
const presets = [
  { value: "#1b5e3b", name: "Green" },
  { value: "#1f3a5f", name: "Navy" },
  { value: "#111111", name: "Black" },
  { value: "#8a1c3b", name: "Wine" },
  { value: "#7a3b12", name: "Brown" },
  { value: "#4b2a7b", name: "Purple" },
];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Every page of the receipt as one PNG, sharp enough to zoom into on a phone. */
async function toPng(b: Built): Promise<Blob> {
  const doc = await openPdf(b.bytes.slice().buffer);
  try {
    const pages: HTMLCanvasElement[] = [];
    // Long receipts get a lower scale so the picture stays within what browsers can draw.
    const scale = Math.min(3, 12 / doc.numPages);
    for (let i = 1; i <= doc.numPages; i++) pages.push(await renderPage(await doc.getPage(i), scale));
    if (pages.length === 1) return await canvasToBlob(pages[0]!, "image/png");
    const c = document.createElement("canvas");
    c.width = Math.max(...pages.map((p) => p.width));
    c.height = pages.reduce((n, p) => n + p.height, 0);
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("Your browser couldn't create the image. Download the PDF instead.");
    let y = 0;
    for (const p of pages) {
      ctx.drawImage(p, 0, y);
      y += p.height;
    }
    return await canvasToBlob(c, "image/png");
  } finally {
    void doc.loadingTask.destroy();
  }
}

export default function ReceiptMaker() {
  const [stored, setReceipt, loaded] = useStored<Receipt>("devsam-receipt", emptyReceipt);
  const [storedLook, setLook] = useStored<Look>("devsam-receipt-look", startLook);
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const r = useMemo(() => ({ ...emptyReceipt, ...stored }), [stored]);
  const look = useMemo(() => ({ ...startLook, ...storedLook }), [storedLook]);
  const set = (patch: Partial<Receipt>) => setReceipt((x) => ({ ...emptyReceipt, ...x, ...patch }));
  const setL = (patch: Partial<Look>) => setLook((x) => ({ ...startLook, ...x, ...patch }));

  useEffect(() => {
    if (loaded) setReceipt((x) => (x.date ? x : { ...x, date: today() }));
  }, [loaded]);
  useEffect(() => {
    const f = new File([new Uint8Array(1)], "a.png", { type: "image/png" });
    setCanShare(typeof navigator.canShare === "function" && navigator.canShare({ files: [f] }));
  }, []);

  const started = !!r.business.trim() || r.items.some((i) => i.name.trim() || i.price.trim());
  const shown = started ? r : { ...sampleReceipt, date: r.date, currency: r.currency };
  const wrong = problems(r);
  const t = totals(r);
  const state = usePdf(loaded ? JSON.stringify([shown, look]) : null, () => renderReceipt(shown, look), 2);
  const built = state.built;
  const ready = started && !!built && !state.busy && !wrong.length && t.lines.length > 0 && !!r.business.trim();
  const { digits } = getCurrency(r.currency);

  const run = async (job: () => Promise<void>) => {
    setWorking(true);
    setError("");
    try {
      await job();
    } catch (e) {
      // Closing the share sheet isn't an error.
      if ((e as Error).name !== "AbortError") setError((e as Error).message || "Something went wrong. Please try again.");
    } finally {
      setWorking(false);
    }
  };

  const form = (
    <>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-sm" disabled={!started} onClick={() => set({ customer: "", items: [{ id: "i1", name: "", qty: "1", price: "" }], discount: "", delivery: "", paid: "", number: nextNumber(r.number), date: today() })}>
          <Icon d={icons.plus} /> Next receipt
        </button>
        <button type="button" className="btn btn-sm" disabled={!started} onClick={() => setAsk(true)}>
          Clear everything
        </button>
      </div>
      <p className="text-xs text-subtle">Next receipt keeps your business details and moves the receipt number up by one.</p>

      <Group title="Your business" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name" value={r.business} onChange={(business) => set({ business })} autoComplete="organization" />
          <Field label="Phone" value={r.phone} onChange={(phone) => set({ phone })} inputMode="tel" autoComplete="tel" />
        </div>
        <Field label="Address, email or social handle" value={r.address} onChange={(address) => set({ address })} rows={2} />
        <LogoField value={r.logo} onChange={(logo) => set({ logo })} />
      </Group>

      <Group title="Sale" open>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Customer (optional)" value={r.customer} onChange={(customer) => set({ customer })} />
          <Field label="Receipt number" value={r.number} onChange={(number) => set({ number })} />
          <div>
            <label className="field-label" htmlFor="r-date">Date</label>
            <input id="r-date" type="date" className="input" value={r.date} onChange={(e) => set({ date: e.target.value })} />
          </div>
          <Field label="Paid by" value={r.method} onChange={(method) => set({ method })} placeholder="Cash, bank transfer, POS" />
          <Select label="Currency" value={r.currency} onChange={(currency) => set({ currency })} options={currencies.map((c) => ({ value: c.code, label: `${c.symbol.trim()} ${c.name}` }))} />
        </div>
      </Group>

      <Group title="Items" note={t.lines.length ? String(t.lines.length) : ""} open>
        <Repeater name="Item" items={r.items} onChange={(items) => set({ items })} blank={{ name: "", qty: "1", price: "" }}>
          {(i, s) => {
            const total = lineTotal(i, digits);
            return (
              <div className="grid grid-cols-[1fr_2fr] gap-3 sm:grid-cols-[3fr_1fr_2fr]">
                <Field className="col-span-2 sm:col-span-1" label="Item" value={i.name} onChange={(name) => s({ name })} />
                <Field label="Quantity" value={i.qty} onChange={(qty) => s({ qty })} inputMode="decimal" />
                <Field label="Price each" value={i.price} onChange={(price) => s({ price })} inputMode="decimal" hint={total !== null ? `Comes to ${money(total, r.currency)}` : undefined} />
              </div>
            );
          }}
        </Repeater>
      </Group>

      <Group title="Discount, tax and delivery">
        <div className="flex flex-wrap items-end gap-3">
          <Field className="min-w-32 flex-1" label="Discount" value={r.discount} onChange={(discount) => set({ discount })} inputMode="decimal" />
          <Segmented label="Discount type" value={r.discountType} onChange={(discountType) => set({ discountType })} options={[{ value: "amount", label: "Amount" }, { value: "percent", label: "%" }]} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tax name" value={r.taxName} onChange={(taxName) => set({ taxName })} />
          <Field label="Tax rate (%)" value={r.tax} onChange={(tax) => set({ tax })} inputMode="decimal" />
          <Field label="Delivery" value={r.delivery} onChange={(delivery) => set({ delivery })} inputMode="decimal" />
        </div>
        <p className="text-xs text-subtle">Tax is added after the discount and isn't charged on delivery. Only add tax if your business is registered to collect it.</p>
      </Group>

      <Group title="Payment and note" open>
        <Field label="Amount paid" value={r.paid} onChange={(paid) => set({ paid })} inputMode="decimal" hint="Leave empty if it's paid in full. Enter a smaller amount to show a balance." />
        <Field label="Note at the bottom" value={r.note} onChange={(note) => set({ note })} rows={2} />
      </Group>
    </>
  );

  const preview = (
    <>
      <div className="flex flex-wrap gap-x-4 gap-y-3">
        <div>
          <span className="field-label">Layout</span>
          <Segmented<Layout> label="Layout" value={look.layout} onChange={(layout) => setL({ layout })} options={[{ value: "classic", label: "Classic" }, { value: "bold", label: "Bold" }, { value: "slip", label: "Slip" }]} />
        </div>
        {look.layout !== "slip" && (
          <div>
            <span className="field-label">Paper</span>
            <Segmented label="Paper" value={look.paper} onChange={(paper) => setL({ paper })} options={[{ value: "a5", label: "A5" }, { value: "a4", label: "A4" }]} />
          </div>
        )}
      </div>
      <Colours label="Colour" value={look.accent} onChange={(accent) => setL({ accent })} presets={presets} />

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!ready} onClick={() => built && downloadBlob(pdfBlob(built), receiptFile(r, "pdf"))}>
          <Icon d={icons.download} /> PDF
        </button>
        <button type="button" className="btn" disabled={!ready || working} onClick={() => void run(async () => { if (built) downloadBlob(await toPng(built), receiptFile(r, "png")); })}>
          {working ? <Spinner /> : <Icon d={icons.download} />} Image
        </button>
        {canShare && (
          <button type="button" className="btn" disabled={!ready || working} onClick={() => void run(async () => { if (built) await navigator.share({ files: [new File([await toPng(built)], receiptFile(r, "png"), { type: "image/png" })] }); })}>
            Share
          </button>
        )}
        {started && !wrong.length && <span className="font-bold">Total {money(t.total, r.currency)}</span>}
      </div>
      <div role="status" className="text-sm font-semibold">
        {!started ? "Showing a sample. Fill in your sale to download." : !r.business.trim() ? "Add your business name to download." : !t.lines.length && !wrong.length ? "Add an item to download." : ""}
      </div>
      {started && wrong.length > 0 && (
        <ul className="text-sm font-semibold text-danger" role="alert">
          {wrong.map((w) => <li key={w}>{w}</li>)}
        </ul>
      )}
      {error && <p className="text-sm font-semibold text-danger" role="alert">{error}</p>}
      <div className={look.layout === "slip" ? "mx-auto max-w-72" : ""}>
        <PdfPages state={state} label={started ? "Your receipt" : "Sample receipt"} />
      </div>
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog open={ask} title="Clear everything?" confirmLabel="Clear" destructive onConfirm={() => { setReceipt({ ...emptyReceipt, date: today() }); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes your business details and this receipt from this browser.
      </ConfirmDialog>
    </>
  );
}
