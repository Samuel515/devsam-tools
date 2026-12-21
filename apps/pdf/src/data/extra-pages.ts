import type { ToolkitPage } from "./pages";

type QA = { q: string; a: string };

const privacyFaq: QA = {
  q: "Is my PDF uploaded anywhere?",
  a: "No. The file is opened and changed inside your browser, and the result is saved straight to your device. Nothing is sent to a server, so it's safe for contracts, IDs and bank documents.",
};

export const hubPage: ToolkitPage = {
  slug: "",
  mode: "hub",
  title: "Free PDF Tools Online — Edit, Sign, Merge, Split | devsam",
  description: "Edit, sign, merge, split, crop, protect and unlock PDFs in your browser. Free, no sign-up, no daily limits, and your files are never uploaded.",
  h1: "Every PDF tool you need, free",
  intro: "Edit and sign documents, merge and split files, add page numbers or a watermark, and lock or unlock PDFs. All private, all in your browser.",
  howTo: "How to use the PDF tools",
  label: "PDF tools",
  topic: {
    heading: "PDF tools that don't upload your files",
    paragraphs: [
      "Most online PDF sites send your document to their servers and limit how many files you can process a day. These tools run entirely in your browser, so contracts, IDs, payslips and bank statements never leave your device, and there's no daily limit.",
      "Pick a tool below, drop your PDF, and download the result. Every tool works on phones as well as computers.",
    ],
    list: [
      { title: "Sign a document:", body: "use <a href=\"/sign-pdf/\">Sign PDF</a> to upload, draw or type your signature and place it anywhere." },
      { title: "Change some text:", body: "use <a href=\"/edit-pdf/\">Edit PDF</a> to cover the old text with a whiteout box and type the new text on top." },
      { title: "File too big to upload?", body: "shrink it with the <a href=\"https://devsamtools.com/pdf-compressor/\">PDF Compressor</a>." },
    ],
  },
  steps: [
    { title: "Choose a tool", body: "Pick what you want to do: edit, sign, merge, split, protect and more." },
    { title: "Add your PDF", body: "Drop the file onto the page or browse for it. It opens instantly in your browser." },
    { title: "Download", body: "Make your changes and download the new PDF. Nothing is uploaded." },
  ],
  faqs: [
    privacyFaq,
    { q: "Are these PDF tools really free?", a: "Yes. There's no sign-up, no watermark on your files and no daily limit." },
    { q: "Do they work on my phone?", a: "Yes. Every tool works in mobile browsers on Android and iPhone, including signing with your finger." },
    { q: "Can I edit the existing text in a PDF?", a: "You can cover existing text with a whiteout box and type new text over it, which is how most PDF editors handle simple changes. Rewriting the original text in place isn't supported." },
  ],
};

