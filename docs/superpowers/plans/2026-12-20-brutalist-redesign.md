# Neo-brutalist redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle devsamtools.com (hub + 17 tool apps) in the approved neo-brutalist directory design, with stickers, ticker bands, pixel grid and download confetti.

**Architecture:** Change the shared layer first: tool registry data, `packages/ui/src/styles/base.css` tokens and component classes, and the shared Astro/React components every app uses. Then rebuild the hub homepage, then pass through each app to move quick links above the tool and fire confetti when a result is ready. Tool logic is not touched.

**Tech Stack:** Astro 7 static, React 19 islands, Tailwind v4, npm workspaces, Node 22 `node:test` with type stripping, Fontsource.

**Spec:** `docs/superpowers/specs/2026-12-20-brutalist-redesign-design.md`

## Global Constraints

- Fonts: Archivo Black (headings, logo), Space Grotesk (everything else), Geist Mono kept for code. Self-hosted via Fontsource.
- Colours: cream `#FFF4DE`, white `#FFFFFF`, lilac `#F3F0FF`, ink `#111111`; fills yellow `#FFE14D`, pink `#FF8FB8`, blue `#7CC4FF`, green `#7EE0B8`, orange `#FFA45C`, purple `#C3A6FF`. Primary button: yellow with ink text.
- Borders 2.5 to 3px ink, hard shadows 3 to 6px with no blur, radius 10 to 16px. Pressed buttons move into their shadow.
- Light theme by default; saved theme choice still wins; dark theme = near-black page, light borders and shadows.
- Every effect is off under `prefers-reduced-motion: reduce`.
- No new runtime libraries for effects (no physics, confetti or animation packages).
- Every existing URL, title, description, canonical, JSON-LD, heading and guide/FAQ paragraph stays.
- Ads stay off: `adsEnabled()` false, slot IDs empty, no reserved space.
- Text contrast WCAG AA; visible focus outline on every interactive element.
- Commit messages: plain, no co-author trailers.

## Review Focus

1. A visitor with JavaScript off on the homepage still sees every tool listed and every link works (category filter and search are enhancements).
2. A file type no tool accepts dropped on the homepage box shows a clear "No tool for this file yet" message, not nothing.
3. Confetti fires once per finished job: downloading the same result twice, or "Download all" after single downloads, does not fire again; a new job fires again.
4. Phones (375px): stickers never cover the headline, search or drop box; sidebar becomes chips; tool panel does not overflow sideways.
5. Dark theme: every fill keeps readable text and borders/shadows stay visible.

Tests for 1 to 3 are in Tasks 1, 2 and 6; 4 and 5 are checked in Task 9.

---

## File structure

- `packages/ui/src/tools.ts` — add `category`, `accepts`, `keywords` per tool; exports for grouping, search, file matching, colour.
- `packages/ui/src/palette.ts` (new) — the six fills and `fillFor(hue)`.
- `packages/ui/src/articles.ts` (new) — guide links (slug, title, tools) shared by hub and tool pages.
- `packages/ui/src/lib/celebrate.ts` (new) — confetti burst + once-per-job gate.
- `packages/ui/src/lib/stickers.ts` (new) — pure sticker physics step.
- `packages/ui/test/*.test.ts` (new) — unit tests.
- `packages/ui/src/styles/base.css` — rewritten tokens and component classes.
- `packages/ui/src/components/` — Header, Footer, ToolHero, Explainer, Guide, OtherTools, TopicSection, Breadcrumbs, AdSlot restyled; new `QuickLinks.astro`, `AllTools.astro`, `RelatedGuides.astro`, `ToolSearch.astro`.
- `packages/ui/src/react/` — Dropzone, ui.tsx (`Segmented`, `ToolCard`) restyled.
- `apps/hub/src/` — new homepage sections in `components/`, `pages/index.astro` rebuilt.
- `apps/*/src/components/*Page.astro` and tool React components — quick links moved, `celebrate()` calls.
- `scripts/preview-site.mjs` (new) — merges all `dist` folders into one site and serves it locally.

---

### Task 1: Tool registry data, palette and articles

