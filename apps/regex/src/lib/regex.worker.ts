import { run, type Result } from "./regex";

export type In = { id: number; pattern: string; flags: string; text: string; replacement?: string };
export type Out = { id: number; result?: Result; error?: string };

const scope = self as unknown as { onmessage: (e: MessageEvent<In>) => void; postMessage: (m: Out | "ready") => void };
scope.onmessage = ({ data: { id, pattern, flags, text, replacement } }) => {
  try {
    scope.postMessage({ id, result: run(pattern, flags, text, replacement) });
  } catch (e) {
    scope.postMessage({ id, error: (e as Error).message });
  }
};
scope.postMessage("ready");
