// Builds a PDF as the visitor types and shows its real pages.
import { useEffect, useRef, useState } from "react";
import { canvasToBlob, openPdf, renderPage } from "../lib/pdf";
import type { Built } from "../lib/pdfdoc";
import { Spinner } from "./ui";

export type PreviewState = { built: Built | null; pages: { url: string; ratio: number }[]; error: string; busy: boolean };

/** Rebuilds shortly after `key` changes. Pass null to wait. `scale` 1 is 72 DPI. */
export function usePdf(key: string | null, build: () => Promise<Built>, scale = 1.6): PreviewState {
  const [state, setState] = useState<PreviewState>({ built: null, pages: [], error: "", busy: true });
  const latest = useRef(build);
  latest.current = build;
  const urls = useRef<string[]>([]);

  useEffect(() => {
    if (key === null) return;
    let stale = false;
    setState((s) => ({ ...s, busy: true }));
    const t = setTimeout(async () => {
      try {
        const built = await latest.current();
        if (stale) return;
        const doc = await openPdf(built.bytes.slice().buffer);
        const pages: PreviewState["pages"] = [];
        try {
          for (let i = 1; i <= doc.numPages && !stale; i++) {
            const c = await renderPage(await doc.getPage(i), scale);
            pages.push({ url: URL.createObjectURL(await canvasToBlob(c, "image/png")), ratio: c.width / c.height });
          }
        } finally {
          void doc.loadingTask.destroy();
        }
        if (stale) return pages.forEach((p) => URL.revokeObjectURL(p.url));
        const old = urls.current;
        urls.current = pages.map((p) => p.url);
        setState({ built, pages, error: "", busy: false });
        setTimeout(() => old.forEach((u) => URL.revokeObjectURL(u)), 1000);
      } catch (e) {
        if (!stale) setState((s) => ({ ...s, built: null, error: (e as Error).message || "The preview couldn't be made.", busy: false }));
      }
    }, 350);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [key, scale]);

  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  return state;
}

export function PdfPages({ state, label, ratio = 1 / 1.414 }: { state: PreviewState; label: string; ratio?: number }) {
  return (
    <div>
      <div className="space-y-4" aria-busy={state.busy}>
        {state.pages.map((p, i) => (
          <img key={i} src={p.url} alt={`${label}, page ${i + 1} of ${state.pages.length}`} className="block w-full border-[2.5px] border-ink bg-white" style={{ aspectRatio: p.ratio }} />
        ))}
        {!state.pages.length && !state.error && (
          <div className="grid w-full place-items-center border-[2.5px] border-ink bg-white text-[#111]" style={{ aspectRatio: ratio }}>
            <Spinner />
          </div>
        )}
      </div>
      {state.error && (
        <p className="mt-3 text-sm font-semibold text-danger" role="alert">
          {state.error}
        </p>
      )}
      {!!state.built?.missing.length && (
        <p className="mt-3 text-sm font-semibold text-danger" role="status">
          These characters can't be printed and were left out: {state.built.missing.slice(0, 12).join(" ")}
        </p>
      )}
    </div>
  );
}

export const pdfBlob = (b: Built) => new Blob([b.bytes as BlobPart], { type: "application/pdf" });