**Files:**
- Modify: `packages/ui/src/tools.ts`, `packages/ui/package.json`, `package.json`
- Create: `packages/ui/src/palette.ts`, `packages/ui/src/articles.ts`, `packages/ui/test/tools.test.ts`
- Modify: `apps/hub/src/data/hub.ts` (read category from tools.ts; keep its long descriptions)

**Interfaces:**
- Produces:
  - `type Category = "Image" | "PDF" | "Text" | "Developer" | "Security" | "Money"`
  - `Tool` gains `category: Category; accepts: string[]; keywords: string[]` (`accepts` = lowercase extensions without dot, empty for tools that take no file).
  - `categories: Category[]` in sidebar order: Image, PDF, Text, Developer, Security, Money.
  - `toolsIn(category: Category): Tool[]`
  - `popularOrder: ToolSlug[]` = `["bg","image","pdf","compress","resize","pdfcompress","qr","words", ...rest in tools order]`
  - `searchTools(query: string): Tool[]` — case-insensitive, matches name, short, tagline, category, keywords; empty query returns all in `popularOrder`.
  - `toolsForFile(name: string, mime: string): Tool[]` — by extension, falling back to mime (`image/*` → tools accepting any image extension, `application/pdf` → pdf).
  - `palette.ts`: `fills = { yellow:"#FFE14D", pink:"#FF8FB8", blue:"#7CC4FF", green:"#7EE0B8", orange:"#FFA45C", purple:"#C3A6FF" }`, `fillFor(hue: number): string` nearest by circular hue distance using anchors yellow 95, orange 55, pink 350, purple 300, blue 240, green 165.
  - `articles.ts`: `articleLinks: { slug: string; title: string; description: string; tools: ToolSlug[] }[]`, `guidesFor(slug: ToolSlug)`.

Category assignment: Image = image, compress, resize, bg, photo; PDF = pdf2img, pdf, pdfcompress; Text = md, words, qr, qrscan; Developer = dev, minify, obfuscate; Security = password; Money = statement.

- [ ] **Step 1: Add test runner.** `packages/ui/package.json` gets `"scripts": { "test": "node --test \"test/*.test.ts\"" }`; root `package.json` gets `"test": "npm run test --workspaces --if-present"`.
- [ ] **Step 2: Write failing tests** in `packages/ui/test/tools.test.ts`:
  - every tool has a category in `categories`; `toolsIn` counts sum to `tools.length`.
  - `searchTools("heic")` includes `image`; `searchTools("MERGE")` includes `pdf`; `searchTools("")` starts with `bg, image, pdf`.
  - `toolsForFile("IMG_1.HEIC", "")` includes `image`; `toolsForFile("cv.pdf", "application/pdf")` includes `pdf`, `pdfcompress`, `pdf2img`; `toolsForFile("song.mp3", "audio/mpeg")` is `[]`.
  - `fillFor(45)` is orange, `fillFor(350)` pink, `fillFor(5)` pink, `fillFor(200)` blue.
  - every `articleLinks[i].tools` entry is a real slug; each hub article slug in `apps/hub/src/data/articles/index.ts` appears in `articleLinks` (import the list).
- [ ] **Step 3: Run** `npm test -w packages/ui` — expect FAIL (exports missing).
- [ ] **Step 4: Implement** the exports above; fill `accepts` from each tool's current Dropzone `accept` prop; `keywords` from its quick-link/conversion names.
- [ ] **Step 5: Run** `npm test -w packages/ui` — PASS; `npm run build -w apps/hub` — succeeds.
- [ ] **Step 6: Commit** "tools: categories, file types, search and palette".

### Task 2: Celebration and sticker logic

**Files:**
- Create: `packages/ui/src/lib/celebrate.ts`, `packages/ui/src/lib/stickers.ts`, `packages/ui/test/effects.test.ts`

**Interfaces:**
- Produces:
  - `celebrate(from: Element, jobKey: string): void` — no-op if reduced motion or `jobKey` already celebrated in this page load; otherwise appends ~34 absolutely positioned squares/circles (ink border, palette fills) to `document.body` at `from`'s centre, animates with `requestAnimationFrame` (gravity 0.35, 70 frames, fade), removes them.
  - `createGate(): (key: string) => boolean` — true the first time a key is seen (used inside `celebrate`, exported for tests).
  - `type Body = { x:number; y:number; vx:number; vy:number; r:number; vr:number; size:number; held:boolean }`
  - `step(bodies: Body[], width: number, height: number, avoid: {x:number;y:number;w:number;h:number}[]): void` — friction 0.985, spin damping 0.97, bounce 0.8 off edges and off `avoid` rects; held bodies don't move.
