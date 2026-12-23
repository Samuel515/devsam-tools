// The home page, guides and legal pages at the root of devsamtools.com. Each tool is its own Worker under /<path>/.
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { copyFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { offlineList } from "@devsam/ui/offline.ts";
import { origin, tools } from "@devsam/ui/tools.ts";

// Every tool publishes its own sitemap. /sitemap.xml lists them with this app's pages, so nothing is fetched at build time.
const toolSitemaps = tools.map((t) => `${origin}/${t.path}/sitemap.xml`);

/** @returns {import("astro").AstroIntegration} */
const sitemapAlias = () => ({
  name: "sitemap-alias",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const out = fileURLToPath(dir);
      await copyFile(`${out}/sitemap-index.xml`, `${out}/sitemap.xml`);
    },
  },
});

export default defineConfig({
  site: origin,
  integrations: [
    sitemap({ lastmod: new Date(), customSitemaps: toolSitemaps, filter: (page) => !page.endsWith("/offline/") }),
    sitemapAlias(),
    offlineList("/", {
      extra: ["/manifest.webmanifest", "/tools.json", "/favicon.svg", "/favicon.ico", "/app-192.png", "/app-512.png"],
      tools: tools.map((t) => `/${t.path}/`),
    }),
  ],
  build: { inlineStylesheets: "always" },
  vite: { plugins: [tailwindcss()] },
});
