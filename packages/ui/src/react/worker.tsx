// Asks a web worker for an answer each time the input changes. Only the latest question counts.
import { useEffect, useRef, useState } from "react";

type State<In, Out> = { /** The answer, with the input it belongs to. */ done: { input: In; out: Out } | null; busy: boolean; /** Stopped because it took too long. */ slow: boolean; failed: boolean };

/**
 * The worker posts "ready" once it has loaded, then answers each `{ ...input, id }` with an object holding the same `id`.
 * Keep `input` the same object until something changes. Work that takes longer than `limit` milliseconds is stopped.
 */
export function useWorker<In extends object, Out extends { id: number }>(make: () => Worker, input: In | null, limit: number, delay = 150): State<In, Out> {
  const [state, setState] = useState<State<In, Out>>({ done: null, busy: false, slow: false, failed: false });
  const worker = useRef<{ w: Worker; ready: Promise<void> } | null>(null);
  const count = useRef(0);
  const end = () => {
    worker.current?.w.terminate();
    worker.current = null;
  };
  useEffect(() => end, []);

  useEffect(() => {
    if (!input) return setState({ done: null, busy: false, slow: false, failed: false });
    const id = ++count.current;
    let running = false, timer = 0;
    setState((s) => ({ ...s, busy: true }));
    const start = window.setTimeout(async () => {
      if (!worker.current) {
        const w = make();
        worker.current = { w, ready: new Promise((ok, no) => { w.onmessage = () => ok(); w.onerror = no; }) };
      }
      const { w, ready } = worker.current;
      try {
        await ready;
      } catch {
        end();
        if (id === count.current) setState({ done: null, busy: false, slow: false, failed: true });
        return;
      }
      if (id !== count.current) return;
      running = true;
      const stop = (s: Pick<State<In, Out>, "slow" | "failed">) => {
        running = false;
        clearTimeout(timer);
        end();
        setState({ done: null, busy: false, ...s });
      };
      timer = window.setTimeout(() => stop({ slow: true, failed: false }), limit);
      w.onerror = () => stop({ slow: false, failed: true });
      w.onmessage = ({ data }: MessageEvent<Out>) => {
        if (data.id !== id) return;
        running = false;
        clearTimeout(timer);
        setState({ done: { input, out: data }, busy: false, slow: false, failed: false });
      };
      w.postMessage({ ...input, id });
    }, delay);
    return () => {
      count.current++;
      clearTimeout(start);
      clearTimeout(timer);
      if (running) end();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);
  return state;
}
