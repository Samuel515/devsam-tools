import { compare, type Options, type Result } from "./compare";

export type In = { id: number; a: string; b: string; options: Options };
export type Out = { id: number; result: Result | null };

const scope = self as unknown as { onmessage: (e: MessageEvent<In>) => void; postMessage: (m: Out | "ready") => void };
scope.onmessage = ({ data: { id, a, b, options } }) => scope.postMessage({ id, result: compare(a, b, options) });
scope.postMessage("ready");
