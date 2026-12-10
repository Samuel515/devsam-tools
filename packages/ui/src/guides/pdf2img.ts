import type { Guide } from "./types";

// Checked against apps/pdf2img/src/components/PdfToImage.tsx and packages/ui/src/lib/pdf.ts.
export const guide: Guide = {
  intro:
    "PDF to Image turns the pages of a PDF into separate picture files. It's the quickest way to post a page on social media, drop a slide into a chat, or use a page where only images are accepted. This guide explains how to pick the format and resolution, how to choose pages, and how to keep text sharp.",
  sections: [
    {
      heading: "When an image beats the PDF",
      paragraphs: [
        "A PDF is the right format for documents that people will print, sign or read from start to finish. But plenty of places don't accept PDFs, or show them badly. Social feeds and stories only take images. Chat apps show an image as a preview straight away, while a PDF has to be downloaded and opened. Presentation and design tools often need a picture to place on a slide. Some upload forms ask for a JPG of a certificate or receipt.",
      ],
    },
    {
      heading: "PNG, JPG or WebP for document pages",
      list: [
        { title: "PNG", body: "is the best choice for pages that are mostly text, tables, charts or line drawings. It's lossless, so letters keep clean edges with no smudging around them. Files are larger, especially for pages full of photos." },
        { title: "JPG", body: "suits pages that are mostly photographs, such as brochures and magazine spreads. Files are much smaller than PNG and open everywhere. The tool saves JPG at a high fixed quality (92%), but fine text can still pick up faint blur around the letters." },
        { title: "WebP", body: "sits between the two: smaller than PNG and usually cleaner than JPG at the same size. Use it for pages you'll put on a website. Some older apps and upload forms don't accept it." },
      ],
      after: [
        "If you're not sure, choose PNG for text and JPG for photos. Transparent areas in the PDF are always filled with white, so pages never come out with a see-through background.",
      ],
    },
    {
      heading: "Choosing the resolution",
      paragraphs: [
        "The Resolution setting decides how many pixels each page gets. PDF pages are measured in points, where 72 points make one inch, so the tool renders at a chosen number of dots per inch (DPI):",
      ],
      list: [
        { title: "Screen (72 DPI)", body: "keeps the page at its natural size: an A4 page becomes about 595 × 842 pixels. Good for small previews and thumbnails, but text is too soft to read comfortably when zoomed." },
        { title: "Standard (150 DPI)", body: "is the default. An A4 page becomes about 1,240 × 1,754 pixels, which is sharp on phones and laptops and still a manageable file size." },
        { title: "Print (300 DPI)", body: "gives about 2,480 × 3,508 pixels for A4. Use it when the image will be printed, or when people need to zoom into small print, such as a contract clause or a technical drawing. Files are roughly four times larger than Standard." },
      ],
      after: [
        "Very large pages, such as posters and engineering drawings, are scaled down automatically if they would go past the size a browser can draw in one go (about 12,000 pixels on a side). This prevents the conversion from failing.",
      ],
    },
    {
      heading: "Converting only the pages you need",
      steps: [
        "Drop a PDF onto the tool or choose one. If it's password-protected, you'll be asked for the password before the pages appear.",
        "Every page is selected at first. Click a thumbnail to skip it, and click it again to include it. Use the select buttons above the thumbnails to select all pages again.",
        "Pick the format and resolution, then press **Convert**. A progress bar shows how far it has got, and you can cancel at any time.",
        "When it finishes, the download starts by itself. One page downloads as a single image; several pages download as one ZIP file. Each image is named after the PDF with its page number, such as report-page-03.png, so they stay in order.",
        "To grab a single page again, use the save button under its thumbnail, or press **Download again** for the whole set.",
      ],
      after: ["Changing the format, resolution or page selection clears the previous results, so what you download always matches the current settings."],
    },
    {
      heading: "Sharing pages on WhatsApp and social media",
      list: [
        { title: "Expect recompression", body: "WhatsApp, Instagram, X and most other apps shrink and recompress images you post as photos. A page that looks crisp on your computer can arrive blurry." },
        { title: "Send as a file when text matters", body: "In WhatsApp, attaching the image as a document instead of a photo sends the file unchanged." },
        { title: "Crop to the part that matters", body: "A full A4 page is tall and narrow, and feeds show it small. If only one table or paragraph matters, crop the image before posting so it fills the screen." },
        { title: "Use Standard resolution", body: "Apps scale large images down anyway, so Print resolution rarely survives. 150 DPI is a good balance for sharing." },
      ],
    },
    {
      heading: "Keeping text sharp",
      list: [
        { title: "Start from the original PDF", body: "A PDF exported from Word or Google Docs has real text and renders sharply at any resolution. A scanned PDF is already a picture, so a higher DPI can't add detail that the scan didn't capture." },
        { title: "Prefer PNG for text", body: "Lossless output avoids the soft halo that lossy formats add around letters." },
        { title: "Go up a resolution step before you zoom", body: "If people will zoom into the image, Print resolution keeps small type readable." },
        { title: "Shrink afterwards, not before", body: "If a file is too big to upload, render at a good resolution first and then reduce it with the [Image Compressor](/tools/image-compressor/). That gives better results than rendering at Screen resolution." },
      ],
    },
    {
      heading: "Privacy and related tools",
      paragraphs: [
        "Pages are rendered by a PDF engine running inside your browser, and the images are created on your device. Nothing is uploaded, which matters for bank statements, contracts and ID documents. If you need to cut a PDF down to a few pages and keep them as a PDF, use the split option in [PDF Tools](/tools/pdf-toolkit/). To make the whole PDF smaller instead, try the [PDF Compressor](/tools/pdf-compressor/).",
      ],
    },
  ],
};
