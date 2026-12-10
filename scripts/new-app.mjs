// Scaffolds the shared files for a tool app.
// Usage: node scripts/new-app.mjs <slug>
// The slug must already exist in packages/ui/src/tools.ts.
// Existing files are never overwritten.
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const slug = process.argv[2];
if (!slug) {
  console.error("Usage: node scripts/new-app.mjs <slug>");
  process.exit(1);
}
const root = join("apps", slug);
const registry = await readFile("packages/ui/src/tools.ts", "utf8");
const path = registry.match(new RegExp(`slug: "${slug}",[\\s\\S]*?path: "([^"]+)"`))?.[1];
if (!path) throw new Error(`${slug} isn't in packages/ui/src/tools.ts`);

const files = {
  "package.json": JSON.stringify(
    {
      name: `@devsam/${slug}`,
      private: true,
      type: "module",
      scripts: {
        dev: "astro dev",
        build: "astro check && astro build && node ../../scripts/check-assets.mjs dist",
        preview: "astro preview",
        check: "astro check",
      },
      dependencies: { "@devsam/ui": "*" },
    },
    null,
    2,
  ) + "\n",
  "astro.config.mjs": `import { toolConfig } from "@devsam/ui/astro-config.ts";\n\nexport default toolConfig("${slug}");\n`,
  "tsconfig.json": JSON.stringify(
    {
      extends: "astro/tsconfigs/strict",
      include: [".astro/types.d.ts", "**/*"],
      exclude: ["dist"],
      compilerOptions: { jsx: "react-jsx", jsxImportSource: "react" },
    },
    null,
    2,
  ) + "\n",
  "src/pages/favicon.svg.ts": `import { faviconRoute } from "@devsam/ui/endpoints/favicon.ts";\n\nexport const GET = faviconRoute("${slug}");\n`,
  "src/pages/404.astro": `---
import NotFoundPage from "@devsam/ui/components/NotFoundPage.astro";
---

<NotFoundPage slug="${slug}" />
`,
  "wrangler.jsonc": `// Serves devsamc.xyz/tools/${path}/. Deploy settings: README.md
{
  "\$schema": "../../node_modules/wrangler/config-schema.json",
  "name": "devsam-${slug}",
  "main": "../../packages/ui/src/worker.ts",
  "compatibility_date": "2026-11-01",
  "assets": {
    "directory": "./dist",
    "base_path": "/tools/${path}",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "404-page",
    "run_worker_first": ["/*", "!/tools/*"]
  },
  "routes": [
    { "pattern": "devsamc.xyz/tools/${path}", "zone_name": "devsamc.xyz" },
    { "pattern": "devsamc.xyz/tools/${path}/*", "zone_name": "devsamc.xyz" }
  ]
}
`,
  "public/_headers": `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n\n/tools/${path}/_astro/*\n  Cache-Control: public, max-age=31536000, immutable\n`,
};

for (const [rel, content] of Object.entries(files)) {
  const file = join(root, rel);
  try {
    await access(file);
    console.log("skip  ", file);
    continue;
  } catch {}
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
  console.log("create", file);
}