export const extraPages: ToolkitPage[] = [
  {
    slug: "edit-pdf",
    mode: "edit",
    title: "Edit PDF Online Free — Add Text, Whiteout, Images | devsam",
    description: "Add text, cover mistakes with whiteout, highlight, draw shapes, add images and stamps to any PDF. Free, private and nothing is uploaded.",
    h1: "Edit a PDF",
    intro: "Add text anywhere, hide details with whiteout, highlight, draw boxes, insert images and stamps, then download the edited PDF.",
    howTo: "How to edit a PDF",
    label: "Edit PDF",
    topic: {
      heading: "What you can change in a PDF",
      paragraphs: [
        "A PDF is designed to look the same everywhere, which is why it can't be edited like a Word document. What you can do is place new content on top of the page: text, boxes, images and marks. That covers most real-world edits, from correcting a date to filling in a form that has no fillable fields.",
        "To replace a word or number, draw a whiteout box over it, then type the new text on top. Pick the same font and size as the document so the change blends in.",
      ],
      list: [
        { title: "Text:", body: "choose a font, size and colour, and move or resize the box at any time before you download." },
        { title: "Whiteout:", body: "a solid box in any colour that hides what's underneath on the page." },
        { title: "Highlight and shapes:", body: "mark important lines, or draw boxes, circles and lines." },
        { title: "Images and stamps:", body: "add a logo, a photo, a date, or a tick or cross." },
      ],
      outro: "Need to hide sensitive details permanently? Use <a href=\"/redact-pdf/\">Redact PDF</a>, which removes the content underneath instead of only covering it.",
    },
    steps: [
      { title: "Open your PDF", body: "Drop the PDF onto the page. Every page appears, ready to edit." },
      { title: "Add your changes", body: "Pick Text, Whiteout, Highlight, Shape, Image or Stamp from the toolbar, then click or drag on the page." },
      { title: "Download", body: "Click Download. Your edits are added to the PDF and saved to your device." },
    ],
    faqs: [
      privacyFaq,
      { q: "Can I change the existing text?", a: "Cover it with a whiteout box and type the new text on top. Rewriting the original text in place isn't possible in a browser editor." },
      { q: "Will the original quality be kept?", a: "Yes. Your edits are added on top of the original pages, so existing text stays sharp and searchable." },
      { q: "Can I undo a change?", a: "Yes. Use Undo, or press Ctrl+Z (Cmd+Z on a Mac). You can also select anything you added and move, resize or delete it." },
      { q: "Can I fill in a PDF form?", a: "Yes. If the PDF has fillable fields, you can type into them directly. If not, add text boxes where the answers go." },
    ],
  },
  {
    slug: "sign-pdf",
    mode: "sign",
    title: "Sign PDF Online Free — Upload, Draw or Type a Signature | devsam",
    description: "Add your signature to a PDF: upload a photo of it, draw it or type it. Resize and place it anywhere. Free, private, nothing is uploaded.",
    h1: "Sign a PDF",
    intro: "Upload a photo of your signature, draw it with your finger or mouse, or type it. Place it on the page, resize it and download.",
    howTo: "How to sign a PDF",
    label: "Sign PDF",
    topic: {
      heading: "Three ways to add your signature",
      paragraphs: [
        "The quickest way to sign a document on a phone or computer is to place an image of your signature on it. You don't need to print, sign and scan.",
      ],
      list: [
        { title: "Upload:", body: "sign on white paper, take a photo, and upload it. The paper is removed automatically, even inside the loops of your signature, so only the ink is placed on the document." },
        { title: "Draw:", body: "sign with your finger on a phone, or with a mouse or trackpad." },
        { title: "Type:", body: "type your name and choose a handwriting style." },
      ],
      outro: "Your signature can be saved in this browser for next time. It's stored only on your device. An image signature is fine for most everyday agreements, but some legal documents require a certified digital signature, so check if you're unsure.",
    },
    steps: [
      { title: "Open your PDF", body: "Drop the document you need to sign." },
      { title: "Create your signature", body: "Upload a photo of it, draw it, or type it. Then click the page where it should go." },
      { title: "Place and download", body: "Drag to move it, pull a corner to resize it, then click Download." },
    ],
    faqs: [
      privacyFaq,
      { q: "How do I use a photo of my signature?", a: "Sign on plain white paper, take a clear, well-lit photo and upload it. The paper background is removed automatically so only the ink appears on your document." },
      { q: "Can I sign on my phone?", a: "Yes. Draw your signature with your finger, or upload a photo straight from your camera." },
      { q: "Can I add initials and the date too?", a: "Yes. Add as many signatures as you need, and use the date stamp or a text box for the date." },
      { q: "Is this a legally binding signature?", a: "An image signature is accepted for most everyday agreements, forms and letters. Some legal documents need a certified digital signature, so check the requirements if you're unsure." },
    ],
  },
  {
    slug: "fill-pdf-form",
    mode: "forms",
    title: "Fill PDF Forms Online Free — Type Into Fillable PDFs | devsam",
    description: "Fill in PDF forms in your browser: type into fields, tick boxes, choose options, add a signature and download. Free and nothing is uploaded.",
    h1: "Fill in a PDF form",
    intro: "Type into fillable fields, tick checkboxes and pick options. If the form has no fields, add text wherever you need it. Then sign and download.",
    howTo: "How to fill in a PDF form",
    label: "Fill PDF form",
    topic: {
      heading: "Fillable and non-fillable forms",
      paragraphs: [
        "Some PDF forms have built-in fields: boxes you can click and type into. When you open one here, its fields are ready to fill, and your answers are saved into those fields so the form stays fillable.",
        "Many forms are just scanned pages with lines to write on. For those, use the Text tool to place your answers on the lines, and the tick and date stamps for checkboxes and dates.",
      ],
      list: [
        { title: "Sign as well:", body: "add your signature with the Signature tool before downloading." },
        { title: "Check it:", body: "open the downloaded file to make sure every answer is where it should be before you submit it." },
      ],
    },
    steps: [
      { title: "Open the form", body: "Drop the PDF form. Fillable fields are highlighted automatically." },
      { title: "Fill it in", body: "Type into the fields, or add text, ticks and dates on the lines." },
      { title: "Download", body: "Click Download to save the completed form." },
    ],
    faqs: [
      privacyFaq,
      { q: "Will the form still be fillable after I download it?", a: "Yes. Your answers are saved into the form's own fields, so it can still be edited in other PDF readers." },
      { q: "My form has no fillable fields. Can I still fill it?", a: "Yes. Use the Text tool to type on the lines, and the tick and date stamps for the rest." },
      { q: "Can I sign the form?", a: "Yes. Use the Signature tool to upload, draw or type your signature and place it on the form." },
    ],
  },
  {
    slug: "remove-pages",
    mode: "remove",
    title: "Remove Pages from PDF — Delete PDF Pages Online Free | devsam",
    description: "Delete pages from a PDF in seconds. Click the pages you don't want and download the shorter file. Free, private and nothing is uploaded.",
    h1: "Remove pages from a PDF",
    intro: "Click the pages you want to delete, then download a new PDF without them.",
    howTo: "How to remove pages from a PDF",
    label: "Remove pages",
    topic: {
      heading: "Removing pages without losing quality",
      paragraphs: [
        "Blank pages from a scanner, cover sheets, adverts or pages you shouldn't share: deleting them makes a document shorter and easier to send. The pages you keep are copied exactly as they were, so text, links and images are unchanged.",
      ],
      list: [
        { title: "Want the opposite?", body: "use <a href=\"/extract-pages/\">Extract pages</a> to keep only the pages you select." },
        { title: "Need to reorder too?", body: "use <a href=\"/organize-pdf/\">Organize PDF</a> to drag pages into a new order, rotate or delete them." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file to see every page." },
      { title: "Select pages to delete", body: "Click the pages you don't want, or type ranges like 2, 5-7." },
      { title: "Download", body: "Click Remove pages to download the new PDF." },
    ],
    faqs: [
      privacyFaq,
      { q: "Is the original file changed?", a: "No. A new PDF is created without the pages you removed. The original stays on your device untouched." },
      { q: "Can I select pages by number?", a: "Yes. Type page numbers and ranges such as 1, 3, 8-10 instead of clicking." },
    ],
  },
  {
    slug: "extract-pages",
    mode: "extract",
    title: "Extract Pages from PDF — Save Selected Pages Free | devsam",
    description: "Pick the PDF pages you need and save them as a new PDF, or as separate files. Free, private and your document is never uploaded.",
    h1: "Extract pages from a PDF",
    intro: "Choose the pages you need and save them as a new PDF, or as one file per page.",
    howTo: "How to extract pages from a PDF",
    label: "Extract pages",
    topic: {
      heading: "When to extract pages",
      paragraphs: [
        "Often only part of a document is needed: the signature page of a contract, one statement from a long bank export, or a single chapter. Extracting creates a new PDF with just those pages, copied exactly, so nothing is re-compressed.",
      ],
      list: [
        { title: "One file per page:", body: "turn this on to get each selected page as its own PDF, downloaded together in a ZIP." },
        { title: "Split by ranges:", body: "to cut a document into several parts at once, use <a href=\"/split-pdf/\">Split PDF</a>." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file to see every page." },
      { title: "Select pages to keep", body: "Click the pages you want, or type ranges like 1-3, 8." },
      { title: "Download", body: "Download one PDF with those pages, or one file per page." },
    ],
    faqs: [
      privacyFaq,
      { q: "Will the extracted pages lose quality?", a: "No. Pages are copied exactly, including text, images and links." },
      { q: "Can I get each page as a separate file?", a: "Yes. Turn on One file per page, and the pages download together in a ZIP." },
    ],
  },
  {
    slug: "add-page-numbers",
    mode: "numbers",
    title: "Add Page Numbers to PDF Online Free | devsam",
    description: "Number the pages of a PDF: choose the position, style (1, Page 1, 1 of 10), starting number and size. Free, private and nothing is uploaded.",
    h1: "Add page numbers to a PDF",
    intro: "Choose where the numbers go and how they look, preview them, and download your numbered PDF.",
    howTo: "How to add page numbers to a PDF",
    label: "Add page numbers",
    topic: {
      heading: "Numbering a PDF properly",
      paragraphs: [
        "Reports, theses, bundles of evidence and printed handouts are much easier to refer to when every page is numbered. Numbers are added on top of each page, so existing content isn't moved or changed.",
      ],
      list: [
        { title: "Skip the cover:", body: "start numbering from page 2, and choose which number to start from." },
        { title: "Styles:", body: "1, Page 1, 1 of 12 or Page 1 of 12, at the top or bottom, left, centre or right." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file you want to number." },
      { title: "Choose the style", body: "Pick the position, format, size and the page to start from. The preview updates as you go." },
      { title: "Download", body: "Click Add page numbers to download the result." },
    ],
    faqs: [
      privacyFaq,
      { q: "Can I leave the first page without a number?", a: "Yes. Choose to start numbering from page 2 (or any page), and set the number it should start at." },
      { q: "Will the numbers cover my content?", a: "They're placed in the page margin. If a page has content right at the edge, adjust the margin setting." },
    ],
  },
  {
    slug: "add-watermark",
    mode: "watermark",
    title: "Add Watermark to PDF — Text or Image Watermark Free | devsam",
    description: "Stamp a text or image watermark on every page of a PDF. Set the size, angle, opacity and position, or tile it. Free and nothing is uploaded.",
    h1: "Add a watermark to a PDF",
    intro: "Add CONFIDENTIAL, DRAFT, your name or your logo across every page, with full control over size, angle and transparency.",
    howTo: "How to add a watermark to a PDF",
    label: "Add watermark",
    topic: {
      heading: "Why watermark a PDF",
      paragraphs: [
        "A watermark marks a document's status (Draft, Confidential, Copy) or its owner, and discourages people from passing it off as their own. A semi-transparent diagonal watermark stays visible without making the text hard to read.",
      ],
      list: [
        { title: "Sending ID or documents to a company?", body: "add a watermark like \"For XYZ bank account opening only\", so a copy can't easily be reused elsewhere." },
        { title: "Logo watermark:", body: "upload a PNG with a transparent background for the cleanest result." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file to watermark." },
      { title: "Design the watermark", body: "Type text or upload an image, then set the size, angle, opacity and position. The preview updates live." },
      { title: "Download", body: "Click Add watermark to save the watermarked PDF." },
    ],
    faqs: [
      privacyFaq,
      { q: "Can I use my logo as a watermark?", a: "Yes. Upload a PNG or JPG. PNGs with a transparent background look best." },
      { q: "Can the watermark be removed?", a: "It's added as part of each page, so it can't simply be deleted, though anyone with PDF editing software could cover it. For stronger protection, combine it with Protect PDF." },
    ],
  },
  {
    slug: "crop-pdf",
    mode: "crop",
    title: "Crop PDF Online Free — Trim PDF Margins | devsam",
    description: "Crop PDF pages by dragging a box: trim white margins, cut out part of a page, apply to one page or all. Free, private and nothing is uploaded.",
    h1: "Crop a PDF",
    intro: "Drag a box around the part of the page you want to keep, then apply it to this page or every page.",
    howTo: "How to crop a PDF",
    label: "Crop PDF",
    topic: {
      heading: "Trimming margins and cutting out content",
      paragraphs: [
        "Cropping is handy for removing wide white margins so a document reads better on a phone, cutting a receipt out of a scanned page, or keeping just one figure from a report.",
        "Cropping sets the visible area of each page. Content outside the box is hidden in every PDF reader and when printing, but it isn't deleted from the file. To remove information for good, use <a href=\"/redact-pdf/\">Redact PDF</a>.",
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file to crop." },
      { title: "Draw the crop box", body: "Drag the box edges or corners around the area to keep." },
      { title: "Apply and download", body: "Choose this page or all pages, then download." },
    ],
    faqs: [
      privacyFaq,
      { q: "Is the cropped content deleted?", a: "No. It's hidden from view and printing, but still in the file. Use Redact PDF to remove sensitive content permanently." },
      { q: "Can I crop every page the same way?", a: "Yes. Choose All pages and the same crop box is applied to every page." },
    ],
  },
  {
    slug: "redact-pdf",
    mode: "redact",
    title: "Redact PDF Online Free — Permanently Black Out Text | devsam",
    description: "Permanently black out names, numbers and other sensitive details in a PDF. The hidden content is removed, not just covered. Free, no upload.",
    h1: "Redact a PDF",
    intro: "Draw black boxes over anything private. Those pages are rebuilt so the hidden text is gone for good, not just covered.",
    howTo: "How to redact a PDF",
    label: "Redact PDF",
    topic: {
      heading: "Covering text is not redacting",
      paragraphs: [
        "Drawing a black box over text in most editors only hides it: the words are still in the file, and anyone can copy them out or delete the box. Real redaction removes the content underneath.",
        "Here, every page you redact is rebuilt as an image with the black boxes burned in, so the hidden text, numbers and images no longer exist in the file. Pages you don't redact are left exactly as they were.",
      ],
      list: [
        { title: "Trade-off:", body: "text on redacted pages can no longer be selected or searched. Everything else in the document stays normal." },
        { title: "Typical uses:", body: "account numbers on bank statements, ID numbers, addresses and names in documents you need to share." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the document that contains sensitive details." },
      { title: "Mark what to hide", body: "Drag boxes over names, numbers or anything else to black out." },
      { title: "Download", body: "Click Redact and download. The hidden content is permanently removed." },
    ],
    faqs: [
      privacyFaq,
      { q: "Is the redacted text really gone?", a: "Yes. Redacted pages are rebuilt as images with the boxes burned in, so the original text can't be copied, searched or recovered from the file." },
      { q: "Why can't I select text on redacted pages any more?", a: "Rebuilding the page is what makes the redaction permanent. Pages without redactions keep their selectable text." },
      { q: "Can I use a colour other than black?", a: "Yes. Choose black, white or grey boxes." },
    ],
  },
  {
    slug: "unlock-pdf",
    mode: "unlock",
    title: "Unlock PDF — Remove a PDF Password Online Free | devsam",
    description: "Remove the password from a PDF you can open, so it opens without asking. Also removes print and copy restrictions. Free, no upload.",
    h1: "Unlock a PDF",
    intro: "Enter the PDF's password once, and download a copy that opens without one. Restrictions on printing and copying are removed too.",
    howTo: "How to remove a password from a PDF",
    label: "Unlock PDF",
    topic: {
      heading: "Removing a password you already know",
      paragraphs: [
        "Bank statements, payslips and e-tickets often arrive password-protected, usually with your date of birth or account number as the password. Typing it every time gets tiresome, and many upload forms reject locked PDFs.",
        "Unlocking makes a copy that opens without the password. This tool doesn't crack passwords: you need to know the password to open the file. If a PDF only has restrictions (it opens freely but blocks printing or copying), it can be unlocked without one.",
      ],
    },
    steps: [
      { title: "Open the locked PDF", body: "Drop the password-protected file." },
      { title: "Enter the password", body: "Type the password you use to open it. It never leaves your device." },
      { title: "Download", body: "Download an unlocked copy that opens without a password." },
    ],
    faqs: [
      privacyFaq,
      { q: "Can you unlock a PDF if I've forgotten the password?", a: "No. You need the password that opens the file. If the PDF opens without a password but blocks printing or copying, those restrictions can be removed without one." },
      { q: "Is my password safe?", a: "Yes. The password is used only in your browser to decrypt the file. It isn't stored or sent anywhere." },
    ],
  },
  {
    slug: "protect-pdf",
    mode: "protect",
    title: "Protect PDF with a Password — Encrypt PDF Free | devsam",
    description: "Add a password to a PDF with strong AES-256 encryption, and optionally block printing, copying or editing. Free, private and no upload.",
    h1: "Protect a PDF with a password",
    intro: "Lock a PDF so it can only be opened with your password, using AES-256 encryption.",
    howTo: "How to password-protect a PDF",
    label: "Protect PDF",
    topic: {
      heading: "Choosing a good PDF password",
      paragraphs: [
        "Encryption is only as strong as the password. Use at least 10 characters, or three or four random words, and share the password separately from the file: send the PDF by email and the password by text message.",
        "This tool uses AES-256, the strongest encryption PDFs support, which every modern PDF reader can open.",
      ],
      list: [
        { title: "Need a strong password?", body: "create one with the <a href=\"https://devsamtools.com/password-generator/\">Password Generator</a>." },
        { title: "Restrictions:", body: "you can also block printing, copying or editing. Respectable readers enforce these, but they're weaker than the open password." },
      ],
    },
    steps: [
      { title: "Open your PDF", body: "Drop the file you want to protect." },
      { title: "Set a password", body: "Type a password twice, and choose any restrictions." },
      { title: "Download", body: "Download the encrypted PDF. It will ask for the password when opened." },
    ],
    faqs: [
      privacyFaq,
      { q: "How strong is the encryption?", a: "Files are encrypted with AES-256, the strongest standard PDF encryption." },
      { q: "What if I forget the password?", a: "It can't be recovered, so keep a copy of the unprotected file or store the password somewhere safe." },
    ],
  },
  {
    slug: "scan-to-pdf",
    mode: "scan",
    title: "Scan to PDF — Scan Documents with Your Phone Camera | devsam",
    description: "Use your phone camera to scan documents into a clean PDF: crop each page, brighten the paper and save. Free, private, nothing is uploaded.",
    h1: "Scan documents to PDF",
    intro: "Take photos of your pages, straighten and crop them, clean up the paper, and save them as one PDF.",
    howTo: "How to scan a document to PDF with your phone",
    label: "Scan to PDF",
    topic: {
      heading: "Scanning without a scanner",
      paragraphs: [
        "A phone camera is all you need. Take a photo of each page and the edges of the paper are found for you. Drag a corner if one is off, and the page is straightened as if it had been scanned flat. The Document filter brightens the paper to white and evens out shadows, so it looks like a proper scan.",
      ],
      list: [
        { title: "Best results:", body: "lay the page on a dark surface, use daylight or a bright room, and hold the phone directly above it." },
        { title: "Several pages:", body: "keep adding photos; they become pages in the order shown, and the arrows under each page move it." },
      ],
    },
    steps: [
      { title: "Take photos", body: "Tap Use camera or add photos you already have." },
      { title: "Crop and clean", body: "The page edges are found automatically. Adjust the corners if needed and choose a filter: Document, Greyscale or Original." },
      { title: "Save as PDF", body: "Click Create PDF to download your scanned document." },
    ],
    faqs: [
      privacyFaq,
      { q: "What if the page edges aren't found?", a: "The page is marked Set the corners. Drag the four corners yourself, or retake the photo with the whole page in view on a surface of a different colour." },
      { q: "Do I need an app?", a: "No. It works in your phone's browser, using the camera directly." },
      { q: "Can I scan several pages into one PDF?", a: "Yes. Add as many photos as you need, put them in order, and they're saved as one PDF." },
      { q: "Is the PDF too large to upload?", a: "Pages are saved as compressed images at a sensible resolution. If a portal has a strict limit, shrink it further with the PDF Compressor." },
    ],
  },
];