- [ ] **Step 1: Failing tests:** gate returns true, false for same key, true for a new key; `step` keeps a body inside 0..width-size after 500 steps from high velocity; a body moving into an `avoid` rect ends outside it; a held body's position doesn't change.
- [ ] **Step 2: Run** `npm test -w packages/ui` — FAIL.
- [ ] **Step 3: Implement** both files (DOM code in `celebrate` only; `step` pure).
- [ ] **Step 4: Run** — PASS. **Commit** "ui: confetti and sticker physics".

### Task 3: Design tokens, fonts and base component classes

**Files:**
- Modify: `packages/ui/src/styles/base.css`, root `package.json` (add `@fontsource/archivo-black`, `@fontsource-variable/space-grotesk`; keep geist-mono; remove `@fontsource-variable/geist` once unused), `packages/ui/src/layouts/ToolLayout.astro` and `apps/hub/src/layouts/HubLayout.astro` (font preloads, default theme light in the inline script, `--fill` from `fillFor(tool.hue)` on `<html>`), `packages/ui/src/react/Dropzone.tsx`, `packages/ui/src/react/ui.tsx`

**Interfaces:**
- Consumes: `fillFor` (Task 1).
- Produces CSS classes later tasks use (keep existing names so 9,000 lines of tool markup restyle automatically): `btn`, `btn-primary` (yellow), `btn-ghost`, `btn-sm`, `btn-icon`, `field`, `label`, `card`, `pill`, `seg`/`segment`, `dropzone`, `prose`; new: `panel` (tool panel: tinted with `--fill` at ~25% over white, 3px border, 6px shadow), `brut-shadow`, `tile` (icon tile in `--fill`), `font-display` (Archivo Black). Tokens keep their names (`--bg`, `--fg`, `--line`, `--accent`...) with new values; `--accent` becomes ink, `--fill` the tool colour.
- [ ] **Step 1:** Rewrite tokens for light (default) and dark per Global Constraints; `@theme` fonts to Space Grotesk / Archivo Black / Geist Mono; restyle each class above. Default theme script: `light` unless `localStorage.theme === "dark"`.
- [ ] **Step 2:** Restyle `Dropzone` (3px dashed ink border, white, bold title) and `Segmented`/`ToolCard` to use the new classes.
- [ ] **Step 3: Verify:** `npm run build -w apps/image && npm run build -w apps/pdf && npm run build -w apps/hub` succeed; `npm run check -w apps/image` 0 errors. Open `apps/image/dist` via Task 8's preview (or `astro preview`) and screenshot: borders, shadows, fonts visible; no Geist in computed body font.
- [ ] **Step 4: Commit** "ui: neo-brutalist tokens, fonts and controls".

### Task 4: Shared page chrome (top bar, search, footer)

**Files:**
- Modify: `packages/ui/src/components/Header.astro`, `Footer.astro`, `Breadcrumbs.astro`
- Create: `packages/ui/src/components/ToolSearch.astro`

**Interfaces:**
- Consumes: `searchTools`, `toolUrl`, `fillFor`, `origin`.
- Produces: `<Header slug?>` = logo `S/ devsam tools` → `${origin}/`, `/ ToolName` when slug (keeps current link behaviour), `<ToolSearch />`, "All tools" menu (grouped by category with counts), theme toggle (keep circle animation). `<ToolSearch placeholder?>`: input with a results popover of up to 8 tools; `/` and Ctrl/⌘K focus it; Enter opens first result; Escape closes; works as a plain link list to `${origin}/` without JS. `<Footer>`: Privacy, Terms, Contact, Guides, GitHub, "Built by devsam" (portfolio).
- [ ] **Step 1:** Build components to the mockup `tool-page-v2.html` top bar and footer.
- [ ] **Step 2: Verify:** build image + hub; in the preview, typing "heic" shows Image Converter; `/` focuses search; Escape closes; tab order reaches every control with a visible focus ring; at 375px the bar fits (search collapses to an icon button that expands).
- [ ] **Step 3: Commit** "ui: brutalist top bar, search and footer".

