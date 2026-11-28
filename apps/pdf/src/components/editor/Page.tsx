import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { renderPage, type PDFDocumentProxy } from "@devsam/ui/lib/pdf";
import { FONTS, LINE_HEIGHT, measureText, type Field, type FieldValues, type Item, type Tool } from "./types";

type Rect = { x: number; y: number; w: number; h: number };
type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "p1" | "p2";

export type PageProps = {
  doc: PDFDocumentProxy;
  index: number;
  /** Page size at scale 1, in the displayed orientation. */
  size: { w: number; h: number };
  scale: number;
  items: Item[];
  fields: Field[];
  values: FieldValues;
  showFields: boolean;
  tool: Tool;
  selectedId: string | null;
  editingId: string | null;
  /** Place a new item for `tool` at a point, or over a dragged box. */
  onCreate: (page: number, tool: Tool, box: Rect, dragged: boolean) => void;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<Item>, commit: boolean) => void;
  onEdit: (id: string | null) => void;
  onDelete: (id: string) => void;
  onValue: (name: string, value: string | boolean) => void;
};

const BOX_TOOLS: Tool[] = ["whiteout", "highlight", "rect", "ellipse", "line", "redact"];
const keepsAspect = (it: Item) => it.kind === "image" || it.kind === "signature" || it.kind === "check" || it.kind === "cross" || it.kind === "text";

