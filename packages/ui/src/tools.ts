// Registry of every tool in the family. Header menus, footers and
// "other tools" sections are generated from this list.

export type ToolSlug =
  | "md"
  | "image"
  | "pdf2img"
  | "compress"
  | "pdf"
  | "qr"
  | "dev"
  | "minify"
  | "obfuscate"
  | "bg"
  | "resize"
  | "pdfcompress"
  | "words"
  | "password"
  | "qrscan"
  | "photo"
  | "statement";

export type Tool = {
  slug: ToolSlug;
  name: string;
  /** Short label used in menus. */
  short: string;
  tagline: string;
  /** OKLCH hue of the tool's accent color. */
  hue: number;
  /** Two-letter glyph shown in the tool's icon. */
  glyph: string;
  /** The tool lives at devsamc.xyz/tools/<path>/. */
  path: string;
  /** Closely related tools, shown first in "Related tools". */
  related: ToolSlug[];
};

export const tools: Tool[] = [
  {
    slug: "md",
    name: "Markdown Reader",
    short: "Markdown",
    tagline: "Open, read, edit and export Markdown files.",
    hue: 255,
    glyph: "MD",
    path: "markdown-reader",
    related: ["dev", "words", "pdf"],
  },
  {
    slug: "image",
    name: "Image Converter",
    short: "Image converter",
    tagline: "Convert between PNG, JPG, WebP, AVIF, GIF, BMP, ICO and HEIC.",
    hue: 45,
    glyph: "IM",
    path: "image-converter",
    related: ["compress", "resize", "bg"],
  },
  {
    slug: "pdf2img",
    name: "PDF to Image",
    short: "PDF to image",
    tagline: "Turn PDF pages into PNG, JPG or WebP images.",
    hue: 25,
    glyph: "P→",
    path: "pdf-to-image",
    related: ["pdf", "pdfcompress", "image"],
  },
  {
    slug: "compress",
    name: "Image Compressor",
    short: "Compressor",
    tagline: "Shrink and resize images in bulk without visible quality loss.",
    hue: 185,
    glyph: "CP",
    path: "image-compressor",
    related: ["resize", "image", "pdfcompress"],
  },
  {
    slug: "pdf",
    name: "PDF Tools",
    short: "PDF tools",
    tagline: "Edit, sign, merge, split, protect and unlock PDFs.",
    hue: 350,
    glyph: "PDF",
    path: "pdf-toolkit",
    related: ["pdfcompress", "pdf2img", "image"],
  },
  {
    slug: "qr",
    name: "QR Code Generator",
    short: "QR codes",
    tagline: "Make QR codes for links, Wi-Fi, contacts and more.",
    hue: 295,
    glyph: "QR",
    path: "qr-code-generator",
    related: ["qrscan", "password", "resize"],
  },
  {
    slug: "qrscan",
    name: "QR Code Scanner",
    short: "QR scanner",
    tagline: "Scan QR codes with your camera or an image.",
    hue: 280,
    glyph: "SC",
    path: "qr-code-scanner",
    related: ["qr", "image", "password"],
  },
  {
    slug: "dev",
    name: "Dev Formatter",
    short: "Dev formatter",
    tagline: "Format JSON, encode Base64 and URLs, and decode JWTs.",
    hue: 85,
    glyph: "{}",
    path: "dev-formatter",
    related: ["minify", "obfuscate", "md"],
  },
  {
    slug: "minify",
    name: "Code Minifier",
    short: "Minifier",
    tagline: "Minify JavaScript, CSS, HTML and JSON to make them smaller.",
    hue: 215,
    glyph: "MN",
    path: "code-minifier",
    related: ["obfuscate", "dev", "compress"],
  },
  {
    slug: "obfuscate",
    name: "JavaScript Obfuscator",
    short: "Obfuscator",
    tagline: "Protect JavaScript source code from copying and tampering.",
    hue: 140,
    glyph: "OB",
    path: "javascript-obfuscator",
    related: ["minify", "dev", "password"],
  },
  {
    slug: "bg",
    name: "Background Remover",
    short: "Remove background",
    tagline: "Remove image backgrounds automatically with AI, in your browser.",
    hue: 320,
    glyph: "BG",
    path: "background-remover",
    related: ["resize", "image", "compress"],
  },
  {
    slug: "resize",
    name: "Image Resizer",
    short: "Resize & crop",
    tagline: "Resize and crop images for Instagram, WhatsApp, passports and more.",
    hue: 60,
    glyph: "RS",
    path: "image-resizer",
    related: ["compress", "bg", "image"],
  },
  {
    slug: "pdfcompress",
    name: "PDF Compressor",
    short: "Compress PDF",
    tagline: "Make PDF files smaller for email and upload limits.",
    hue: 10,
    glyph: "PC",
    path: "pdf-compressor",
    related: ["pdf", "compress", "pdf2img"],
  },
  {
    slug: "words",
    name: "Word Counter",
    short: "Word counter",
    tagline: "Count words, characters, sentences and reading time.",
    hue: 235,
    glyph: "WC",
    path: "word-counter",
    related: ["md", "dev", "password"],
  },
  {
    slug: "password",
    name: "Password Generator",
    short: "Passwords",
    tagline: "Create strong passwords and passphrases you can trust.",
    hue: 165,
    glyph: "PW",
    path: "password-generator",
    related: ["qr", "dev", "obfuscate"],
  },
  {
    slug: "photo",
    name: "Photo Inspector",
    short: "Photo inspector",
    tagline: "See a photo's hidden details, check where it's been, and remove metadata.",
    hue: 110,
    glyph: "PI",
    path: "photo-inspector",
    related: ["image", "bg", "compress"],
  },
  {
    slug: "statement",
    name: "Bank Statement Converter",
    short: "Bank statements",
    tagline: "Turn PDF bank statements into Excel and check that every balance adds up.",
    hue: 200,
    glyph: "ST",
    path: "bank-statement-converter",
    related: ["pdf", "pdfcompress", "pdf2img"],
  },
];

export const getTool = (slug: ToolSlug): Tool => {
  const t = tools.find((x) => x.slug === slug);
  if (!t) throw new Error(`Unknown tool: ${slug}`);
  return t;
};

export const origin = "https://devsamc.xyz";
export const toolBase = (slug: ToolSlug) => `/tools/${getTool(slug).path}`;
export const toolUrl = (slug: ToolSlug) => `${origin}${toolBase(slug)}/`;
