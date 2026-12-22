import { hashAll, type Hashes } from "./hash";

export type In = { id: number; source: string | File };
export type Out = { id: number; read?: number; hashes?: Hashes; error?: string };

const scope = self as unknown as { onmessage: (e: MessageEvent<In>) => void; postMessage: (m: Out | "ready") => void };

async function* pieces(file: File) {
  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    yield value;
  }
}

scope.onmessage = async ({ data: { id, source } }) => {
  try {
    let last = 0;
    const hashes = await hashAll(typeof source === "string" ? [new TextEncoder().encode(source)] : pieces(source), (read) => {
      const now = Date.now();
      if (now - last < 100) return;
      last = now;
      scope.postMessage({ id, read });
    });
    scope.postMessage({ id, hashes });
  } catch {
    scope.postMessage({ id, error: "This file couldn't be read. It may have been moved or changed." });
  }
};
scope.postMessage("ready");
