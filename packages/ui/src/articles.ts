// The long guides at devsamtools.com/guides/<slug>/, for linking from tool pages.
// The full articles live in apps/hub/src/data/articles; a test keeps the two in step.
import type { ToolSlug } from "./tools.ts";

export type ArticleLink = { slug: string; title: string; description: string; tools: ToolSlug[] };

export const articleLinks: ArticleLink[] = [
  {
    slug: "compress-pdf-under-1mb-2mb",
    title: "How to compress a PDF under 1 MB or 2 MB for job and school portals",
    description: "Get CVs, certificates and scans under a portal's size limit without making them unreadable.",
    tools: ["pdfcompress", "pdf", "resize"],
  },
  {
    slug: "open-convert-heic-on-windows",
    title: "How to open and convert iPhone HEIC photos on Windows",
    description: "Three easy ways to open HEIC photos on a Windows PC, and how to turn them into JPG.",
    tools: ["image", "compress", "photo"],
  },
  {
    slug: "remove-location-from-photos",
    title: "How to remove location data from photos before you post them",
    description: "Check a photo for hidden GPS data and strip it before you share it.",
    tools: ["photo", "image", "blur"],
  },
  {
    slug: "png-vs-jpg-vs-webp-vs-avif",
    title: "PNG vs JPG vs WebP vs AVIF: which image format to use",
    description: "What each format is good at, and which to pick for photos, screenshots and websites.",
    tools: ["image", "compress", "resize"],
  },
  {
    slug: "strong-password-you-can-remember",
    title: "How to make a strong password you can actually remember",
    description: "Passphrases, length versus symbols, and how to keep a strong password in your head.",
    tools: ["password"],
  },
  {
    slug: "install-and-use-offline",
    title: "How to install devsam tools and use them offline",
    description: "Put the tools on your phone or computer like an app, and use them without internet.",
    tools: ["bg"],
  },
];

export const guidesFor = (slug: ToolSlug) => articleLinks.filter((a) => a.tools.includes(slug));
