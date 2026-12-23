// Writes apps/<tool>/inputs.json: a fingerprint of everything outside that folder that the tool is built from.
// Each tool's Worker watches only its own folder, so a tool rebuilds when its own files or its inputs.json change.
//
// Usage: npm run inputs          after changing packages/ or installing packages, then commit the result
//        npm run inputs -- --check   fails if a file is out of date (runs in the tests and in the home page's build)
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ui = join(root, "packages/ui/src");
const { getTool, nearby, tools } = await import("../packages/ui/src/tools.ts");
const { guidesFor } = await import("../packages/ui/src/articles.ts");
const lock = JSON.parse(readFileSync(join(root, "package-lock.json"), "utf8")).packages;

/** Used by every build, though no page imports them. Wrangler only uploads the result, so it isn't here. */
const BUILD = ["astro", "@astrojs/check", "@astrojs/react", "@astrojs/sitemap", "@tailwindcss/vite", "tailwindcss", "typescript", "react", "react-dom", "@types/react", "@types/react-dom"];
const TEXT = /\.(astro|ts|tsx|js|mjs|css|json|svg)$/;
/** A file that holds something for every tool. Only the part a tool uses counts, so the rest is cut out here and added in `listed`. */
const SHARED = {
  "tools.ts": (s) =>
    [["export type ToolSlug =", ";"], ["export type Category =", ";"], ["export const categories: Category[] = [", "];"], ["export const tools: Tool[] = [", "\n];"]]
      .reduce((text, [from, to]) => cut(text, from, to), s),
  "articles.ts": (s) => cut(s, "export const articleLinks: ArticleLink[] = [", "\n];"),
  "guides/index.ts": () => "",
};

function cut(s, from, to) {
  const a = s.indexOf(from);
  const b = s.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`scripts/inputs.mjs can't find "${from}" any more`);
  return s.slice(0, a) + s.slice(b);
}

