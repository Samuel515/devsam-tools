// Form controls for tools where people fill in details.
import { useId, useState, type ReactNode } from "react";
import { uid } from "../lib/files";
import { Icon, icons, Segmented } from "./ui";

export function Field({
  label,
  value,
  onChange,
  rows,
  hint,
  className = "",
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  /** Makes it a text box with this many rows. */
  rows?: number;
  hint?: ReactNode;
  className?: string;
  placeholder?: string;
  inputMode?: "decimal" | "numeric" | "tel" | "email" | "url";
  autoComplete?: string;
  maxLength?: number;
}) {
  const id = useId();
  const props = { id, value, "aria-describedby": hint ? `${id}-h` : undefined, ...rest };
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      {rows ? (
        <textarea {...props} rows={rows} className="textarea" onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...props} className="input" onChange={(e) => onChange(e.target.value)} />
      )}
      {hint && (
        <p id={`${id}-h`} className="mt-1 text-xs text-subtle">
          {hint}
        </p>
      )}
    </div>
  );
}

export function Select<T extends string>({ label, value, onChange, options, className = "" }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string }) {
  const id = useId();
  return (
    <div className={`min-w-0 ${className}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export function Slider({ label, value, onChange, min, max, step = 1, unit = "", hint }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; unit?: string; hint?: string }) {
  return (
    <label className="block min-w-0">
      <span className="field-label">
        {label}: {value}
        {unit}
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} aria-valuetext={`${value}${unit}`} onChange={(e) => onChange(Number(e.target.value))} />
      {hint && <span className="mt-1 block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export function Check({ label, checked, onChange, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm font-semibold">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /> {label}
    </label>
  );
}

/** Preset colours plus any other colour. */
export function Colours({ label, value, onChange, presets }: { label: string; value: string; onChange: (v: string) => void; presets: { value: string; name: string }[] }) {
  return (
    <div role="group" aria-label={label}>
      <span className="field-label">{label}</span>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((c) => (
          <button
            key={c.value}
            type="button"
            className="size-9 rounded-lg border-[2.5px] border-ink aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-bg"
            style={{ backgroundColor: c.value }}
            aria-label={c.name}
            aria-pressed={value.toLowerCase() === c.value.toLowerCase()}
            onClick={() => onChange(c.value)}
          />
        ))}
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Another colour" />
      </div>
    </div>
  );
}

/** A collapsible group of fields. */
export function Group({ title, note, open, children }: { title: string; note?: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="card group !shadow-[3px_3px_0_var(--ink)]" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
        <span>
          {title}
          {note && <span className="ml-2 text-xs font-semibold text-subtle">{note}</span>}
        </span>
        <Icon d="m6 9 6 6 6-6" className="size-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t-2 border-ink p-4">{children}</div>
    </details>
  );
}

/** A list of entries that can be added, reordered and removed. */
export function Repeater<T extends { id: string }>({
  items,
  onChange,
  blank,
  name,
  children,
}: {
  items: T[];
  onChange: (v: T[]) => void;
  blank: Omit<T, "id">;
  /** What one entry is called, e.g. "Job". */
  name: string;
  children: (item: T, set: (patch: Partial<T>) => void) => ReactNode;
}) {
  const what = name.toLowerCase();
  const swap = (i: number, j: number) => {
    const n = items.slice();
    [n[i], n[j]] = [n[j]!, n[i]!];
    onChange(n);
  };
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <fieldset key={item.id} className="min-w-0 rounded-xl border-2 border-ink p-3">
          <legend className="sr-only">
            {name} {i + 1}
          </legend>
          <div className="mb-2 flex items-center justify-between">
            <span className="label" aria-hidden="true">
              {name} {i + 1}
            </span>
            <span className="flex">
              <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === 0} onClick={() => swap(i, i - 1)} aria-label={`Move ${what} ${i + 1} up`}>
                <Icon d={icons.up} />
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" disabled={i === items.length - 1} onClick={() => swap(i, i + 1)} aria-label={`Move ${what} ${i + 1} down`}>
                <Icon d={icons.down} />
              </button>
              <button type="button" className="btn btn-ghost btn-sm btn-icon" onClick={() => onChange(items.filter((x) => x.id !== item.id))} aria-label={`Remove ${what} ${i + 1}`}>
                <Icon d={icons.trash} />
              </button>
            </span>
          </div>
          {children(item, (patch) => onChange(items.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}
        </fieldset>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => onChange([...items, { ...blank, id: uid() } as T])}>
        <Icon d={icons.plus} /> Add {what}
      </button>
    </div>
  );
}

/** Form on the left, preview on the right. Phones switch between the two. */
export function Workbench({ form, preview }: { form: ReactNode; preview: ReactNode }) {
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  return (
    <div>
      <div className="mb-4 lg:hidden">
        <Segmented label="View" value={tab} onChange={setTab} options={[{ value: "edit", label: "Edit" }, { value: "preview", label: "Preview" }]} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className={`min-w-0 space-y-4 ${tab === "edit" ? "" : "max-lg:hidden"}`}>{form}</div>
        <div className={`min-w-0 ${tab === "preview" ? "" : "max-lg:hidden"}`}>
          <div className="space-y-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:p-1">{preview}</div>
        </div>
      </div>
    </div>
  );
}
