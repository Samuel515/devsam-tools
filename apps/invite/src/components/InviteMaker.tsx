import { useEffect, useMemo, useRef, useState } from "react";
import { downloadBlob } from "@devsam/ui/lib/files";
import { ConfirmDialog } from "@devsam/ui/react/ConfirmDialog";
import { Field, Group, Select, Workbench } from "@devsam/ui/react/form";
import { Icon, icons, Spinner, useStored } from "@devsam/ui/react/ui";
import { paint, prepare, toPdf, toPng } from "../lib/draw";
import { blankWords, design, designs, fileName, occasions, palette, palettes, sizes, START, started, type DesignId, type Invite, type OccasionId, type Placed, type SizeId, type Words } from "../lib/invite";

/** A small picture of a design, without words. */
function Thumb({ id, colours }: { id: DesignId; colours: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) paint(ref.current, { ...START, design: id, palette: colours }, { lines: [], rule: null, missing: [], tight: false }, 160);
  }, [id, colours]);
  return <canvas ref={ref} width={160} height={200} className="block w-full" aria-hidden="true" />;
}

export default function InviteMaker() {
  const [stored, setStored, loaded] = useStored<Invite>("devsam-invite", START);
  const i = useMemo(() => {
    const x = { ...START, ...stored };
    return { ...x, design: design(x.design).id, palette: palette(x.palette).id, size: sizes[x.size] ? x.size : START.size, occasion: occasions[x.occasion] ? x.occasion : START.occasion };
  }, [stored]);
  const set = (patch: Partial<Invite>) => setStored((x) => ({ ...START, ...x, ...patch }));
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [ask, setAsk] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const own = started(i);
  const sample = occasions[i.occasion].words;

  useEffect(() => {
    if (!loaded) return;
    let live = true;
    const t = setTimeout(() => {
      prepare(i).then(
        (p) => {
          if (!live || !canvas.current) return;
          paint(canvas.current, i, p, 900);
          setPlaced(p);
          setError("");
        },
        (e) => live && setError((e as Error).message),
      );
    }, 80);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [i, loaded]);

  const save = async (kind: "png" | "pdf") => {
    setBusy(kind);
    setError("");
    try {
      await new Promise((r) => setTimeout(r, 30));
      downloadBlob(await (kind === "png" ? toPng(i) : toPdf(i)), fileName(i, kind));
    } catch (e) {
      setError((e as Error).message || "The invitation couldn't be saved. Please try again.");
    } finally {
      setBusy("");
    }
  };
  const field = (key: keyof Words, label: string, rows?: number) => <Field label={label} rows={rows} value={i[key]} onChange={(v) => set({ [key]: v })} placeholder={sample[key]} />;

  const form = (
    <>
      <Select<OccasionId>
        label="What's the occasion?"
        value={i.occasion}
        onChange={(occasion) => {
          const d = design(occasions[occasion].design);
          // The look follows the occasion only while the sample is showing.
          set(own ? { occasion } : { occasion, design: d.id, palette: d.palette });
        }}
        options={(Object.keys(occasions) as OccasionId[]).map((value) => ({ value, label: occasions[value].name }))}
      />
      <Group title="Wording" open>
        {field("top", "First line")}
        {field("title", "Names or title")}
        {field("text", "What it's for", 2)}
        <div className="grid gap-4 sm:grid-cols-2">
          {field("date", "Date")}
          {field("time", "Time")}
        </div>
        {field("place", "Place", 2)}
        {field("note", "Dress code or note (optional)")}
        {field("reply", "How to reply (optional)")}
      </Group>
      <div className="flex flex-wrap gap-3">
        {!own && (
          <button type="button" className="btn btn-sm" onClick={() => set({ ...sample })}>
            Start from the sample
          </button>
        )}
        <button type="button" className="btn btn-sm" disabled={!own} onClick={() => setAsk(true)}>
          Clear the wording
        </button>
      </div>
    </>
  );

  const { w, h } = sizes[i.size];
  const preview = (
    <>
      <div role="group" aria-label="Design">
        <span className="field-label">Design</span>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 lg:grid-cols-4 xl:grid-cols-8">
          {designs.map((d) => (
            <button
              key={d.id}
              type="button"
              className="overflow-hidden rounded-lg border-2 border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg"
              aria-label={d.name}
              title={d.name}
              aria-pressed={i.design === d.id}
              onClick={() => set({ design: d.id })}
            >
              <Thumb id={d.id} colours={i.design === d.id ? i.palette : d.palette} />
            </button>
          ))}
        </div>
      </div>
      <div role="group" aria-label="Colours">
        <span className="field-label">Colours</span>
        <div className="flex flex-wrap gap-2">
          {palettes.map((p) => (
            <button
              key={p.id}
              type="button"
              className="size-9 rounded-lg border-[2.5px] border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg"
              style={{ background: `linear-gradient(135deg, ${p.bg} 50%, ${p.accent} 50%)` }}
              aria-label={p.name}
              title={p.name}
              aria-pressed={i.palette === p.id}
              onClick={() => set({ palette: p.id })}
            />
          ))}
        </div>
      </div>
      <Select<SizeId> label="Size" value={i.size} onChange={(size) => set({ size })} options={(Object.keys(sizes) as SizeId[]).map((value) => ({ value, label: sizes[value].name }))} />
      <canvas
        ref={canvas}
        width={900}
        height={Math.round((900 * h) / w)}
        role="img"
        aria-label={own ? `Your invitation, ${design(i.design).name} design` : "Sample invitation"}
        className="mx-auto block max-h-[34rem] max-w-full lg:max-h-[max(20rem,calc(100dvh-27rem))] rounded-lg border-2 border-ink"
        style={{ aspectRatio: `${w} / ${h}` }}
      />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-primary" disabled={!own || !!busy} onClick={() => void save("png")}>
          <Icon d={icons.download} /> Save picture
        </button>
        <button type="button" className="btn" disabled={!own || !!busy} onClick={() => void save("pdf")}>
          <Icon d={icons.download} /> Save PDF
        </button>
        {busy && (
          <span className="flex items-center gap-2 text-sm font-semibold" role="status">
            <Spinner /> Saving…
          </span>
        )}
      </div>
      <div className="space-y-1 text-sm font-semibold" role="status">
        {!own && <p>This is a sample. Type your own wording to save it.</p>}
        {own && placed?.tight && <p>There's a lot of wording, so the letters are small. Shorten it to make them larger.</p>}
        {placed && placed.missing.length > 0 && <p>These may look different in the picture, because the fonts here don't have them: {placed.missing.slice(0, 12).join(" ")}</p>}
      </div>
      {error && (
        <p className="text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </>
  );

  return (
    <>
      <Workbench form={form} preview={preview} />
      <ConfirmDialog open={ask} title="Clear the wording?" confirmLabel="Clear" destructive onConfirm={() => { set(blankWords); setAsk(false); }} onCancel={() => setAsk(false)}>
        This removes everything you typed from this browser. The design stays as it is.
      </ConfirmDialog>
    </>
  );
}
