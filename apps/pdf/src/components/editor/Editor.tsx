import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { baseName, uid } from "@devsam/ui/lib/files";
import { decodeImage, IMAGE_ACCEPT, resizeCanvas } from "@devsam/ui/lib/image";
import { ErrorNote, FileBar, PdfDrop, savePdf, usePdf } from "../tools/common";
import { Page } from "./Page";
import { SignatureDialog, type Signature } from "./SignatureDialog";
import { exportPdf } from "./export";
import { readFields } from "./forms";
import { redactPdf } from "./redact";
import { COLORS, FONTS, HIGHLIGHTS, measureText, type BoxItem, type Field, type FieldValues, type FontKey, type Item, type TextItem, type Tool } from "./types";

type Start = "edit" | "sign" | "forms" | "redact";

const I = {
  select: "M4 3l15 8.5-6.5 1.5L9.5 19z",
  text: "M5 6V4h14v2M12 4v16M9 20h6",
  sign: "M3 17c3-3 5-9 7-9s-1 9 2 9 3-5 5-5 2 3 4 3M3 21h18",
  image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01",
  whiteout: "M20 20H8l-5-5L14 4l7 7-7 7M9 9l6 6",
  highlight: "M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4",
  rect: "M4 5h16v14H4z",
  ellipse: "M12 5c4.4 0 8 3.1 8 7s-3.6 7-8 7-8-3.1-8-7 3.6-7 8-7z",
  line: "M5 19 19 5",
  check: "M5 12.5l4.5 4.5L19 7",
  cross: "M6 6l12 12M18 6 6 18",
  date: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  redact: "M4 6h16v5H4zM4 14h10v4H4z",
  undo: "M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3",
  redo: "M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3",
  zoomIn: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M11 8v6M8 11h6",
  zoomOut: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5M8 11h6",
  duplicate: "M9 9h11v11H9zM5 15H4V4h11v1",
};

type ToolDef = { tool: Tool | "signature" | "image"; label: string; icon: string; short?: boolean };

const EDIT_TOOLS: ToolDef[] = [
  { tool: "select", label: "Select", icon: I.select },
  { tool: "text", label: "Text", icon: I.text },
  { tool: "signature", label: "Sign", icon: I.sign },
  { tool: "image", label: "Image", icon: I.image },
  { tool: "whiteout", label: "Whiteout", icon: I.whiteout },
  { tool: "highlight", label: "Highlight", icon: I.highlight },
  { tool: "rect", label: "Rectangle", icon: I.rect, short: true },
  { tool: "ellipse", label: "Ellipse", icon: I.ellipse, short: true },
  { tool: "line", label: "Line", icon: I.line, short: true },
  { tool: "check", label: "Tick", icon: I.check, short: true },
  { tool: "cross", label: "Cross", icon: I.cross, short: true },
  { tool: "date", label: "Date", icon: I.date, short: true },
];
const REDACT_TOOLS: ToolDef[] = [
  { tool: "select", label: "Select", icon: I.select },
  { tool: "redact", label: "Redact area", icon: I.redact },
];

type Defaults = {
  font: FontKey;
  size: number;
  bold: boolean;
  color: string;
  stroke: string;
  fill: string | null;
  strokeWidth: number;
  whiteout: string;
  highlight: string;
  redact: string;
};

const today = () => new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());