### Task 5: Tool page content components

**Files:**
- Modify: `packages/ui/src/components/ToolHero.astro`, `Explainer.astro`, `Guide.astro`, `TopicSection.astro`, `OtherTools.astro`, `AdSlot.astro`
- Create: `packages/ui/src/components/QuickLinks.astro`, `RelatedGuides.astro`, `AllTools.astro`

**Interfaces:**
- Consumes: `toolsIn`, `categories`, `guidesFor`, `fillFor`.
- Produces:
  - `<ToolHero title intro slug?>` — H1 with tile icon, one line intro.
  - `<QuickLinks items={{href:string;label:string;current?:boolean}[]} />` — pill row.
  - `<Explainer>` keeps its props; new internal order: how-to steps (numbered boxes) → `<OtherTools slug>` now "More {category} tools", 6 tiles (same category first, then `related`) → features (coloured boxes cycling fills) → `AdSlot inContent` → `Guide` (main page only, yellow "On this page" box built from section headings, thick-bordered tables) → `AdSlot inContent` → FAQ → `<RelatedGuides slug>` (hidden when none) → `<AllTools current={slug}>` (every tool grouped by category). JSON-LD unchanged.
- [ ] **Step 1:** Implement; keep every heading id and text.
- [ ] **Step 2: Verify:** build image; in `apps/image/dist/index.html` the h2 order is: How to convert…, More image tools, Features, Image Converter guide, Frequently asked questions, Related guides, All free tools; word count within 5% of before (2006). `npm run seo` reports no problems.
- [ ] **Step 3: Commit** "ui: tool page sections in the new order".

### Task 6: Homepage

**Files:**
- Modify: `apps/hub/src/pages/index.astro`, `apps/hub/src/layouts/HubLayout.astro`
- Create in `apps/hub/src/components/`: `Hero.astro` (+ `Stickers.ts` client script), `DropAnyFile.astro`, `TickerBands.astro`, `Directory.astro`, `WhyPrivate.astro` (+ `PixelGrid.ts`), `GuideCards.astro`

**Interfaces:**
- Consumes: `tools`, `categories`, `toolsIn`, `popularOrder`, `toolsForFile`, `searchTools`, `step` (Task 2), `articleLinks`, `fills`.
- Produces: the homepage per spec sections 1 to 7.
  - Hero: copy "Your files never leave your device." / "{n} free tools. No uploads, no sign-up." (`n = tools.length`). Stickers: 10 labels (JPG, PDF, PNG, HEIC, QR, ZIP, ✂, ★, { }, Aa); drop-in on load; one with a hand-drawn "throw me!" note + arrow (SVG); hover wiggle; grab cursor; text/search/drop box rects passed as `avoid`; 5 stickers under 640px. Static positions with reduced motion.
  - DropAnyFile: accepts any file (click or drop); result lists `toolsForFile` as yellow buttons linking to the tool; empty result shows "No tool for this file yet. Browse all tools below." Nothing is uploaded or stored.
  - TickerBands: yellow band (tool jobs from tool keywords) and pink band ("NO UPLOADS ✶ NO SIGN-UP ✶ FREE ✶ OPEN SOURCE ✶ WORKS OFFLINE"), opposite directions, tilted -3° / 2°, CSS animation only.
  - Directory: sidebar (Everything + categories with counts + Guides anchor), "Popular" grid of all tools in `popularOrder`; clicking a category filters cards in place and updates the heading; all cards present in HTML; chips under 768px.
  - WhyPrivate: canvas grid (cell 26px), hover radius 70, click radius 170, decay 0.955; runs only while intersecting; three statements: nothing is uploaded, works offline, open source (link to repo).
  - GuideCards: the five articles from `articleLinks`.
  - Keep title, description, WebSite + ItemList JSON-LD.
