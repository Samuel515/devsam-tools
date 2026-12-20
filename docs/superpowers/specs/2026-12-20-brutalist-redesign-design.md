# devsamtools.com redesign: neo-brutalist directory

Date: 2026-12-20. Mockups: `.superpowers/brainstorm/742-1797794431/content/` (home-directions, tool-page-v2, background-ideas).

## Why

The current look (dark, soft glass, muted gradients, Geist) reads as AI-generated and is dull to use. Samuel wants devsamtools.com to feel like a real product people remember: playful, straight to the point, very little story. Neo-brutalism is his favourite style. References he likes: browserytools.com for the directory structure, and ezgif.com for how an ad-supported tool page is laid out.

The money angle: search is the only traffic source and income will come from AdSense. So the redesign has to keep the long, useful text on every tool page, help visitors move between tools (more pages per visit), and leave room for ads that never get in the way of the tool.

## Goals

- One neo-brutalist look across the homepage, all 17 tool apps, guides and legal pages, shipped together.
- Homepage as a fast directory: search, categories, dense tool grid.
- Tool pages focused on the tool, with all existing content kept below it.
- A few memorable, playful moments: throwable stickers on the homepage, ticker bands, an interactive pixel grid, confetti when a download is ready.
- Ad slots in ezgif-like positions, still switched off until AdSense approves.

## Non-goals (for this project)

- New tools. They come next, in batches, and will inherit this design.
- Translations. Comes after new tools, only for the tools that get traffic. This project just keeps page text easy to extract later.
- Changing what any tool does. Tool logic, file handling and options stay as they are.
- Passing a file dropped on the homepage into a tool. v1 only suggests tools (see below).

## Anti-goals

- Anything decorative behind or inside the tool controls. The tool stays calm and obvious: one main action, defaults first.
- Slower tool pages. No heavy libraries for the effects, nothing that delays the tool becoming usable.
- Losing indexed content or URLs. Every current URL, title, description, heading and paragraph of guide text stays.
- Copying BrowseryTools' or ezgif's look. We take structure from them, the design is ours.

## Approaches considered

1. **Restyle from the shared layer (chosen).** All tools take their controls' look from `packages/ui/src/styles/base.css` (`btn`, `field`, `label`, `card`, `dropzone`...) and share the header, footer, layout and content components in `packages/ui`. Rewrite those, rebuild the hub homepage, then fix each app's leftovers. One PR, one switch-over, tool logic untouched.
2. Pilot one tool first. Rejected: the shared parts change every tool anyway, so the site would look half-changed for days.
3. Rebuild every tool screen with a ready-made neo-brutalism kit. Rejected: weeks of work and risk of breaking tools that work today.

Samuel approved approach 1 on 2026-12-20 ("go with it").

## Visual system

- **Style:** neo-brutalism. Thick black borders (2.5 to 3px), hard offset shadows with no blur (3 to 6px), bold flat colours, chunky rounded corners (10 to 16px). Pressing a button moves it into its shadow.
- **Fonts:** Archivo Black for headings and the logo, Space Grotesk for everything else. Self-hosted via Fontsource (both OFL). Monospace for code areas: keep Geist Mono.
- **Palette:** cream page `#FFF4DE` (hero), white `#FFFFFF` (content), lilac `#F3F0FF` (sidebar, footer), ink `#111111`. Bold fills: yellow `#FFE14D`, pink `#FF8FB8`, blue `#7CC4FF`, green `#7EE0B8`, orange `#FFA45C`, purple `#C3A6FF`. Primary buttons are yellow with black text.
- **Tool colours:** each tool keeps a colour of its own, mapped from its current hue to the nearest fill above, used for its icon tile and the tool panel tint.
- **Light by default** for everyone (neo-brutalism looks best light). The dark toggle stays: near-black page, light borders and shadows, same fills slightly deeper. The saved choice still wins.
- **Accessibility:** text contrast at least WCAG AA on every fill, visible focus rings (thick outline in ink), all effects off under `prefers-reduced-motion`.

## Homepage (apps/hub)

Top to bottom:

1. **Top bar:** `S/ devsam tools` logo, search (filters tools as you type, `/` or Ctrl/⌘K focuses it), theme toggle.
2. **Hero** on cream: headline "Your files never leave your device.", one line "17 free tools. No uploads, no sign-up." (count comes from the tool list), and a **drop-any-file box**. Dropping a file shows the tools that accept that file type as buttons. The file is not passed on.
   - **Throwable stickers** behind the headline: chunky stickers of file types and tool symbols (JPG, PDF, PNG, HEIC, QR, ZIP, scissors, star...). Drag and fling; they bounce off the hero edges and spin. To make the interaction obvious: they drop in and bounce on first load, one carries a hand-drawn "throw me!" note with an arrow, hovering wiggles a sticker and shows the grab cursor. Stickers never cover the headline, search or drop box. On phones: fewer, smaller stickers, still draggable by touch.
