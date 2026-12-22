// Lists what each app needs to work without internet. Runs at the end of every build and writes offline.json,
// which the service worker (apps/hub/public/sw.js) reads. Tools deploy separately, so each has its own version.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { AstroIntegration } from "astro";

/** The layouts put this in a <meta name="build">, so an open page knows which version it is. */
export const BUILD_MARK = "__BUILD__";

/** Large files that few visits need. They're saved the first time they're used, not when the app is installed. */
const LATER = /^(avif_|c2pa_|bg\.worker|mediabunny-mp3-encoder)/;
/** Copied into the build but never loaded from there. See scripts/check-assets.mjs. */
const NEVER = /^ort-wasm/;

export type Offline = {
  version: string;
  /** Page addresses. */
  pages: string[];
  /** Paths inside _astro/ to save on install. */
  files: string[];
  /** Paths inside _astro/ to save on first use. */
  later: string[];
  /** Home page only: other files, and the address of every tool. */
  extra?: string[];
  tools?: string[];
};

const nameOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** `files` maps each path in the build folder to its content. */
export function listOffline(files: Map<string, Uint8Array>, base: string, more: Pick<Offline, "extra" | "tools"> = {}): Offline {
  const paths = [...files.keys()].sort();
  const html = paths.filter((p) => p.endsWith(".html") && p !== "404.html");
  const assets = paths.filter((p) => p.startsWith("_astro/") && !NEVER.test(nameOf(p))).map((p) => p.slice("_astro/".length));
  const extra = more.extra ?? [];
  // The version depends only on what's served, so rebuilding the same code doesn't make installed copies download again.
  const hash = createHash("sha256").update(JSON.stringify(more));
  for (const p of [...html, ...assets.map((a) => `_astro/${a}`), ...extra.map((e) => e.slice(1))]) {
    const data = files.get(p);
    if (!data) throw new Error(`offline.json lists ${p}, but it isn't in the build`);
    hash.update(p).update(data);
  }
  return {
    version: hash.digest("hex").slice(0, 16),
    pages: html.map((p) => base + p.replace(/index\.html$/, "").replace(/\.html$/, "/")),
    files: assets.filter((a) => !LATER.test(nameOf(a))),
    later: assets.filter((a) => LATER.test(nameOf(a))),
    ...more,
  };
}

export function offlineList(base: string, more?: Pick<Offline, "extra" | "tools">): AstroIntegration {
  return {
    name: "offline-list",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        const files = new Map<string, Uint8Array>();
        for (const e of await readdir(out, { recursive: true, withFileTypes: true })) {
          if (!e.isFile()) continue;
          const full = `${e.parentPath}/${e.name}`;
          files.set(full.slice(out.length).replace(/\\/g, "/").replace(/^\/+/, ""), await readFile(full));
        }
        const list = listOffline(files, base, more);
        for (const [path, data] of files) {
          if (!path.endsWith(".html")) continue;
          const html = new TextDecoder().decode(data);
          if (!html.includes(BUILD_MARK)) throw new Error(`${path} has no <meta name="build">. Does its layout use AppHead.astro?`);
          await writeFile(out + path, html.replaceAll(BUILD_MARK, list.version));
        }
        await writeFile(`${out}offline.json`, JSON.stringify(list));
        logger.info(`offline.json: ${list.pages.length} pages, ${list.files.length} files, ${list.later.length} saved on first use`);
      },
    },
  };
}