export function Page(p: PageProps) {
  const { scale, size } = p;
  const overlay = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [draft, setDraft] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  // Render only near the viewport, and again (sharper) after zooming settles.
  useEffect(() => {
    const el = overlay.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e!.isIntersecting && setVisible(true), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let url: string | null = null;
    const t = setTimeout(async () => {
      try {
        const page = await p.doc.getPage(p.index + 1);
        const dpr = Math.min(2.5, window.devicePixelRatio || 1);
        const canvas = await renderPage(page, scale * dpr);
        const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.9));
        if (blob && !cancelled) {
          url = URL.createObjectURL(blob);
          setSrc((old) => {
            if (old) URL.revokeObjectURL(old);
            return url;
          });
        }
      } catch {
        /* keep the old render */
      }
    }, src ? 250 : 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, scale, p.doc, p.index]);

  const toPage = (e: { clientX: number; clientY: number }) => {
    const r = overlay.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(size.w, (e.clientX - r.left) / scale)), y: Math.max(0, Math.min(size.h, (e.clientY - r.top) / scale)) };
  };

  // ---------- Creating ----------
  const onBackgroundDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget || e.button > 0) return;
    const pt = toPage(e);
    if (p.tool === "select") {
      p.onSelect(null);
      p.onEdit(null);
      return;
    }
    if (BOX_TOOLS.includes(p.tool)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraft({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
      return;
    }
    e.preventDefault();
    p.onCreate(p.index, p.tool, { x: pt.x, y: pt.y, w: 0, h: 0 }, false);
  };
  const onBackgroundMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!draft) return;
    const pt = toPage(e);
    setDraft({ ...draft, x1: pt.x, y1: pt.y });
  };
  const onBackgroundUp = () => {
    if (!draft) return;
    const dragged = Math.abs(draft.x1 - draft.x0) > 4 || Math.abs(draft.y1 - draft.y0) > 4;
    const box =
      p.tool === "line"
        ? { x: draft.x0, y: draft.y0, w: draft.x1 - draft.x0, h: draft.y1 - draft.y0 }
        : { x: Math.min(draft.x0, draft.x1), y: Math.min(draft.y0, draft.y1), w: Math.abs(draft.x1 - draft.x0), h: Math.abs(draft.y1 - draft.y0) };
    setDraft(null);
    p.onCreate(p.index, p.tool, box, dragged);
  };

  // ---------- Moving and resizing ----------
  const startDrag = (e: RPointerEvent, it: Item, handle: Handle | null) => {
    if (e.button > 0) return;
    e.stopPropagation();
    if (p.editingId === it.id && !handle) return; // let the textarea handle clicks
    e.preventDefault();
    const wasSelected = p.selectedId === it.id;
    p.onSelect(it.id);
    const start = toPage(e);
    const o = { x: it.x, y: it.y, w: it.w, h: it.h };
    const textSize = it.kind === "text" ? it.size : 0;
    let moved = false;
    const move = (ev: PointerEvent) => {
      const pt = toPage(ev);
      let dx = pt.x - start.x;
      let dy = pt.y - start.y;
      if (!moved && Math.hypot(dx, dy) * scale < 3) return;
      moved = true;
      if (!handle) {
        p.onChange(it.id, { x: clamp(o.x + dx, -o.w / 2, size.w - o.w / 2), y: clamp(o.y + dy, -o.h / 2, size.h - o.h / 2) }, false);
        return;
      }
      if (handle === "p1") return p.onChange(it.id, { x: o.x + dx, y: o.y + dy, w: o.w - dx, h: o.h - dy }, false);
      if (handle === "p2") return p.onChange(it.id, { w: o.w + dx, h: o.h + dy }, false);
      let { x, y, w, h } = o;
      if (handle.includes("e")) w = o.w + dx;
      if (handle.includes("w")) { w = o.w - dx; x = o.x + dx; }
      if (handle.includes("s")) h = o.h + dy;
      if (handle.startsWith("n")) { h = o.h - dy; y = o.y + dy; }
      if (keepsAspect(it)) {
        const k = Math.max(0.1, Math.max(w / o.w, h / o.h));
        w = o.w * k;
        h = o.h * k;
        if (handle.includes("w")) x = o.x + o.w - w;
        if (handle.startsWith("n")) y = o.y + o.h - h;
        if (it.kind === "text") return p.onChange(it.id, { x, y, w, h, size: Math.max(4, Math.round(textSize * k * 10) / 10) } as Partial<Item>, false);
      }
      const min = 6;
      if (w < min) { if (handle.includes("w")) x -= min - w; w = min; }
      if (h < min) { if (handle.startsWith("n")) y -= min - h; h = min; }
      p.onChange(it.id, { x, y, w, h }, false);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (moved) p.onChange(it.id, {}, true);
      else if (wasSelected && it.kind === "text" && !handle) p.onEdit(it.id);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const cursor = p.tool === "select" ? "default" : p.tool === "text" || p.tool === "date" ? "text" : "crosshair";
  const px = (n: number) => n * scale;

  return (
    <div className="relative mx-auto bg-white shadow-md ring-1 ring-black/5" style={{ width: px(size.w), height: px(size.h) }} data-page={p.index}>
      {src ? <img src={src} alt="" className="absolute inset-0 h-full w-full select-none" draggable={false} /> : <div className="absolute inset-0 animate-pulse bg-neutral-100" />}

      <div
        ref={overlay}
        className="absolute inset-0 touch-none"
        style={{ cursor }}
        onPointerDown={onBackgroundDown}
        onPointerMove={onBackgroundMove}
        onPointerUp={onBackgroundUp}
      >
        {p.showFields && p.fields.map((f) => <FieldInput key={f.key} f={f} value={p.values[f.name]} scale={scale} onValue={p.onValue} />)}

        {p.items.map((it) => {
          const selected = p.selectedId === it.id;
          const editing = p.editingId === it.id;
          const isLine = it.kind === "line";
          const box = isLine
            ? { x: Math.min(it.x, it.x + it.w), y: Math.min(it.y, it.y + it.h), w: Math.abs(it.w), h: Math.abs(it.h) }
            : it;
          return (
            <div
              key={it.id}
              className="absolute"
              style={{ left: px(box.x), top: px(box.y), width: px(box.w), height: px(box.h), cursor: p.tool === "select" || selected ? "move" : undefined }}
              onPointerDown={(e) => startDrag(e, it, null)}
              onDoubleClick={() => it.kind === "text" && p.onEdit(it.id)}
            >
              <ItemView it={it} scale={scale} editing={editing} onText={(text) => p.onChange(it.id, { text, ...measureText({ ...it, text } as never) } as Partial<Item>, false)} onDoneEditing={() => { p.onEdit(null); p.onChange(it.id, {}, true); }} />
              {selected && !editing && (
                <>
                  <div className={`pointer-events-none absolute -inset-[3px] rounded-sm border-2 border-accent ${isLine ? "border-dashed opacity-60" : ""}`} />
                  {isLine ? (
                    <>
                      <Grip pos={{ left: it.w >= 0 ? 0 : "100%", top: it.h >= 0 ? 0 : "100%" }} onDown={(e) => startDrag(e, it, "p1")} cursor="crosshair" />
                      <Grip pos={{ left: it.w >= 0 ? "100%" : 0, top: it.h >= 0 ? "100%" : 0 }} onDown={(e) => startDrag(e, it, "p2")} cursor="crosshair" />
                    </>
                  ) : (
                    handlesFor(it).map((h) => <Grip key={h} pos={HANDLE_POS[h]} cursor={`${h}-resize`} onDown={(e) => startDrag(e, it, h)} />)
                  )}
                  <button
                    type="button"
                    aria-label="Delete"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      p.onDelete(it.id);
                    }}
                    className="absolute -top-8 right-0 grid size-6 place-items-center rounded-full bg-neutral-900 text-white shadow"
                  >
                    <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </button>
                </>
              )}
            </div>
          );
        })}

        {draft && (
          p.tool === "line" ? (
            <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
              <line x1={px(draft.x0)} y1={px(draft.y0)} x2={px(draft.x1)} y2={px(draft.y1)} stroke="var(--accent)" strokeWidth={2} />
            </svg>
          ) : (
            <div
              className="pointer-events-none absolute border-2 border-dashed border-accent bg-accent-soft"
              style={{ left: px(Math.min(draft.x0, draft.x1)), top: px(Math.min(draft.y0, draft.y1)), width: px(Math.abs(draft.x1 - draft.x0)), height: px(Math.abs(draft.y1 - draft.y0)), borderRadius: p.tool === "ellipse" ? "50%" : 2 }}
            />
          )
        )}
      </div>
    </div>
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

const HANDLE_POS: Record<Exclude<Handle, "p1" | "p2">, { left: string | number; top: string | number }> = {
  nw: { left: 0, top: 0 },
  n: { left: "50%", top: 0 },
  ne: { left: "100%", top: 0 },
  e: { left: "100%", top: "50%" },
  se: { left: "100%", top: "100%" },
  s: { left: "50%", top: "100%" },
  sw: { left: 0, top: "100%" },
  w: { left: 0, top: "50%" },
};

function handlesFor(it: Item): Exclude<Handle, "p1" | "p2">[] {
  return keepsAspect(it) ? ["nw", "ne", "se", "sw"] : ["nw", "n", "ne", "e", "se", "s", "sw", "w"];
}

function Grip({ pos, onDown, cursor }: { pos: { left: string | number; top: string | number }; onDown: (e: RPointerEvent) => void; cursor: string }) {
  return (
    <span
      onPointerDown={onDown}
      className="absolute z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-white shadow before:absolute before:-inset-2 before:content-['']"
      style={{ ...pos, cursor }}
    />
  );
}

function ItemView({ it, scale, editing, onText, onDoneEditing }: { it: Item; scale: number; editing: boolean; onText: (t: string) => void; onDoneEditing: () => void }) {
  const px = (n: number) => n * scale;
  switch (it.kind) {
    case "text": {
      const style = {
        fontFamily: FONTS[it.font].css,
        fontSize: px(it.size),
        fontWeight: it.bold ? 700 : 400,
        lineHeight: LINE_HEIGHT,
        color: it.color,
        paddingLeft: px(1),
      };
      return editing ? (
        <TextEditor value={it.text} style={style} onChange={onText} onDone={onDoneEditing} />
      ) : (
        <div className="h-full w-full whitespace-pre select-none" style={style}>
          {it.text}
        </div>
      );
    }
    case "whiteout":
    case "redact":
      return <div className="h-full w-full" style={{ background: it.fill ?? "#fff" }} />;
    case "highlight":
      return <div className="h-full w-full" style={{ background: it.fill ?? "#fde047", opacity: 0.45, mixBlendMode: "multiply" }} />;
    case "rect":
    case "ellipse":
      return (
        <div
          className="h-full w-full"
          style={{ background: it.fill ?? "transparent", border: it.stroke ? `${px(it.strokeWidth)}px solid ${it.stroke}` : undefined, borderRadius: it.kind === "ellipse" ? "50%" : 0 }}
        />
      );
    case "line": {
      const w = Math.abs(it.w), h = Math.abs(it.h);
      const x1 = it.w >= 0 ? 0 : w, y1 = it.h >= 0 ? 0 : h;
      return (
        <svg className="h-full w-full overflow-visible" viewBox={`0 0 ${Math.max(w, 0.01)} ${Math.max(h, 0.01)}`} preserveAspectRatio="none">
          <line x1={x1} y1={y1} x2={w - x1} y2={h - y1} stroke={it.stroke} strokeWidth={it.strokeWidth} vectorEffect="non-scaling-stroke" style={{ strokeWidth: px(it.strokeWidth) }} strokeLinecap="round" />
          <line x1={x1} y1={y1} x2={w - x1} y2={h - y1} stroke="transparent" style={{ strokeWidth: 14 }} vectorEffect="non-scaling-stroke" />
        </svg>
      );
    }
    case "check":
    case "cross":
      return (
        <svg className="h-full w-full" viewBox="0 0 1 1" preserveAspectRatio="none">
          <path
            d={it.kind === "check" ? "M0.12 0.55 L0.4 0.82 L0.9 0.18" : "M0.15 0.15 L0.85 0.85 M0.85 0.15 L0.15 0.85"}
            fill="none"
            stroke={it.stroke}
            strokeWidth={0.12}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "image":
    case "signature":
      return <img src={it.src} alt="" className="h-full w-full select-none" draggable={false} />;
  }
}

function TextEditor({ value, style, onChange, onDone }: { value: string; style: React.CSSProperties; onChange: (v: string) => void; onDone: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    el.select();
    // Belt and braces: if the click that created the box still moved focus, take it back.
    const t = setTimeout(() => document.activeElement !== el && el.focus(), 0);
    return () => clearTimeout(t);
  }, []);
  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onDone}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") ref.current?.blur();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      spellCheck={false}
      className="absolute inset-0 m-0 h-full min-w-[2ch] resize-none overflow-hidden border-0 bg-white/40 p-0 whitespace-pre outline-2 outline-offset-2 outline-accent"
      style={{ ...style, width: "calc(100% + 1.5em)" }}
      aria-label="Text"
    />
  );
}

