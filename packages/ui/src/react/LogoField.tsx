import { useId, useRef, useState } from "react";
import { IMAGE_ACCEPT } from "../lib/image";
import { readLogo } from "../lib/logo";
import { Spinner } from "./ui";

/** Picks a logo and hands back a small data URL. */
export function LogoField({
  value,
  onChange,
  hint,
  label = "Logo (optional)",
  max,
}: {
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  label?: string;
  /** Longest side kept, in pixels. */
  max?: number;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = async (f: File | undefined) => {
    if (!f) return;
    setBusy(true);
    setError("");
    try {
      onChange(await readLogo(f, max));
    } catch (e) {
      setError((e as Error).message || "This image couldn't be opened.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        {value && <img src={value} alt={label.replace(" (optional)", "")} className="checker h-11 max-w-28 rounded border-2 border-ink object-contain" />}
        <input ref={input} id={id} type="file" accept={IMAGE_ACCEPT} className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy && <Spinner />} {value ? "Change" : "Choose an image"}
        </button>
        {value && (
          <button type="button" className="btn btn-sm" onClick={() => onChange("")}>
            Remove
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-xs text-subtle">{hint}</p>}
      {error && (
        <p className="mt-1 text-sm font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
