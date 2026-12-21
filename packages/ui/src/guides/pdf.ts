import type { Guide } from "./types";

// Checked against apps/pdf/src (PdfToolkit.tsx, editor/*, tools/*, lib/qpdf.ts, editor/redact.ts).
export const guide: Guide = {
  intro:
    "PDF Tools is a set of small tools for everyday PDF jobs: editing, signing, filling forms, combining, splitting, numbering, watermarking, redacting and password protection. This guide explains what each one does, which to pick for common tasks, and the difference between hiding something and actually removing it.",
  sections: [
    {
      heading: "Putting documents together and taking them apart",
      list: [
        { title: "Merge", body: "combines two or more PDFs into one. Drag the files into order; the first file's pages come first. Pages are copied as they are, without recompression." },
        { title: "Split", body: "has three modes. **Pick pages** saves the pages you click as a new PDF. **Every page** makes one file per page. **By ranges** takes input like `1-3, 4-10, 11-`, where each range becomes its own file and `11-` means page 11 to the end. Several files download together as a ZIP." },
        { title: "Extract pages", body: "keeps only the pages you select, as one PDF or one file per page." },
        { title: "Remove pages", body: "does the opposite: select the pages you don't want, by clicking or by typing numbers such as `2, 5-7`." },
        { title: "Organize and rotate", body: "shows every page as a thumbnail. Drag to reorder, rotate single pages left or right, rotate all at once, or delete pages. Rotation is saved in the file." },
      ],
    },
    {
      heading: "Writing on a PDF",
      list: [
        { title: "Edit", body: "adds text, whiteout boxes, highlights, shapes, images and stamps (a date, a tick or a cross) on top of the original pages. Everything you add can be moved, resized or deleted until you download. It can't rewrite the original text in place. To change a word, cover it with whiteout and type the new word on top." },
        { title: "Sign", body: "creates a signature three ways: upload a photo of it on white paper (the paper is removed, leaving only the ink), draw it, or type your name in a handwriting style. An image signature suits most everyday letters and forms, but some legal documents need a certified digital signature." },
        { title: "Fill forms", body: "highlights fillable fields so you can type straight into them, and your answers are saved into the form's own fields. For a form with no fields, use text boxes and the tick and date stamps on the lines." },
      ],
    },
    {
      heading: "Finishing touches",
      list: [
        { title: "Page numbers", body: "come in four styles (1, Page 1, 1 of 9, Page 1 of 9), in any of six positions at the top or bottom. You can start numbering on a later page to skip a cover, and choose the first number, size, margin and colour." },
        { title: "Watermark", body: "places text or an image (a PNG with a transparent background looks best) on every page, with size, angle, opacity and position controls and a live preview. A line naming who a copy of your ID is for makes it harder to reuse." },
        { title: "Crop", body: "trims the visible area of one page or all pages. Cropping hides the edges from view and printing, but the content outside the box is still in the file." },
      ],
    },
    {
      heading: "Redaction: hiding versus removing",
      paragraphs: [
        "This is the most important difference to understand before you share a sensitive document. Drawing a black box over text in most editors, including a whiteout or shape in the Edit tool here, only places a box **on top** of the text. The words are still underneath, and anyone can often copy or search for them. The same is true of Crop.",
        "The **Redact** tool works differently. You drag boxes over names, account numbers or anything else (in black, white or grey). When you download, every page with a box is rebuilt as an image with the boxes burned in, at about 180 DPI so text stays readable. Pages without boxes are copied normally. The original text and images of a redacted page aren't carried over to the new file at all, so they can't be copied, searched or recovered from it.",
        "The trade-off is that text on redacted pages can no longer be selected or searched. Before sending, try to select the text under a box in the downloaded file. You shouldn't be able to.",
      ],
    },
    {
      heading: "Passwords: protect and unlock",
      list: [
        { title: "Protect", body: "encrypts the PDF with AES-256, the strongest standard PDF encryption, so it asks for a password before it opens. You can also block printing, copying, or editing and form filling. Well-behaved readers honour these restrictions, but only the open password actually locks the content." },
        { title: "Unlock", body: "removes the password from a PDF you can already open. You need the current password; it can't recover a forgotten one. If a PDF opens without a password but blocks printing or copying, those restrictions can be removed without a password." },
      ],
      after: [
        "The tool accepts any password of four characters or more, but short passwords can be guessed by trying combinations. For anything sensitive, use a long passphrase or random password from the [Password Generator](/password-generator/), and send it by a different route from the file, such as a text message rather than the same email.",
      ],
    },
    {
      heading: "Making new PDFs",
      list: [
        { title: "Images to PDF", body: "turns JPG, PNG, WebP or iPhone HEIC photos into one PDF, one image per page. Choose A4, Letter, or Fit image (each page takes the shape of its image), and a margin. Sideways phone photos are turned upright automatically." },
        { title: "Scan to PDF", body: "uses your phone's camera, or photos you already have. The page edges are found and the page is straightened for you. If a corner is off, drag it into place. Then pick a filter: Document for crisp black-and-white text, Greyscale, or Original. Lay the page on a dark surface in good light for the best result." },
      ],
    },
    {
      heading: "Which tool for which job?",
      list: [
        { title: "Sending one file for an application", body: "Merge your CV and certificates, add page numbers, then check the size. If it's over the portal's limit, use the [PDF Compressor](/pdf-compressor/)." },
        { title: "Sharing a bank statement", body: "Redact the account details, then add a watermark naming who it's for. To post a page online instead, convert it with [PDF to Image](/pdf-to-image/)." },
      ],
      after: [
        "Every tool runs in your browser. Your documents are never uploaded, and each tool creates a new file, leaving your original unchanged.",
      ],
    },
  ],
};