3. **Ticker bands:** two tilted bands under the hero, yellow one scrolling tool jobs ("HEIC → JPG ✶ MERGE PDF ✶ ..."), pink one scrolling promises ("NO UPLOADS ✶ NO SIGN-UP ✶ FREE ✶ OPEN SOURCE ✶ WORKS OFFLINE"), opposite directions. Homepage only.
4. **Directory:** left sidebar of categories with tool counts (Everything, Image, PDF, Text, Developer, Security, Money, Guides); main area with a "Popular" heading and a dense grid of tool cards (coloured icon tile, name, category). Clicking a category filters the grid in place; the page works without JavaScript (all tools listed). On phones the sidebar becomes a horizontal row of category chips.
5. **Why private** section on the **interactive pixel grid**: graph-paper background where squares near the cursor pop up in bold colours and fade; a click drops a bigger burst. Short statements on top: nothing is uploaded, works offline, open source. Canvas only runs while the section is on screen.
6. **Guides:** cards for the five guides.
7. **Footer:** Privacy, Terms, Contact, Guides, GitHub, "Built by devsam" (portfolio link, the only one on the site besides author credits).

Keep the existing JSON-LD (WebSite, ItemList), title and description.

## Tool pages (all 17 apps, via ToolLayout and shared components)

Focused layout, no sidebar, centred column (~780px for text, the tool panel may go wider where it needs to, e.g. PDF Toolkit, Markdown Reader).

1. **Top bar:** `S/ devsam tools` (links to devsamtools.com), search across all tools, "All tools" menu button, theme toggle. Same bar on guides and legal pages.
2. Breadcrumb, H1 with the tool's icon tile, one-line description.
3. **Quick links** row of pills to the tool's preset pages (existing conversion/task pages, e.g. HEIC → JPG).
4. **Tool panel:** tinted card with thick border and big shadow. Big dashed drop zone, options as chunky selects/segmented controls, one yellow primary button.
5. **Ad slot** `belowTool` (wide).
6. Quick how-to: three numbered steps.
7. **More [category] tools:** six tiles.
8. Features: coloured boxes.
9. **Ad slot** `inContent`.
10. Full guide (existing text): yellow "On this page" box, then the sections; tables styled with thick borders.
11. **Ad slot** `inContent` (second instance).
12. FAQ (expandable).
13. Related guides.
14. **All free tools:** every tool grouped by category (like ezgif's menu).
15. Footer.

**Confetti:** when a result is ready to download (the moment the download button or link appears for a finished job), a burst of brutalist confetti fires from that button. Once per job, not on every click; off under reduced motion. One shared helper in `packages/ui` (no library), called from each tool where its result becomes ready.

No stickers, bands or pixel grid on tool pages.

## Ads

- Keep `adsEnabled()` false and the slot IDs empty; nothing renders until approval.
- Positions: below the tool, before the guide, before the FAQ. Never inside the tool panel, never sticky over content.
- Reserve no empty space while ads are off.

## What stays the same

URLs, routes and workers; `wrangler.jsonc` files; sitemaps and robots; titles, descriptions, canonical URLs, JSON-LD; all guide and FAQ text; privacy-first behaviour; Cloudflare Web Analytics.

## Delivery

- One branch, one PR to `main` in devsam-tools. Header change from `claude/tools-header-home` is folded in.
- Before merging: build every app, run `astro check`, the SEO check script and the existing tests; crawl the combined build for broken links; check each tool works end to end (drop a real file, get a result, confetti fires).
- Samuel reviews a local preview of the combined site in the Browser pane before merging. Merging deploys through the GitHub-connected Workers.

## Left to the builder

- Exact component structure and class names in `packages/ui`.
- Sticker set per tool symbol, exact sizes and physics constants (match the demo feel).
- Which file types map to which tools in the drop box (derive from each tool's accepted types).
- Per-app fixes where a tool's own markup doesn't fit the new styles.
- The dark theme's exact shades, within the rules above.

## Calls made while writing this up (check these)

- "Popular" on the homepage shows every tool, ordered: Background Remover, Image Converter, PDF Toolkit, Image Compressor, Image Resizer, PDF Compressor, QR Code Generator, Word Counter, then the rest. Real ordering by visits can come later from Web Analytics.
- Guides, legal pages and 404 pages get the same top bar, footer and prose styling; no special effects.
- Social share images (og.png) and favicons stay as they are for now.
- The circular theme-switch animation stays.
- Archivo Black and Space Grotesk only cover Latin scripts. Fine for English, French, Spanish, Portuguese; any non-Latin language later will need a fallback font.