function FieldInput({ f, value, scale, onValue }: { f: Field; value: string | boolean | undefined; scale: number; onValue: (name: string, v: string | boolean) => void }) {
  const style = { left: f.x * scale, top: f.y * scale, width: f.w * scale, height: f.h * scale };
  const base = "absolute rounded-[2px] border border-sky-500/50 bg-sky-400/15 text-black outline-none focus:border-sky-600 focus:bg-sky-400/25";
  const stop = (e: React.PointerEvent) => e.stopPropagation();
  const fontSize = Math.max(8, Math.min(f.h * scale * 0.62, 14 * scale));
  if (f.kind === "checkbox" || f.kind === "radio") {
    const on = f.kind === "checkbox" ? !!value : value === f.onValue;
    return (
      <button
        type="button"
        role={f.kind}
        aria-checked={on}
        aria-label={f.name}
        onPointerDown={stop}
        onClick={() => onValue(f.name, f.kind === "checkbox" ? !on : (f.onValue ?? ""))}
        className={`${base} grid place-items-center ${f.kind === "radio" ? "rounded-full" : ""}`}
        style={style}
      >
        {on && <span style={{ fontSize: Math.min(f.w, f.h) * scale * 0.8, lineHeight: 1 }}>{f.kind === "radio" ? "●" : "✓"}</span>}
      </button>
    );
  }
  if (f.kind === "dropdown") {
    return (
      <select aria-label={f.name} value={String(value ?? "")} onPointerDown={stop} onChange={(e) => onValue(f.name, e.target.value)} className={base} style={{ ...style, fontSize }}>
        <option value=""></option>
        {f.options?.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  const Tag = f.multiline ? "textarea" : "input";
  return (
    <Tag
      aria-label={f.name}
      value={String(value ?? "")}
      onPointerDown={stop}
      onKeyDown={(e: React.KeyboardEvent) => e.stopPropagation()}
      onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onValue(f.name, e.target.value)}
      className={`${base} resize-none px-1`}
      style={{ ...style, fontSize, fontFamily: "Arial, Helvetica, sans-serif" }}
    />
  );
}
