// Order, search and file matching across all tools, for the home page and /tools.json.
// Kept out of tools.ts, which every tool is built from, so a change here only rebuilds the home page.
import { matches } from "./lib/search.ts";
import { getTool, tools, type Tool, type ToolSlug } from "./tools.ts";

const popularFirst: ToolSlug[] = ["bg", "image", "pdf", "compress", "resize", "pdfcompress", "qr", "words"];
/** Homepage order: the most used tools first, then the rest as listed above. */
export const popularOrder: ToolSlug[] = [...popularFirst, ...tools.map((t) => t.slug).filter((s) => !popularFirst.includes(s))];

const byPopularity = () => popularOrder.map(getTool);

/** Tools whose name, tagline, category or keywords contain the query. */
export function searchTools(query: string): Tool[] {
  return byPopularity().filter((t) => matches(t, query));
}

/** Tools that can open a file, judged by its extension, or its MIME type when there is none. */
export function toolsForFile(name: string, mime: string): Tool[] {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  const kinds = ext ? [ext] : mime.startsWith("image/") ? ["png"] : mime.startsWith("video/") ? ["mp4"] : mime.startsWith("audio/") ? ["mp3"] : mime === "application/pdf" ? ["pdf"] : [];
  const fits = byPopularity().filter((t) => kinds.some((k) => t.accepts.includes(k)));
  // A tool with a job that starts with this type ("heic to jpg") goes first.
  const named = (t: Tool) => t.keywords.some((w) => kinds.some((k) => w.startsWith(k + " ")));
  return [...fits.filter(named), ...fits.filter((t) => !named(t))];
}
