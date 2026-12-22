// The list of tools behind every menu and search box. Tool pages load it when it's needed, so a new tool shows up
// everywhere without rebuilding them. Pages built long ago read this file too: add fields, but don't rename or remove any.
import { fillFor } from "@devsam/ui/palette.ts";
import { popularOrder } from "@devsam/ui/finder.ts";
import { categories, tools } from "@devsam/ui/tools.ts";

export const GET = () =>
  Response.json({
    categories,
    tools: tools.map((t) => ({
      name: t.name,
      short: t.short,
      tagline: t.tagline,
      path: `/${t.path}/`,
      category: t.category,
      glyph: t.glyph,
      fill: fillFor(t.hue),
      keywords: t.keywords,
      /** Place in the search results: the most used tools first. */
      rank: popularOrder.indexOf(t.slug),
    })),
  });
