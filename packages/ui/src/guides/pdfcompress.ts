import type { Guide } from "./types";

// Checked against apps/pdfcompress/src/lib/compress.ts and components/PdfCompressor.tsx.
export const guide: Guide = {
  intro:
    "PDF Compressor makes PDF files smaller so they fit under upload limits and send quickly by email. This guide explains what makes a PDF large in the first place, how the compression levels differ, why some PDFs barely shrink, and how to check the result before you submit it.",
  sections: [
    {
      heading: "What makes a PDF large?",
      paragraphs: [
        "Text is tiny. A 50-page report made of plain text and a few fonts is often well under 1 MB. Size comes almost entirely from **images**:",
      ],
      list: [
        { title: "Scanned pages", body: "A scanner or phone camera saves each page as a full photograph, often at high resolution and in colour, even when the page is black text on white paper. Ten scanned pages can easily be 10–30 MB." },
        { title: "Photos inside documents", body: "Pictures pasted straight from a phone into Word or PowerPoint keep their full resolution when exported, even if they're shown as a small thumbnail on the page." },
        { title: "Repeated or leftover data", body: "Some PDF software stores the same image several times, or keeps old versions of edited pages inside the file." },
      ],
      after: ["So the question is always: how much image data does this PDF carry, and how much of it does the reader actually need?"],
    },
    {
      heading: "The three levels",
      list: [
        { title: "Light", body: "rewrites the file more efficiently, packing its internal structure tightly. Nothing is re-rendered, so text stays selectable and searchable, links keep working, and quality is untouched. Savings are usually modest and depend on how wastefully the original was saved." },
        { title: "Recommended", body: "is the default. It redraws every page as a JPG image at 150 DPI. That's sharp enough to read comfortably and print at normal size, and it shrinks scans and photo-heavy PDFs dramatically." },
        { title: "Smallest", body: "redraws pages at 96 DPI with stronger JPG compression. Fine for reading on a screen, but small print may look soft when printed." },
      ],
      after: [
        "Recommended and Smallest turn each page into a picture, so text can no longer be selected, searched or copied, and links stop working. That's usually fine for an application upload or an emailed scan. If someone needs to search or copy text from the file, use Light. For Recommended and Smallest you can also tick **Black and white (even smaller)**, which converts pages to greyscale. It's ideal for scanned text documents, where colour adds nothing.",
      ],
    },
    {
      heading: "Fitting under an upload limit",
      paragraphs: [
        "If a form gives you a limit, choose it from the target menu: under 100 KB, 200 KB, 500 KB, 1 MB or 2 MB. The tool then picks the gentlest compression that fits, so you don't lose more quality than necessary:",
      ],
      steps: [
        "If the PDF is already under the limit, it tells you so and you can upload the original as it is.",
        "It tries the Light rewrite first. Text-heavy PDFs often fit without being turned into images.",
        "If that's not enough, it renders the pages as images, starting at 150 DPI and stepping down in resolution and quality, then switching to black and white, until the file fits. It shows which step it's on as it goes.",
        "If even the lowest setting is too big, it gives you the smallest version it made and says so.",
      ],
      after: [
        "Limits are measured with 1 KB as 1,000 bytes, the stricter of the two conventions, so a result shown as fitting passes either way. Portals vary a lot, so always read the limit on the form itself.",
      ],
    },
    {
      heading: "Why some PDFs barely shrink",
      list: [
        { title: "Text-only documents", body: "A PDF exported from Word with no images is already small. There's little to remove, and rendering text pages as images can even make them bigger. The tool spots this and tells you to keep your original." },
        { title: "Already compressed files", body: "A PDF that has been compressed once, by this tool or another, has little left to give." },
        { title: "Lots of pages at a tiny limit", body: "Every page needs a minimum amount of data to stay readable. A 40-page scan won't fit into 100 KB without becoming illegible. Split the file into parts with [PDF Tools](/tools/pdf-toolkit/), or check whether the portal accepts several uploads." },
        { title: "Fonts and vector drawings", body: "Embedded fonts, maps and technical drawings are stored as shapes, not pictures. They compress little, and rendering them as images loses their sharpness." },
      ],
    },
    {
      heading: "Check before you submit",
      steps: [
        "Open the compressed PDF and scroll through every page. Make sure nothing is missing and every page is the right way up.",
        "Zoom to 100% on the smallest text, such as footnotes, stamps, dates and reference numbers, and make sure it's still readable.",
        "Check signatures and photos (for example on ID pages). These are what reviewers look at most closely.",
        "If you'll print it, print one page to check.",
        "Keep your original file. Compression can't be undone, and you may need the full-quality version later.",
      ],
      after: [
        "If a password-protected PDF won't compress with the Light level, remove the password first with the Unlock tool in [PDF Tools](/tools/pdf-toolkit/). The other levels ask for the password and work directly. Nothing is uploaded: the PDF is read and rebuilt in your browser. For single images rather than PDFs, use the [Image Compressor](/tools/image-compressor/), and to turn a few pages into pictures, use [PDF to Image](/tools/pdf-to-image/).",
      ],
    },
  ],
};
