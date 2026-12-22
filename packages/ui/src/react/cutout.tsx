// Shown while the AI model downloads, the first time it's used.
import { useEffect, useState } from "react";
import { listenToCutout } from "../lib/cutout";
import { formatBytes } from "../lib/files";

export const AI_NOTE = "The AI downloads once, 115 to 175 MB depending on your device. After that it works offline. Your pictures are never uploaded.";

export function useCutoutDownload() {
  const [state, setState] = useState<{ pct: number; size: string } | null>(null);
  const [error, setError] = useState("");
  useEffect(
    () =>
      listenToCutout((m) => {
        if (m.type === "progress") {
          setError("");
          setState({ pct: Math.round((m.loaded / m.total) * 100), size: `${formatBytes(m.loaded)} of ${formatBytes(m.total)}` });
        } else if (m.type === "ready") setState(null);
        else if (m.type === "error" && m.id === undefined && !m.gpuFailed) {
          setState(null);
          setError("The AI couldn't be downloaded. Check your connection, then reload the page to try again.");
        }
      }),
    [],
  );
  return { download: state, error };
}

export function CutoutDownload({ download }: { download: ReturnType<typeof useCutoutDownload>["download"] }) {
  if (!download) return null;
  return (
    <p className="text-sm font-semibold" role="status">
      {download.pct < 100 ? `Downloading the AI, first time only: ${download.pct}% (${download.size})` : "Getting the AI ready…"}
    </p>
  );
}