export default function Editor({ start }: { start: Start }) {
  const { loaded, error, busy, open, reset } = usePdf();
  const [sizes, setSizes] = useState<{ w: number; h: number }[]>([]);
  const [fields, setFields] = useState<Field[]>([]);
  const [values, setValues] = useState<FieldValues>({});
  const [showFields, setShowFields] = useState(true);
  const [items, setItemsState] = useState<Item[]>([]);
  const itemsRef = useRef<Item[]>([]);
  const history = useRef<{ past: Item[][]; future: Item[][]; base: Item[] }>({ past: [], future: [], base: [] });
  const [, setVersion] = useState(0);
  const [tool, setTool] = useState<Tool>(start === "redact" ? "redact" : "select");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [sigOpen, setSigOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [d, setD] = useState<Defaults>({
    font: "helv",
    size: 14,
    bold: false,
    color: "#111111",
    stroke: "#dc2626",
    fill: null,
    strokeWidth: 2,
    whiteout: "#ffffff",
    highlight: HIGHLIGHTS[0]!,
    redact: "#000000",
  });
  const area = useRef<HTMLDivElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);

  // ---------- Loading ----------
  useEffect(() => {
    if (!loaded) return;
    let cancelled = false;
    (async () => {
      const s: { w: number; h: number }[] = [];
      for (let i = 1; i <= loaded.doc.numPages; i++) {
        const vp = (await loaded.doc.getPage(i)).getViewport({ scale: 1 });
        s.push({ w: vp.width, h: vp.height });
      }
      if (cancelled) return;
      setSizes(s);
      if (start !== "redact") {
        const f = await readFields(loaded.buf, loaded.doc);
        if (cancelled) return;
        setFields(f.fields);
        setValues(f.values);
      }
      if (start === "sign") setSigOpen(true);
      if (start === "forms") setTool("select");
    })();
    return () => {
      cancelled = true;
    };
  }, [loaded, start]);

  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e!.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [loaded]);

  const fit = useMemo(() => {
    const maxW = Math.max(...sizes.map((s) => s.w), 1);
    const room = Math.max(200, width - (width < 640 ? 16 : 48));
    return Math.min(1.6, room / maxW);
  }, [sizes, width]);
  const scale = fit * zoom;

  // ---------- History ----------
  const setItems = (next: Item[], commit: boolean) => {
    itemsRef.current = next;
    setItemsState(next);
    if (commit) {
      const h = history.current;
      h.past.push(h.base);
      if (h.past.length > 100) h.past.shift();
      h.future = [];
      h.base = next;
      setVersion((v) => v + 1);
    }
  };
  const undo = useCallback(() => {
    const h = history.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(h.base);
    h.base = prev;
    itemsRef.current = prev;
    setItemsState(prev);
    setSelectedId(null);
    setEditingId(null);
    setVersion((v) => v + 1);
  }, []);
  const redo = useCallback(() => {
    const h = history.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(h.base);
    h.base = next;
    itemsRef.current = next;
    setItemsState(next);
    setVersion((v) => v + 1);
  }, []);

  const add = (it: Item, edit = false) => {
    setItems([...itemsRef.current, it], !edit);
    setSelectedId(it.id);
    setEditingId(edit ? it.id : null);
    setTool(start === "redact" ? "redact" : "select");
  };
  const change = (id: string, patch: Partial<Item>, commit: boolean) => {
    setItems(
      itemsRef.current.map((x) => (x.id === id ? ({ ...x, ...patch } as Item) : x)),
      commit,
    );
  };
  const remove = (id: string) => {
    setItems(itemsRef.current.filter((x) => x.id !== id), true);
    setSelectedId(null);
    setEditingId(null);
  };
  const duplicate = (id: string) => {
    const it = itemsRef.current.find((x) => x.id === id);
    if (!it) return;
    const copy = { ...it, id: uid(), x: it.x + 12, y: it.y + 12 } as Item;
    setItems([...itemsRef.current, copy], true);
    setSelectedId(copy.id);
  };

  // Finishing a text edit: drop empty boxes, otherwise record the change.
  const finishEditing = (id: string | null) => {
    if (id === null && editingId) {
      const it = itemsRef.current.find((x) => x.id === editingId);
      if (it?.kind === "text" && !it.text.trim()) {
        setItems(itemsRef.current.filter((x) => x.id !== editingId), false);
        history.current.base = itemsRef.current;
        setSelectedId(null);
      }
    }
    setEditingId(id);
  };

  // ---------- Creating ----------
  const create = (page: number, t: Tool, box: { x: number; y: number; w: number; h: number }, dragged: boolean) => {
    const id = uid();
    if (t === "text" || t === "date") {
      const text = t === "date" ? today() : "";
      const base = { font: d.font, size: d.size, bold: d.bold, text };
      const m = measureText({ ...base, text: text || "M" });
      add({ id, page, kind: "text", ...base, color: d.color, x: box.x, y: box.y - d.size * 0.6, w: m.w, h: m.h }, t === "text");
      return;
    }
    if (t === "check" || t === "cross") {
      const s = 16;
      add({ id, page, kind: t, stroke: t === "check" ? "#16a34a" : "#dc2626", x: box.x - s / 2, y: box.y - s / 2, w: s, h: s });
      return;
    }
    if (t === "line") {
      const b = dragged ? box : { x: box.x, y: box.y, w: 120, h: 0 };
      add({ id, page, kind: "line", stroke: d.stroke, strokeWidth: d.strokeWidth, ...b });
      return;
    }
    const DEFAULT: Record<string, [number, number]> = { whiteout: [120, 22], highlight: [140, 14], rect: [120, 70], ellipse: [90, 90], redact: [140, 18] };
    const [dw, dh] = DEFAULT[t] ?? [100, 50];
    const b = dragged ? box : { x: box.x - dw / 2, y: box.y - dh / 2, w: dw, h: dh };
    const kind = t as BoxItem["kind"];
    const fill = kind === "whiteout" ? d.whiteout : kind === "highlight" ? d.highlight : kind === "redact" ? d.redact : d.fill;
    const stroke = kind === "rect" || kind === "ellipse" ? d.stroke : null;
    add({ id, page, kind, fill, stroke, strokeWidth: d.strokeWidth, ...b });
  };

  /** The page nearest the middle of the screen, and the visible centre of it. */
  const visibleSpot = () => {
    let best = { page: 0, x: 100, y: 100, dist: Infinity };
    area.current?.querySelectorAll<HTMLElement>("[data-page]").forEach((el) => {
      const r = el.getBoundingClientRect();
      const cy = window.innerHeight / 2;
      const dist = r.top > cy ? r.top - cy : r.bottom < cy ? cy - r.bottom : 0;
      if (dist < best.dist) {
        const top = Math.max(r.top, 80);
        const bottom = Math.min(r.bottom, window.innerHeight);
        best = { page: Number(el.dataset.page), x: r.width / 2 / scale, y: ((top + bottom) / 2 - r.top) / scale, dist };
      }
    });
    return best;
  };

  const placeImage = (src: string, w: number, h: number, kind: "image" | "signature", png: boolean) => {
    const spot = visibleSpot();
    const size = sizes[spot.page] ?? { w: 595, h: 842 };
    const width = Math.min(kind === "signature" ? 160 : 220, size.w * 0.5);
    const height = (width * h) / w;
    add({ id: uid(), page: spot.page, kind, src, png, x: spot.x - width / 2, y: Math.max(0, spot.y - height / 2), w: width, h: height });
  };

  const onSignature = (s: Signature) => {
    setSigOpen(false);
    placeImage(s.src, s.w, s.h, "signature", true);
  };

  const onImageFile = async (file?: File) => {
    if (!file) return;
    try {
      const dec = await decodeImage(file);
      const k = Math.min(1, 2000 / Math.max(dec.width, dec.height));
      const c = k < 1 ? resizeCanvas(dec.canvas, Math.round(dec.width * k), Math.round(dec.height * k)) : dec.canvas;
      const png = /png|gif|webp|svg/i.test(file.type) || /\.(png|gif|webp|svg)$/i.test(file.name);
      placeImage(c.toDataURL(png ? "image/png" : "image/jpeg", 0.9), c.width, c.height, "image", png);
    } catch (e) {
      setSaveError((e as Error).message);
    }
  };

  const pickTool = (t: ToolDef["tool"]) => {
    finishEditing(null);
    if (t === "signature") return setSigOpen(true);
    if (t === "image") return imageInput.current?.click();
    setTool(t);
    if (t !== "select") setSelectedId(null);
  };

  // ---------- Keyboard ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, dialog, [contenteditable]")) return;
      if (!loaded) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        return e.shiftKey ? redo() : undo();
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        return redo();
      }
      if (e.key === "Escape") {
        setSelectedId(null);
        setTool(start === "redact" ? "redact" : "select");
        return;
      }
      if (!selectedId) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(selectedId);
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const it = itemsRef.current.find((x) => x.id === selectedId);
        if (!it) return;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        change(selectedId, { x: it.x + dx, y: it.y + dy }, true);
      } else if (e.key === "Enter" && itemsRef.current.find((x) => x.id === selectedId)?.kind === "text") {
        e.preventDefault();
        setEditingId(selectedId);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, selectedId, undo, redo, start]);

  // Don't lose work by accident.
  const dirty = items.length > 0 || Object.keys(values).length > 0;
  useEffect(() => {
    if (!loaded || !items.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [loaded, items.length]);

  // ---------- Saving ----------
  const download = async () => {
    if (!loaded) return;
    finishEditing(null);
    setSaving(true);
    setSaveError("");
    try {
      const bytes =
        start === "redact"
          ? await redactPdf(loaded.buf, loaded.doc, itemsRef.current)
          : await exportPdf(loaded.buf, loaded.doc, itemsRef.current.filter((x) => x.kind !== "text" || x.text.trim()), fields, values);
      const suffix = start === "redact" ? "redacted" : start === "sign" ? "signed" : start === "forms" ? "filled" : "edited";
      savePdf(bytes, `${baseName(loaded.file.name)}-${suffix}.pdf`);
    } catch (e) {
      const msg = (e as Error).message ?? "";
      setSaveError(
        /WinAnsi|cannot encode/i.test(msg)
          ? "A form field contains characters the form's font can't show (such as ₦ or emoji). Remove them from the form fields, or type that text with the Text tool instead."
          : msg || "The PDF couldn't be saved.",
      );
    } finally {
      setSaving(false);
    }
  };

  const selected = items.find((x) => x.id === selectedId) ?? null;

  // ---------- Properties ----------
  const setDefault = (patch: Partial<Defaults>) => setD((x) => ({ ...x, ...patch }));
  const apply = (patch: Partial<Item>, defaults: Partial<Defaults>) => {
    setDefault(defaults);
    if (!selected) return;
    let next = { ...selected, ...patch } as Item;
    if (next.kind === "text") next = { ...next, ...measureText(next as TextItem) };
    setItems(itemsRef.current.map((x) => (x.id === selected.id ? next : x)), true);
  };

  if (!loaded) {
    const titles: Record<Start, string> = {
      edit: "Drop the PDF you want to edit",
      sign: "Drop the PDF you want to sign",
      forms: "Drop the PDF form you want to fill in",
      redact: "Drop the PDF you want to redact",
    };
    return (
      <div className="p-3 sm:p-5">
        <PdfDrop open={open} busy={busy} error={error} title={titles[start]} />
      </div>
    );
  }

  const tools = start === "redact" ? REDACT_TOOLS : EDIT_TOOLS;
  const propsKind: Item["kind"] | Tool | null = selected?.kind ?? (tool === "select" ? null : tool);
  const h = history.current;

  return (
    <div>
      <div className="p-3 sm:p-4">
        <FileBar
          file={loaded.file}
          pages={loaded.doc.numPages}
          onReset={() => {
            if (dirty && !confirm("Discard your changes and choose another PDF?")) return;
            setItems([], false);
            history.current = { past: [], future: [], base: [] };
            setFields([]);
            setValues({});
            setSizes([]);
            reset();
          }}
        />
      </div>

      {/* Toolbar */}
      <div className="sticky top-16 z-30 border-y border-line bg-elev/95 backdrop-blur">
        <div className="flex items-center">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2 py-1.5 sm:px-3">
          {tools.map((t) => (
            <ToolButton key={t.tool} label={t.label} icon={t.icon} active={t.tool === tool} short={t.short} onClick={() => pickTool(t.tool)} />
          ))}
          <span className="mx-1 h-6 w-px shrink-0 bg-line" />
          <IconButton label="Undo (Ctrl+Z)" icon={I.undo} disabled={!h.past.length} onClick={undo} />
          <IconButton label="Redo (Ctrl+Y)" icon={I.redo} disabled={!h.future.length} onClick={redo} />
          <span className="mx-1 h-6 w-px shrink-0 bg-line" />
          <IconButton label="Zoom out" icon={I.zoomOut} disabled={zoom <= 0.5} onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} />
          <button type="button" className="btn btn-ghost btn-sm shrink-0 px-1.5 font-mono text-xs" onClick={() => setZoom(1)} title="Fit to width">
            {Math.round(zoom * 100)}%
          </button>
          <IconButton label="Zoom in" icon={I.zoomIn} disabled={zoom >= 3} onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))} />
        </div>
        {/* Outside the scrolling strip so it's always in reach on phones. */}
        <div className="shrink-0 border-l border-line px-2 sm:px-3">
          <button type="button" className="btn btn-primary btn-sm" onClick={() => void download()} disabled={saving} aria-label={start === "redact" ? "Redact and download" : "Download PDF"}>
            {saving ? <Spinner /> : <Icon d={icons.download} />}
            <span className="hidden sm:inline">{start === "redact" ? "Redact & download" : "Download"}</span>
          </button>
        </div>
        </div>

        {/* Contextual properties */}
        {propsKind && (
          <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line px-3 py-1.5 text-sm">
            <Properties kind={propsKind} item={selected} d={d} apply={apply} />
            {selected && (
              <div className="ml-auto flex gap-1">
                <IconButton label="Duplicate" icon={I.duplicate} onClick={() => duplicate(selected.id)} />
                <IconButton label="Delete" icon={icons.trash} onClick={() => remove(selected.id)} />
              </div>
            )}
          </div>
        )}
      </div>

      {fields.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sky-500/10 px-3 py-2 text-sm">
          <span>
            This PDF has {new Set(fields.map((f) => f.name)).size} fillable fields, highlighted in blue. Click one to fill it in.
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowFields((s) => !s)}>
            {showFields ? "Hide fields" : "Show fields"}
          </button>
        </div>
      )}
      {start === "forms" && sizes.length > 0 && fields.length === 0 && (
        <div className="border-b border-line bg-hover px-3 py-2 text-sm">
          This form has no fillable fields. Use <strong>Text</strong> to type on the lines, and <strong>Tick</strong> or <strong>Date</strong> for the rest.
        </div>
      )}
      {start === "redact" && (
        <div className="border-b border-line bg-hover px-3 py-2 text-sm">
          Drag boxes over anything private. When you download, those pages are rebuilt so the hidden content is removed for good.
        </div>
      )}
      {saveError && (
        <div className="px-3">
          <ErrorNote>{saveError}</ErrorNote>
        </div>
      )}

      <div ref={area} className="rounded-b-2xl bg-sunken px-2 py-5 sm:px-6" onPointerDown={(e) => e.target === e.currentTarget && setSelectedId(null)}>
        {sizes.length === 0 ? (
          <div className="grid h-64 place-items-center">
            <Spinner className="size-6 text-accent" />
          </div>
        ) : (
          <div className="space-y-6 overflow-x-auto">
            {sizes.map((s, i) => (
              <div key={i}>
                <Page
                  doc={loaded.doc}
                  index={i}
                  size={s}
                  scale={scale}
                  items={items.filter((x) => x.page === i)}
                  fields={fields.filter((f) => f.page === i)}
                  values={values}
                  showFields={showFields}
                  tool={tool}
                  selectedId={selectedId}
                  editingId={editingId}
                  onCreate={create}
                  onSelect={(id) => {
                    if (id !== editingId) finishEditing(null);
                    setSelectedId(id);
                  }}
                  onChange={change}
                  onEdit={finishEditing}
                  onDelete={remove}
                  onValue={(name, v) => setValues((x) => ({ ...x, [name]: v }))}
                />
                <p className="mt-2 text-center font-mono text-xs text-subtle">
                  {i + 1} / {sizes.length}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      <input ref={imageInput} type="file" accept={IMAGE_ACCEPT} className="sr-only" tabIndex={-1} onChange={(e) => { void onImageFile(e.target.files?.[0]); e.target.value = ""; }} />
      <SignatureDialog open={sigOpen} onClose={() => setSigOpen(false)} onPick={onSignature} />
    </div>
  );
}

function ToolButton({ label, icon, active, short, onClick }: { label: string; icon: string; active: boolean; short?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={label}
      className={`relative flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[0.8125rem] transition-colors ${active ? "bg-accent-soft text-accent" : "text-muted hover:bg-hover hover:text-fg"}`}
    >
      <Icon d={icon} className="size-[18px]" />
      {!short && <span className="hidden lg:inline">{label}</span>}
      {short && <span className="sr-only">{label}</span>}
      {!short && <span className="sr-only lg:hidden">{label}</span>}
    </button>
  );
}

function IconButton({ label, icon, disabled, onClick }: { label: string; icon: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-hover hover:text-fg disabled:opacity-35" onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Icon d={icon} className="size-[18px]" />
    </button>
  );
}

function Swatches({ colors, value, onChange, label, none }: { colors: string[]; value: string | null; onChange: (c: string | null) => void; label: string; none?: boolean }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <span className="text-xs text-subtle">{label}</span>
      {none && (
        <button type="button" onClick={() => onChange(null)} aria-label="None" title="None" className={`relative size-6 overflow-hidden rounded-full border-2 bg-white ${value === null ? "border-accent" : "border-line"}`}>
          <span className="absolute top-1/2 left-1/2 h-[2px] w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-red-500" />
        </button>
      )}
      {colors.map((c) => (
        <button key={c} type="button" onClick={() => onChange(c)} aria-label={c} title={c} className={`size-6 rounded-full border-2 ${value?.toLowerCase() === c ? "border-accent" : "border-line"}`} style={{ background: c }} />
      ))}
      <label className="relative size-6 cursor-pointer overflow-hidden rounded-full border-2 border-line" title="Custom colour" style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}>
        <input type="color" className="absolute inset-0 cursor-pointer opacity-0" value={value ?? "#000000"} onChange={(e) => onChange(e.target.value)} aria-label={`Custom ${label.toLowerCase()} colour`} />
      </label>
    </div>
  );
}

function Properties({
  kind,
  item,
  d,
  apply,
}: {
  kind: Item["kind"] | Tool;
  item: Item | null;
  d: Defaults;
  apply: (patch: Partial<Item>, defaults: Partial<Defaults>) => void;
}): ReactNode {
  if (kind === "text" || kind === "date") {
    const t = (item?.kind === "text" ? item : null) as TextItem | null;
    const font = t?.font ?? d.font;
    const size = t?.size ?? d.size;
    const bold = t?.bold ?? d.bold;
    const color = t?.color ?? d.color;
    return (
      <>
        <select className="select h-8 w-auto py-0 text-sm" value={font} onChange={(e) => apply({ font: e.target.value as FontKey } as Partial<Item>, { font: e.target.value as FontKey })} aria-label="Font">
          {(Object.keys(FONTS) as FontKey[]).map((k) => (
            <option key={k} value={k} style={{ fontFamily: FONTS[k].css }}>
              {FONTS[k].label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5">
          <span className="text-xs text-subtle">Size</span>
          <input
            type="number"
            min={4}
            max={144}
            value={Math.round(size * 10) / 10}
            onChange={(e) => {
              const v = Math.max(4, Math.min(144, Number(e.target.value) || 12));
              apply({ size: v } as Partial<Item>, { size: v });
            }}
            className="input h-8 w-16 py-0 text-sm"
          />
        </label>
        <button type="button" onClick={() => apply({ bold: !bold } as Partial<Item>, { bold: !bold })} aria-pressed={bold} className={`grid size-8 place-items-center rounded-lg border font-bold ${bold ? "border-accent bg-accent-soft text-accent" : "border-line"}`} title="Bold">
          B
        </button>
        <Swatches label="Colour" colors={COLORS} value={color} onChange={(c) => apply({ color: c! } as Partial<Item>, { color: c! })} />
      </>
    );
  }
  if (kind === "whiteout") {
    const v = (item as BoxItem | null)?.fill ?? d.whiteout;
    return <Swatches label="Colour" colors={["#ffffff", "#f5f5f4", "#111111"]} value={v} onChange={(c) => apply({ fill: c } as Partial<Item>, { whiteout: c! })} />;
  }
  if (kind === "highlight") {
    const v = (item as BoxItem | null)?.fill ?? d.highlight;
    return <Swatches label="Colour" colors={HIGHLIGHTS} value={v} onChange={(c) => apply({ fill: c } as Partial<Item>, { highlight: c! })} />;
  }
  if (kind === "redact") {
    const v = (item as BoxItem | null)?.fill ?? d.redact;
    return <Swatches label="Colour" colors={["#000000", "#ffffff", "#6b7280"]} value={v} onChange={(c) => apply({ fill: c } as Partial<Item>, { redact: c! })} />;
  }
  if (kind === "rect" || kind === "ellipse" || kind === "line") {
    const it = item as (BoxItem & { stroke: string | null }) | null;
    const stroke = it ? it.stroke : d.stroke;
    const width = it?.strokeWidth ?? d.strokeWidth;
    return (
      <>
        <Swatches label="Line" colors={COLORS.slice(0, 4)} value={stroke} onChange={(c) => apply({ stroke: c } as Partial<Item>, { stroke: c ?? d.stroke })} none={kind !== "line"} />
        {kind !== "line" && <Swatches label="Fill" colors={["#ffffff", "#fde047", "#bfdbfe"]} value={it ? it.fill : d.fill} onChange={(c) => apply({ fill: c } as Partial<Item>, { fill: c })} none />}
        <label className="flex items-center gap-1.5">
          <span className="text-xs text-subtle">Width</span>
          <select className="select h-8 w-auto py-0 text-sm" value={width} onChange={(e) => apply({ strokeWidth: Number(e.target.value) } as Partial<Item>, { strokeWidth: Number(e.target.value) })}>
            {[1, 2, 3, 5, 8].map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>
      </>
    );
  }
  if (kind === "check" || kind === "cross") {
    const v = item && (item.kind === "check" || item.kind === "cross") ? item.stroke : kind === "check" ? "#16a34a" : "#dc2626";
    return <Swatches label="Colour" colors={["#111111", "#16a34a", "#dc2626", "#1d4ed8"]} value={v} onChange={(c) => apply({ stroke: c! } as Partial<Item>, {})} />;
  }
  if (kind === "image" || kind === "signature") {
    return <span className="text-xs text-subtle">Drag to move. Pull a corner to resize.</span>;
  }
  return null;
}
