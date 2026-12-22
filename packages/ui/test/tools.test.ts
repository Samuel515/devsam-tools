// Run with: npm test -w packages/ui
import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { popularOrder, searchTools, toolsForFile } from "../src/finder.ts";
import { categories, tools, toolsIn } from "../src/tools.ts";
import { fills, fillFor } from "../src/palette.ts";
import { articleLinks, guidesFor } from "../src/articles.ts";

const slugs = (list: { slug: string }[]) => list.map((t) => t.slug);

test("every tool sits in exactly one listed category", () => {
  for (const t of tools) assert.ok(categories.includes(t.category), `${t.slug}: ${t.category}`);
  assert.equal(categories.reduce((n, c) => n + toolsIn(c).length, 0), tools.length);
});

test("search matches names, jobs and categories, ignoring case", () => {
  assert.ok(slugs(searchTools("heic")).includes("image"));
  assert.ok(slugs(searchTools("MERGE")).includes("pdf"));
  assert.ok(slugs(searchTools("developer")).includes("minify"));
  assert.deepEqual(slugs(searchTools("zzzz")), []);
});

test("an empty search lists every tool, most popular first", () => {
  assert.deepEqual(slugs(searchTools("")).slice(0, 3), ["bg", "image", "pdf"]);
  assert.equal(searchTools("  ").length, tools.length);
});

test("popular order holds every tool exactly once", () => {
  assert.equal(new Set(popularOrder).size, tools.length);
  assert.deepEqual([...popularOrder].sort(), slugs(tools).sort());
});

test("dropped files are matched to the tools that open them", () => {
  assert.ok(slugs(toolsForFile("IMG_1.HEIC", "")).includes("image"));
  const pdf = slugs(toolsForFile("cv.pdf", "application/pdf"));
  for (const s of ["pdf", "pdfcompress", "pdf2img"]) assert.ok(pdf.includes(s), s);
  assert.ok(slugs(toolsForFile("photo", "image/png")).includes("compress"));
  assert.ok(slugs(toolsForFile("notes.md", "")).includes("md"));
  assert.equal(toolsForFile("clip.MOV", "")[0]?.slug, "vcompress");
  assert.equal(slugs(toolsForFile("clip", "video/mp4")).length, 6);
  assert.equal(toolsForFile("party.gif", "")[0]?.slug, "bg");
  assert.ok(slugs(toolsForFile("party.gif", "")).includes("sticker"));
  assert.deepEqual(slugs(toolsForFile("song.mp3", "audio/mpeg")), ["atrim"]);
  assert.deepEqual(slugs(toolsForFile("recording", "audio/wav")), ["atrim"]);
  assert.deepEqual(toolsForFile("model.stl", ""), []);
});

test("each hue maps to the nearest palette fill", () => {
  assert.equal(fillFor(45), fills.orange);
  assert.equal(fillFor(350), fills.pink);
  assert.equal(fillFor(5), fills.pink);
  assert.equal(fillFor(200), fills.blue);
  assert.equal(fillFor(100), fills.yellow);
});

test("guide links match the articles on the homepage app", () => {
  const dir = new URL("../../../apps/hub/src/data/articles/", import.meta.url);
  const hubSlugs = readdirSync(dir)
    .filter((f) => f.endsWith(".ts") && !["index.ts", "types.ts"].includes(f))
    .map((f) => readFileSync(new URL(f, dir), "utf8").match(/slug: "([^"]+)"/)![1]);
  assert.deepEqual(slugs(articleLinks).sort(), hubSlugs.sort());
  for (const a of articleLinks) for (const s of a.tools) assert.ok(slugs(tools).includes(s), `${a.slug}: ${s}`);
  assert.ok(slugs(guidesFor("pdfcompress")).includes("compress-pdf-under-1mb-2mb"));
  assert.deepEqual(guidesFor("dev"), []);
});

test("a file lists the tool named for its type first", () => {
  assert.equal(toolsForFile("IMG_1.HEIC", "")[0]?.slug, "image");
});
