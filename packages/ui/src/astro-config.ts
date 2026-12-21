// Shared Astro config for every tool app: `export default toolConfig("md")`.
import { defineConfig, type AstroUserConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { offlineList } from "./offline";
import { sitemapXml } from "./sitemap-xml";
import { origin, toolBase, type ToolSlug } from "./tools";

export function toolConfig(slug: ToolSlug, extra: AstroUserConfig = {}) {
  return defineConfig({
    site: origin,
    base: toolBase(slug),
    integrations: [
      react(),
      // With a base path, Astro lists the main page twice: with and without the final slash.
      sitemap({ lastmod: new Date(), filter: (page) => page.endsWith("/") }),
      sitemapXml(),
      offlineList(`${toolBase(slug)}/`),
    ],
    build: { inlineStylesheets: "always" },
    ...extra,
    vite: {
      ...extra.vite,
      plugins: [tailwindcss(), ...((extra.vite?.plugins as never[]) ?? [])],
      worker: { format: "es", ...extra.vite?.worker },
      build: { chunkSizeWarningLimit: 4000, ...extra.vite?.build },
    },
  });
}
