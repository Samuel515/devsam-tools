import type { Article } from "./types";

export const article: Article = {
  slug: "compress-pdf-under-1mb-2mb",
  title: "How to compress a PDF under 1 MB or 2 MB for job and school portals",
  metaTitle: "How to Compress a PDF Under 1 MB or 2 MB for Upload Portals",
  description:
    "A practical way to get CVs, certificates and scanned documents under a portal's 1 MB or 2 MB limit, without making them unreadable.",
  published: "2026-12-04",
  updated: "2026-12-04",
  intro:
    "Application portals for jobs, universities, scholarships and exams often reject PDFs over a set size, commonly 1 MB or 2 MB. The upload fails, sometimes with a vague error, often close to a deadline. This guide shows how to find out what's making your PDF big, how to shrink it to the right size in a few minutes, and what to do when it still won't fit.",
  sections: [
    {
      heading: "First, read the limit carefully",
      paragraphs: [
        "Before you change anything, check exactly what the portal asks for. The limit is usually printed next to the upload button or in the application instructions. Look for three things:",
      ],
      list: [
        { title: "The size", body: "such as \"maximum 1 MB\" or \"not more than 2MB\". Some portals give it in kilobytes instead, such as 500 KB." },
        { title: "Whether it's per file or in total", body: "Some portals allow 2 MB for each document; others allow 2 MB for everything together." },
        { title: "The allowed formats", body: "Many portals accept only PDF for documents, and some ask for a single PDF that combines several documents." },
      ],
      after: [
        "One detail catches people out. Computers can count a megabyte as 1,000 kilobytes or as 1,024, so a file your computer reports as \"1 MB\" may be slightly over a portal's limit. Aim for a little under the limit, such as 950 KB for a 1 MB limit, and you won't hit this.",
      ],
    },
    {
      heading: "Why your PDF is so big",
      paragraphs: [
        "Text takes almost no space. A two-page CV exported from Word or Google Docs is usually a small fraction of a megabyte. When a PDF is several megabytes, the cause is nearly always images:",
      ],
      list: [
        { title: "Scans and phone photos of documents", body: "Each page is stored as a full-resolution photograph. A phone photo of a certificate can be several megabytes on its own." },
        { title: "Photos inside a Word document", body: "A passport photo or logo pasted into a CV keeps its full camera resolution, even when it's shown small." },
        { title: "Combined documents", body: "Merging a CV, cover letter and several scanned certificates adds all their sizes together." },
      ],
      after: [
        "Knowing this tells you where to focus. A text-only PDF that's too big is rare. A scanned one can almost always be shrunk a lot.",
      ],
    },
    {
      heading: "Compress the PDF to a target size",
      paragraphs: [
        "The quickest route is a compressor that aims for a size rather than a vague \"high\" or \"low\" setting. With the [PDF Compressor](/pdf-compressor/):",
      ],
      steps: [
        "Open the PDF Compressor and drop your PDF onto it.",
        "In the target menu, choose **Under 1 MB** or **Under 2 MB** to match the portal. Choose the smaller one if you're unsure.",
        "Press the button to fit the file under your limit. The tool first tries a light rewrite that keeps text selectable. If that isn't enough, it redraws the pages as images, starting at a sharp 150 DPI and stepping down gradually, then switching to black and white if needed, until the file fits.",
        "Download the result. If the file was already under the limit, the tool says so and you can upload the original.",
      ],
      after: [
        "Because it stops at the first setting that fits, you lose only as much quality as you have to. The file is processed in your browser and never uploaded, which matters for documents with your ID number, address or exam results.",
      ],
    },
    {
      heading: "Check that it's still readable",
      paragraphs: [
        "A small file is useless if the reviewer can't read it. Open the compressed PDF before you upload it and check:",
      ],
      list: [
        { title: "Small print", body: "Zoom to 100% and read certificate numbers, dates, grades and stamps. These are what a reviewer checks." },
        { title: "Signatures and photos", body: "Make sure a signature is still visible and a photo still looks like you." },
        { title: "Every page", body: "Scroll through the whole document to confirm nothing is missing and every page is the right way up." },
      ],
      after: [
        "If something is too blurry, try a larger target if the portal allows it, or reduce the number of pages instead (see below). Keep your original, uncompressed file for later applications.",
      ],
    },
    {
      heading: "When it still won't fit",
      paragraphs: ["Sometimes a document simply has too many pages to fit a small limit and stay readable. You have a few options:"],
      list: [
        { title: "Remove pages that aren't needed", body: "Blank backs of scanned pages, duplicate copies and cover sheets all add size. Delete them with the Remove pages tool in [PDF Tools](/pdf-toolkit/), then compress again." },
        { title: "Split the document", body: "If the portal has separate upload slots, such as one for each certificate, split the PDF and upload each part on its own." },
        { title: "Rescan at a sensible setting", body: "If you're scanning, 150 DPI in greyscale is enough for most text documents and produces much smaller files than 300 DPI colour. Use colour only where it matters, such as a coloured stamp." },
        { title: "Shrink the photos at the source", body: "For a CV with a photo, resize the photo before adding it to your document. A photo a few hundred pixels wide looks the same at CV size. The [Image Resizer](/image-resizer/) and [Image Compressor](/image-compressor/) can do this." },
      ],
    },
    {
      heading: "Combining several documents into one PDF",
      paragraphs: [
        "Some portals ask for one PDF that holds everything: a CV, a cover letter and certificates. Do this in order:",
      ],
      steps: [
        "If any documents are photos rather than PDFs, turn them into PDF pages first with Images to PDF or Scan to PDF in [PDF Tools](/pdf-toolkit/). Scan to PDF also straightens and cleans up photos of paper.",
        "Merge all the PDFs in the order the portal asks for.",
        "Optionally, add page numbers so a reviewer can refer to pages easily.",
        "Compress the merged file to the target size as the final step.",
      ],
      after: [
        "Compressing last means you only lose quality once, rather than compressing each part and then compressing the combined file again.",
      ],
    },
    {
      heading: "If the portal is down or rejects the file",
      paragraphs: [
        "Upload problems aren't always about size. If a file under the limit is still rejected, check that the file name doesn't contain unusual characters (stick to letters, numbers and hyphens), that the PDF isn't password-protected, and that you're uploading to the right slot. Unlock a protected PDF with [PDF Tools](/pdf-toolkit/) if you know its password.",
        "If you need to email documents instead, limits are usually more generous. Gmail, for example, accepts up to 25 MB of attachments per message and offers a Google Drive link for anything bigger, according to [Google's Gmail help](https://support.google.com/mail/answer/6584). Still, a smaller file is quicker to send and open, especially on mobile data.",
      ],
    },
    {
      heading: "A quick checklist",
      list: [
        { body: "Read the limit and allowed format on the portal." },
        { body: "Remove unnecessary pages and merge documents first if needed." },
        { body: "Compress to a target just below the limit." },
        { body: "Open the result and check small print, signatures and photos." },
        { body: "Keep the original file safe for next time." },
      ],
    },
  ],
  tools: ["pdf-compressor", "pdf-toolkit", "image-resizer"],
  sources: [{ label: "Gmail Help: Send attachments with your Gmail message", url: "https://support.google.com/mail/answer/6584" }],
};
