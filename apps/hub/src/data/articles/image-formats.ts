import type { Article } from "./types";

export const article: Article = {
  slug: "png-vs-jpg-vs-webp-vs-avif",
  title: "PNG vs JPG vs WebP vs AVIF: which image format to use",
  metaTitle: "PNG vs JPG vs WebP vs AVIF: Which Format Should You Use?",
  description:
    "A plain guide to the four main image formats: how each one compresses, what it's good and bad at, browser support, and a simple way to choose.",
  published: "2026-12-04",
  updated: "2026-12-04",
  intro:
    "Pick the wrong image format and you get a blurry logo, a photo that's ten times bigger than it needs to be, or a file a website won't accept. Four formats cover nearly every need today: PNG, JPG, WebP and AVIF. This guide explains how they differ, where each one fits, and gives a simple way to decide.",
  sections: [
    {
      heading: "Two ways to shrink an image: lossless and lossy",
      paragraphs: [
        "Every format compresses images, because raw pixels take a lot of space. They do it in one of two ways.",
        "**Lossless** compression packs the data more tightly but keeps every pixel exactly. Open the file, save it again, and nothing changes. It's ideal for sharp edges and flat colour, but it can't shrink detailed photos very far.",
        "**Lossy** compression throws away detail that people are unlikely to notice, such as tiny colour variations and fine texture. It makes photos dramatically smaller, but each save loses a little more, and sharp edges such as text can pick up faint smudges known as artefacts.",
        "With that in mind, here's what each format does.",
      ],
    },
    {
      heading: "JPG: the universal photo format",
      paragraphs: [
        "JPG (also written JPEG) has been the standard for photographs since the 1990s. It's lossy, with an adjustable quality level, and it opens on every device, browser, editor, printer and upload form.",
      ],
      list: [
        { title: "Good for", body: "photos you send, upload, print or attach to documents." },
        { title: "Bad for", body: "logos, screenshots, diagrams and text, which get blurry edges; and anything with transparency, which JPG can't store." },
      ],
    },
    {
      heading: "PNG: lossless, with transparency",
      paragraphs: [
        "PNG is lossless and supports full transparency, so a logo can sit cleanly on any background. Its compression works best on large areas of flat colour.",
      ],
      list: [
        { title: "Good for", body: "screenshots, logos, icons, diagrams, charts, and images you'll edit and save repeatedly." },
        { title: "Bad for", body: "photographs. A photo saved as PNG is usually several times larger than the same photo as JPG, with no visible benefit." },
      ],
    },
    {
      heading: "WebP: the everyday web format",
      paragraphs: [
        "WebP was created by Google for websites. It can be lossy or lossless, supports transparency and animation, and usually produces noticeably smaller files than JPG or PNG at the same visual quality.",
        "According to [MDN's image format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types), WebP works in all current versions of Chrome, Edge, Firefox, Opera and Safari. The main exception is Safari on older Macs: it needs Safari 14 or later on macOS Big Sur or newer.",
      ],
      list: [
        { title: "Good for", body: "almost every image on a website, photos and graphics alike." },
        { title: "Bad for", body: "files you're sending to people or uploading to forms. Some older editors, Office versions and upload portals still don't accept it." },
      ],
    },
    {
      heading: "AVIF: the smallest files",
      paragraphs: [
        "AVIF is the newest of the four, based on the AV1 video codec. It usually compresses better than WebP, often making photos around half the size of a JPG at similar quality, and it supports transparency and high dynamic range.",
        "Support has arrived in all major browsers. MDN lists Chrome 85, Edge 121, Firefox 93, Opera 71 and Safari 16.1 as the first versions to support it. Two drawbacks remain: many desktop apps and older devices can't open AVIF yet, and MDN notes that AVIF doesn't support progressive rendering, so an image appears only once it has fully downloaded.",
      ],
      list: [
        { title: "Good for", body: "large photos on websites where every kilobyte counts, served with a fallback." },
        { title: "Bad for", body: "sharing and uploads, and for now anything that must open in older software." },
      ],
    },
    {
      heading: "Side by side",
      list: [
        { title: "Compression", body: "JPG is lossy; PNG is lossless; WebP and AVIF can be either." },
        { title: "Transparency", body: "PNG, WebP and AVIF support it; JPG doesn't." },
        { title: "File size for photos", body: "AVIF is usually smallest, then WebP, then JPG. PNG is by far the largest." },
        { title: "Compatibility outside browsers", body: "JPG and PNG work everywhere. WebP is widely but not universally supported. AVIF is the least supported." },
        { title: "Best home", body: "JPG for sharing photos, PNG for graphics and screenshots, WebP and AVIF for websites." },
      ],
    },
    {
      heading: "A simple way to choose",
      steps: [
        "**Is it going on a website you control?** Use WebP for everything, or AVIF for big photos with a WebP or JPG fallback using the HTML `<picture>` element, as MDN recommends.",
        "**Is it a photo you're sending, uploading or printing?** Use JPG.",
        "**Is it a screenshot, logo, diagram or anything with text?** Use PNG, or WebP on a website.",
        "**Does it need a transparent background?** Use PNG, or WebP or AVIF on a website. Never JPG.",
        "**Is it an icon for a website or Windows?** That's a job for ICO, a special icon format.",
      ],
    },
    {
      heading: "Common mistakes",
      list: [
        { title: "Saving photos as PNG \"for quality\"", body: "A high-quality JPG is visually identical for photos at a fraction of the size." },
        { title: "Converting JPG to PNG to fix blur", body: "Lossless can't restore detail the JPG already lost. It only stops further loss." },
        { title: "Re-saving JPGs over and over", body: "Each save at lossy quality degrades the image a little more. Edit from the original, and export once." },
        { title: "Using full-size camera photos on websites", body: "Format matters less than pixel dimensions. A 4,000-pixel-wide photo in a 1,200-pixel space wastes most of its bytes in any format. Resize first." },
      ],
    },
    {
      heading: "Converting between formats",
      paragraphs: [
        "The [Image Converter](/image-converter/) converts between all four formats, plus GIF, BMP and ICO, and reads HEIC photos from iPhones. It runs in your browser, so images aren't uploaded. For JPG, WebP and AVIF you can set the quality; 90% is a good default for photos. To make files smaller without changing format, use the [Image Compressor](/image-compressor/), and to change dimensions, the [Image Resizer](/image-resizer/).",
        "When converting, always start from the best original you have. Each lossy conversion adds its own small losses, so converting JPG to WebP to AVIF in a chain gives a worse result than converting the original once to each format you need.",
      ],
    },
  ],
  tools: ["image-converter", "image-compressor", "image-resizer"],
  sources: [{ label: "MDN Web Docs: Image file type and format guide", url: "https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types" }],
};
