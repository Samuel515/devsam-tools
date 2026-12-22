// Serves the whole site locally the way devsamtools.com is laid out:
// the hub at /, every tool at /<path>/. Build the apps first (npm run build).
// Usage: node scripts/preview-site.mjs [--port 4400]
import { cpSync, existsSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, ".preview");
const port = Number(process.argv[process.argv.indexOf("--port") + 1]) || 4400;

const registry = readFileSync(join(root, "packages/ui/src/tools.ts"), "utf8");
const apps = [...registry.matchAll(/slug: "([^"]+)",[\s\S]*?path: "([^"]+)"/g)].map((m) => ({ slug: m[1], path: m[2] }));

rmSync(out, { recursive: true, force: true });
cpSync(join(root, "apps/hub/dist"), out, { recursive: true });
for (const { slug, path } of apps) {
  const dist = join(root, "apps", slug, "dist");
  if (!existsSync(dist)) { console.warn(`skipped ${slug}: not built`); continue; }
  cpSync(dist, join(out, path), { recursive: true });
}

const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript",
  ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".wasm": "application/wasm", ".xml": "application/xml", ".txt": "text/plain",
  ".onnx": "application/octet-stream",
};

/** What each app allows, from its _headers file, so a blocked camera or microphone shows up here and not first on the live site. */
const policy = (dir) => {
  const file = join(dir, "_headers");
  return existsSync(file) ? readFileSync(file, "utf8").match(/Permissions-Policy: (.+)/)?.[1]?.trim() : undefined;
};
const policies = new Map(apps.map((a) => [a.path, policy(join(out, a.path))]));
const hubPolicy = policy(out);

const find = (url) => {
  const p = join(out, normalize(decodeURIComponent(url.split("?")[0])));
  if (!p.startsWith(out)) return null;
  if (existsSync(p) && statSync(p).isFile()) return p;
  if (existsSync(join(p, "index.html"))) return join(p, "index.html");
  if (existsSync(`${p}.html`)) return `${p}.html`;
  return null;
};

createServer((req, res) => {
  let file = find(req.url);
  let status = 200;
  if (!file) {
    status = 404;
    const tool = apps.find((a) => req.url.startsWith(`/${a.path}/`));
    file = join(out, tool ? tool.path : "", "404.html");
  }
  let body = readFileSync(file);
  const type = types[extname(file)] ?? "application/octet-stream";
  if (type.startsWith("text/html")) body = body.toString().replaceAll("https://devsamtools.com/", "/");
  const allowed = policies.get(req.url.split("/")[1]) ?? hubPolicy;
  res.writeHead(status, { "content-type": type, ...(allowed ? { "permissions-policy": allowed } : {}) });
  res.end(body);
}).listen(port, () => console.log(`Preview at http://localhost:${port}/`));
