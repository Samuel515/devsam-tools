// Finds the subject of a photo with an AI model that runs in a worker. The model downloads on first use, 115 to 175 MB.
import type { Device, In, Out } from "./bg.worker";

export type CutoutMessage = Out;

let worker: Worker | null = null;
let seq = 0;
/** Set after a GPU failure (or with ?cpu in the URL): use the CPU for the rest of the visit. */
let forceCpu = typeof location !== "undefined" && new URLSearchParams(location.search).has("cpu");
const device = (): Device | undefined => (forceCpu ? "wasm" : undefined);
const waiting = new Map<number, { resolve: (m: Extract<Out, { type: "result" }>) => void; reject: (e: Error) => void }>();
const listeners = new Set<(m: Out) => void>();
/** Images in flight, kept so they can be retried after a GPU failure. */
const retry = new Map<number, Blob>();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("./bg.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<Out>) => {
    const m = e.data;
    listeners.forEach((l) => l(m));
    if (m.type === "result") {
      waiting.get(m.id)?.resolve(m);
      waiting.delete(m.id);
      retry.delete(m.id);
    } else if (m.type === "error" && m.gpuFailed) {
      // Start over in a fresh worker on the CPU and retry anything in flight.
      forceCpu = true;
      worker?.terminate();
      worker = null;
      const w = getWorker();
      w.postMessage({ type: "load", device: "wasm" } satisfies In);
      for (const [id, job] of retry) w.postMessage({ type: "run", id, image: job, device: "wasm" } satisfies In);
    } else if (m.type === "error" && m.id !== undefined) {
      waiting.get(m.id)?.reject(new Error(m.message));
      waiting.delete(m.id);
      retry.delete(m.id);
    }
  };
  // The worker's own file couldn't be downloaded, such as without internet on the first use.
  worker.onerror = () => {
    const message = "The AI couldn't be downloaded.";
    worker?.terminate();
    worker = null;
    listeners.forEach((l) => l({ type: "error", message }));
    waiting.forEach((w) => w.reject(new Error(message)));
    waiting.clear();
    retry.clear();
  };
  return worker;
}

/** Finds the main subject. The mask has one byte for each pixel, 255 where the subject is. */
export function segment(image: Blob) {
  const id = ++seq;
  return new Promise<Extract<Out, { type: "result" }>>((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    retry.set(id, image);
    getWorker().postMessage({ type: "run", id, image, device: device() } satisfies In);
  });
}

/** Applies the mask as the alpha channel. */
export function applyMask(src: HTMLCanvasElement, mask: Uint8Array, w: number, h: number) {
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const ctx = out.getContext("2d")!;
  ctx.drawImage(src, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < mask.length; i++) img.data[i * 4 + 3] = mask[i]!;
  ctx.putImageData(img, 0, 0);
  return out;
}

/** Starts the download early, so it can show its progress. */
export const loadCutout = () => getWorker().postMessage({ type: "load", device: device() } satisfies In);

/** Hears about the download. Gives a function that stops listening. */
export function listenToCutout(fn: (m: Out) => void): () => void {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