- [ ] **Step 1: Failing test** `packages/ui/test/tools.test.ts` addition: `popularOrder` contains every slug exactly once.
- [ ] **Step 2:** Run, fail, implement `popularOrder` fix if needed, pass.
- [ ] **Step 3:** Build sections to the approved mockups.
- [ ] **Step 4: Verify** in the preview (Task 8): with JS disabled (`javascript_tool` can't disable; use `curl` the HTML) every tool link exists in the HTML; drop a `.heic` → Image Converter button; drop an `.mp3` → the "No tool" message; stickers can be dragged (pointer events via the browser tools); pixel grid lights under the cursor; reduced-motion emulation stops bands and stickers.
- [ ] **Step 5:** Restyle the other hub pages (guides index, guide articles, privacy, terms, contact, 404) through `HubLayout`, `ProsePage` and the shared Header/Footer: prose in the new fonts, thick-bordered tables and callouts, no effects. Verify each builds and its h1/h2 text is unchanged.
- [ ] **Step 6: Commit** "hub: neo-brutalist directory homepage".

### Task 7: Per-app pass (quick links, confetti, leftovers)

Do in three commits: (a) image, compress, resize, bg, photo, pdf2img; (b) pdf, pdfcompress, md, words, qr, qrscan; (c) dev, minify, obfuscate, password, statement.

**Files:** each `apps/<app>/src/components/*Page.astro` (or `pages/index.astro`) and the app's main React component.

**Interfaces:**
- Consumes: `QuickLinks`, `ToolHero`, `celebrate(from, jobKey)`.
- [ ] **Step 1 (per app):** Replace the app's "Popular …" pill section with `<QuickLinks>` placed right after `ToolHero`/intro and before the tool section; wrap the tool in the `panel` class instead of `card`.
- [ ] **Step 2 (per app):** Call `celebrate(downloadButtonEl, jobKey)` when a job's result becomes ready (the state change that renders the download button/link). `jobKey` = something unique per job run (e.g. a run counter or the result's object URL). Tools with no file result (words, password, qr text, dev, minify, obfuscate, md): fire on first successful copy or download of a new result. Statement (waitlist): fire after a successful sign-up.
- [ ] **Step 3 (per app):** Fix anything that looks off in the new styles (overflow, low contrast, colours hard-coded to the old dark theme: search for `bg-white/`, `text-white`, `oklch(` in the app).
- [ ] **Step 4: Verify per commit:** `npm run build -w apps/<app>` and `npm run check -w apps/<app>` 0 errors for each app in the group; in the preview, run each tool with a real file (fixtures: any small JPG, PNG, a 2-page PDF) and see confetti once; download again: no confetti.
- [ ] **Step 5: Commit** "apps: new layout and confetti (group a|b|c)".

### Task 8: Local preview of the whole site

**Files:**
- Create: `scripts/preview-site.mjs`, `.claude/launch.json` entry `devsamtools-preview` (port 4400)
- Modify: root `package.json` (`"preview:site": "node scripts/preview-site.mjs"`)

**Interfaces:**
- Produces: `node scripts/preview-site.mjs [--port 4400]` — copies `apps/hub/dist` to `.preview/` root and each `apps/<app>/dist` to `.preview/<tool.path>/` (path from `tools.ts`), then serves `.preview` with node `http` (index.html for directories, 404.html fallback, correct content types incl. `.wasm`, `.mjs`). Rewrites absolute `https://devsamtools.com/` links to `/` in served HTML only. `.preview/` added to `.gitignore`.
- [ ] **Step 1:** Implement; do this task before Task 3's visual check if convenient (it has no dependencies).
- [ ] **Step 2: Verify:** after `npm run build`, `curl -s -o /dev/null -w "%{http_code}" localhost:4400/image-converter/heic-to-jpg/` → 200; `/nope/` → 404 page.
- [ ] **Step 3: Commit** "scripts: local preview of the combined site".

### Task 9: Whole-site verification and PR

- [ ] **Step 1:** `npm run build` (all 18) and `npm run check` — 0 errors; `npm test` — all pass (ui + statement); `npm run seo` — no problems.
- [ ] **Step 2:** Crawl the preview for broken internal links (reuse the crawl approach from the move: every `href` on every page returns 200 or a known 404 page).
- [ ] **Step 3:** In the Browser pane at 1280px and 375px, light and dark: homepage, image converter, pdf toolkit, md reader, a guide, privacy. Check Review Focus 4 and 5. Screenshot each for Samuel.
- [ ] **Step 4:** Samuel reviews the preview. Apply his changes.
- [ ] **Step 5:** Push the branch and open the PR with `gh` (`C:\Program Files\GitHub CLI\gh.exe`), no attribution footer. Merge is Samuel's.
