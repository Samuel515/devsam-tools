import { link } from "@devsam/ui/lib/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Dropzone } from "@devsam/ui/react/Dropzone";
import { Icon, icons, Spinner } from "@devsam/ui/react/ui";
import { downloadBlob, formatBytes } from "@devsam/ui/lib/files";
import { openPdf, PdfPasswordError, renderPage, type PDFDocumentProxy } from "@devsam/ui/lib/pdf";

export const PDF_ACCEPT = "application/pdf,.pdf";

export type Loaded = { file: File; buf: ArrayBuffer; doc: PDFDocumentProxy };

export class LockedError extends Error {}

export async function loadPdf(file: File): Promise<Loaded> {
  const buf = await file.arrayBuffer();
  try {
    return { file, buf, doc: await openPdf(buf) };
  } catch (e) {
    if (e instanceof PdfPasswordError) throw new LockedError(`"${file.name}" is password protected.`);
    throw new Error(`"${file.name}": ${(e as Error).message}`);
  }
}

export const pdfBlob = (bytes: Uint8Array) => new Blob([bytes as BlobPart], { type: "application/pdf" });
export const savePdf = (bytes: Uint8Array, name: string) => downloadBlob(pdfBlob(bytes), name);

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
      {children}
    </p>
  );
}

/** Error text, with a way out for password-protected files. */
export function LoadError({ error }: { error: Error }) {
  return (
    <ErrorNote>
      {error.message}
      {error instanceof LockedError && (
        <>
          {" "}
          <a className="font-medium underline" href={link("/unlock-pdf/")}>
            Unlock it first
          </a>
          , then try again.
        </>
      )}
    </ErrorNote>
  );
}

export function FileBar({ file, pages, onReset, children }: { file: File; pages: number; onReset: () => void; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-sunken px-3 py-2.5">
      <span className="grid size-9 place-items-center rounded-lg bg-accent-soft text-accent">
        <Icon d={icons.file} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{file.name}</p>
        <p className="font-mono text-xs text-subtle">
          {formatBytes(file.size)} · {pages} {pages === 1 ? "page" : "pages"}
        </p>
      </div>
      {children}
      <button type="button" className="btn btn-ghost btn-sm" onClick={onReset}>
        Choose another
      </button>
    </div>
  );
}

/** One PDF at a time: drop, load, error and reset handling. */
export function usePdf() {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [busy, setBusy] = useState(false);
  const open = useCallback(async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError(null);
    setBusy(true);
    try {
      setLoaded(await loadPdf(f));
    } catch (e) {
      setError(e as Error);
    } finally {
      setBusy(false);
    }
  }, []);
  const reset = useCallback(() => {
    setLoaded(null);
    setError(null);
  }, []);
  return { loaded, error, busy, open, reset, setError };
}

export function PdfDrop({ open, busy, error, title }: { open: (f: File[]) => void; busy: boolean; error: Error | null; title: string }) {
  return (
    <div>
      <Dropzone onFiles={open} accept={PDF_ACCEPT} multiple={false} title={title} hint="PDF · stays on your device" />
      {busy && (
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-muted">
          <Spinner /> Opening…
        </p>
      )}
      {error && <LoadError error={error} />}
    </div>
  );
}

/** A page rendered to fit `width` CSS pixels, re-rendered when the width changes. */
export function PageImage({ doc, pageNumber, width, className = "" }: { doc: PDFDocumentProxy; pageNumber: number; width: number; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [ratio, setRatio] = useState(1.414);
  useEffect(() => {
    let cancelled = false;
    let url: string | null = null;
    (async () => {
      const page = await doc.getPage(pageNumber);
      const vp = page.getViewport({ scale: 1 });
      if (cancelled) return;
      setRatio(vp.height / vp.width);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const canvas = await renderPage(page, (width * dpr) / vp.width);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
      if (blob && !cancelled) {
        url = URL.createObjectURL(blob);
        setSrc(url);
      }
    })().catch(() => {});
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [doc, pageNumber, width]);
  return src ? (
    <img src={src} alt={`Page ${pageNumber}`} className={`block w-full bg-white ${className}`} draggable={false} />
  ) : (
    <div className={`w-full animate-pulse bg-hover ${className}`} style={{ aspectRatio: `1 / ${ratio}` }} />
  );
}

/** Width of an element, updated on resize. Works for elements that mount later. */
export function useWidth<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return { ref: setEl, width };
}