const sha = (data) => createHash("sha256").update(data).digest("hex").slice(0, 12);
const uiName = (file) => relative(ui, file).replace(/\\/g, "/");
const cache = new Map();
/** A file's text (null for fonts and pictures) and hash. Windows line endings don't count. */
function load(file) {
  if (!cache.has(file)) {
    const text = TEXT.test(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : null;
    const part = SHARED[uiName(file)];
    cache.set(file, { text, hash: sha(part ? part(text) : (text ?? readFileSync(file))) });
  }
  return cache.get(file);
}

const isFile = (p) => existsSync(p) && statSync(p).isFile();
const findFile = (p) => ["", ".ts", ".tsx", ".astro", ".css", ".mjs", "/index.ts"].map((e) => p + e).find(isFile);

const IMPORTS = [
  /(?:^|[\s;}])(?:import|export)\s*(?:[\w$*{}\s,]*?\sfrom\s*|(?=["']))["']([^"'\n]+)["']/g,
  /\bimport\(\s*(?:\/\*[^*]*\*\/\s*)?["'`]([^"'`\n]+)["'`]/g,
  /\bnew URL\(\s*["']([^"'\n]+)["']\s*,\s*import\.meta\.url/g,
  /@(?:import|plugin|config|reference)\s+["']([^"'\n]+)["']/g,
];

/** The files and npm packages one file asks for. */
export function importsOf(text, file) {
  if (/import\.meta\.glob/.test(text)) throw new Error(`${file}: scripts/inputs.mjs can't follow import.meta.glob`);
  const files = [];
  const packages = [];
  for (const re of IMPORTS)
    for (const [, spec] of text.matchAll(re)) {
      const path = spec.replace(/\?.*$/, "");
      if (path.startsWith("node:") || path.startsWith("astro:") || /^(https?|data):/.test(path)) continue;
      const local = path.startsWith(".") ? join(dirname(file), path) : null;
      const shared = path.match(/^@devsam\/ui\/(.+)$/)?.[1];
      if (local || shared) {
        const found = findFile(local ?? join(ui, shared));
        if (!found) throw new Error(`${file}: can't find ${spec}`);
        files.push(found);
      } else packages.push(path.split("/").slice(0, path.startsWith("@") ? 2 : 1).join("/"));
    }
  return { files, packages };
}

/** Where npm put a package, as seen from `from` (a key in package-lock.json). */
function place(name, from) {
  for (let at = from; ; at = at.includes("/node_modules/") ? at.slice(0, at.lastIndexOf("/node_modules/")) : "") {
    const key = `${at ? `${at}/` : ""}node_modules/${name}`;
    if (lock[key]) return key;
    if (!at) return;
  }
}

const versions = new Map();
/** A package's version, with a hash that also covers everything it needs. */
function version(name, from) {
  const start = place(name, from);
  if (!start) return;
  if (!versions.has(start)) {
    const seen = new Set();
    const queue = [start];
    while (queue.length) {
      const key = queue.pop();
      if (seen.has(key)) continue;
      seen.add(key);
      const p = lock[key];
      for (const dep of Object.keys({ ...p.dependencies, ...p.optionalDependencies, ...p.peerDependencies })) {
        const k = place(dep, key);
        if (k) queue.push(k);
      }
    }
    const list = [...seen].map((k) => `${k.slice(k.lastIndexOf("node_modules/") + 13)}@${lock[k].version}`);
    versions.set(start, `${lock[start].version} ${sha([...new Set(list)].sort().join("\n"))}`);
  }
  return versions.get(start);
}

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

export function inputs(slug) {
  const app = join(root, "apps", slug);
  const guide = findFile(join(ui, "guides", slug));
  const queue = [...walk(join(app, "src")), join(app, "astro.config.mjs"), ...(guide ? [guide] : [])];
  const seen = new Set();
  const files = {};
  const packages = {};
  const add = (name, from) => {
    const v = version(name, from);
    if (v) packages[name] = v;
  };
  for (const name of BUILD) add(name, "");
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const mine = file.startsWith(app);
    const { text, hash } = load(file);
    if (!mine) files[relative(root, file).replace(/\\/g, "/")] = hash;
    // The list of guides asks for all of them. This tool's own is already in the queue.
    if (!text || uiName(file) === "guides/index.ts") continue;
    const next = importsOf(text, file);
    queue.push(...next.files);
    for (const p of next.packages) add(p, mine ? `apps/${slug}` : "packages/ui");
  }
  const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1)));
  return {
    "//": "Made by `npm run inputs`. Don't edit.",
    // What the pages show from the tool list: this tool, the ones under "More … tools", and guides that mention it.
    listed: sha(JSON.stringify([getTool(slug), nearby(slug).map((t) => [t.slug, t.name, t.tagline, t.hue, t.glyph, t.path]), guidesFor(slug)])),
    files: sorted(files),
    packages: sorted(packages),
  };
}

/** What differs between two versions of an inputs.json. */
function reasons(old, now) {
  if (!old) return ["new"];
  const out = old.listed === now.listed ? [] : ["its entry or neighbours in tools.ts"];
  for (const part of ["files", "packages"])
    for (const k of new Set([...Object.keys(old[part]), ...Object.keys(now[part])])) if (old[part][k] !== now[part][k]) out.push(k);
  return out;
}

/** Tools whose inputs.json is missing or out of date. With `write`, updates them. `why` collects the tools behind each reason. */
export function update(write, why = new Map()) {
  return tools.map((t) => t.slug).filter((slug) => {
    const file = join(root, "apps", slug, "inputs.json");
    const now = inputs(slug);
    const text = JSON.stringify(now, null, 2) + "\n";
    const old = existsSync(file) ? readFileSync(file, "utf8").replace(/\r\n/g, "\n") : "";
    if (old === text) return false;
    for (const r of reasons(old && JSON.parse(old), now)) why.set(r, [...(why.get(r) ?? []), slug]);
    if (write) writeFileSync(file, text);
    return true;
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes("--check");
  const why = new Map();
  const changed = update(!check, why);
  // The widest reasons first: often one of them could have been avoided.
  for (const [r, slugs] of [...why].sort((a, b) => b[1].length - a[1].length).slice(0, 12)) console.log(`${String(slugs.length).padStart(3)}  ${r}`);
  if (check && changed.length) {
    console.error(`Out of date: ${changed.join(", ")}. These tools wouldn't rebuild. Run "npm run inputs" and commit the result.`);
    process.exit(1);
  }
  console.log(changed.length ? `${changed.length} of ${tools.length} tools will rebuild: ${changed.join(", ")}` : `All ${tools.length} tools are up to date.`);
}
