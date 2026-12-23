// Home page listing: a longer description than each tool's tagline.
// Names, taglines, categories, hues and paths come from packages/ui/src/tools.ts.
import { getTool, type Tool, type ToolSlug } from "@devsam/ui/tools.ts";

/** Accent hue for pages that aren't a tool. */
export const hub = { hue: 165 };

type Listing = { description: string };

const listings: [ToolSlug, Listing][] = [
  [
    "statement",
    {
      description:
        "Bank Statement Converter turns a PDF statement into Excel or CSV and checks that every balance adds up. Tested with OPay, PalmPay, Moniepoint and UBA statements, and the file never leaves your device.",
    },
  ],
  [
    "md",
    {
      description:
        "Markdown Reader opens .md files in a clean reading view, lets you edit them, and exports to PDF or HTML. It runs in your browser, so notes, READMEs, and docs stay on your device.",
    },
  ],
  [
    "image",
    {
      description:
        "Image Converter changes images between formats like PNG, JPG, WebP, AVIF, GIF, BMP, ICO, and HEIC. It also makes a full set of favicons for a website. Nothing is uploaded.",
    },
  ],
  [
    "pdf2img",
    {
      description:
        "PDF to Image turns PDF pages into PNG, JPG, or WebP images. It's useful when you need a page as an image for sharing, previews, slides, or social posts.",
    },
  ],
  [
    "compress",
    {
      description:
        "Image Compressor reduces image file size while keeping visual quality. It supports bulk compression and target file sizes, making it useful for web uploads, email attachments, and faster pages.",
    },
  ],
  [
    "pdf",
    {
      description:
        "PDF Tools covers everyday document work in one place: edit and sign PDFs, fill in forms, merge, split, crop, add page numbers or a watermark, redact private details, and add or remove passwords. Everything runs in the browser without uploading files.",
    },
  ],
  [
    "qr",
    {
      description:
        "QR Code Generator creates QR codes for links, Wi-Fi details, WhatsApp messages, contacts, and more. You can style the code and download it for print or digital use. It also makes barcodes for product labels and WhatsApp chat links.",
    },
  ],
  [
    "qrscan",
    {
      description:
        "QR Code Scanner reads QR codes from your camera or from an image you drop in. It gives you the decoded content quickly, with actions like opening links, copying text, and scanning again without leaving the page.",
    },
  ],
  [
    "dev",
    {
      description:
        "Dev Formatter is a set of small tools for developers: format JSON, make and check hashes, make UUIDs, encode Base64 and URLs, and decode JWTs.",
    },
  ],
  [
    "minify",
    {
      description:
        "Code Minifier shrinks JavaScript, CSS, HTML, and JSON by removing unnecessary characters. It's useful when you want smaller assets or quick minified output for testing and delivery.",
    },
  ],
  [
    "obfuscate",
    {
      description:
        "JavaScript Obfuscator makes JavaScript harder to read and copy by transforming code structure and identifiers. It's useful for client-side code you want to add friction to, while keeping in mind that browser code can still be inspected.",
    },
  ],
  [
    "bg",
    {
      description:
        "Background Remover cuts out image backgrounds in the browser using AI for photos and a dedicated mode for signatures or logos. It's useful for product photos, profile pictures, and clean transparent assets.",
    },
  ],
  [
    "resize",
    {
      description:
        "Image Resizer crops and resizes images for common sizes like social posts, profile photos, passports, and custom dimensions. It helps you get the right size without stretching or guessing.",
    },
  ],
  [
    "pdfcompress",
    {
      description:
        "PDF Compressor reduces PDF file size for email, portals, and upload limits. It can also aim for a target size, which is useful when a form requires a strict maximum.",
    },
  ],
  [
    "words",
    {
      description:
        "Word Counter counts words, characters, sentences, paragraphs, and reading time. It's useful for essays, posts, scripts, and any writing where length matters.",
    },
  ],
  [
    "password",
    {
      description:
        "Password Generator creates strong random passwords and memorable passphrases. It uses cryptographic randomness in the browser, so you can generate credentials without sending them anywhere.",
    },
  ],
  [
    "photo",
    {
      description:
        "Photo Inspector shows what a photo says about itself: when and where it was taken, the camera, the app that saved it, AI labels and Content Credentials, and clues about how it was shared. It can then remove the metadata, without re-saving the image, before you share it.",
    },
  ],
  [
    "cv",
    {
      description:
        "CV Builder lays out your experience in eight templates, from engineering and corporate to academic, graduate and creative. It downloads a PDF with real text that you can select and copy, and your draft stays in your browser.",
    },
  ],
  [
    "receipt",
    {
      description:
        "Receipt Maker creates receipts for your customers with the sums done for you: items, discount, tax, delivery and any balance. Download a PDF, or an image to send on WhatsApp.",
    },
  ],
  [
    "signature",
    {
      description:
        "Email Signature Generator builds a signature with your contact details, links and logo, ready to paste into Gmail or Outlook. It comes with setup steps and adds no branding.",
    },
  ],
  [
    "card",
    {
      description:
        "Business Card Maker puts your details and logo into one of six designs, with an optional QR code on the back. Download a print-ready PDF with bleed, or a sheet of ten cards to print at home.",
    },
  ],
  [
    "certificate",
    {
      description:
        "Certificate Maker turns a list of names into certificates with your wording, logo and signatures. Download one PDF with a page for each person, or a separate file for everyone.",
    },
  ],
  [
    "letterhead",
    {
      description:
        "Letterhead Maker puts your logo and contact details on headed paper in four layouts. Download a Word file you can type letters in, or a PDF to print.",
    },
  ],
  [
    "watermark",
    {
      description:
        "Photo Watermark stamps your name or logo on photos before you share them, one at a time or in bulk. Place it in a corner, or repeat it all over so it can't be cropped out.",
    },
  ],
  [
    "blur",
    {
      description:
        "Photo Blur hides faces, number plates and private details in a photo with a strong blur, large pixels or a solid colour. The photo never leaves your device.",
    },
  ],
  [
    "vcompress",
    {
      description:
        "Video Compressor makes a video small enough for WhatsApp, email or an upload form. Choose a size in MB or a quality level, and it does the rest on your device without uploading the video.",
    },
  ],
  [
    "vtrim",
    {
      description:
        "Video Trimmer cuts the start and end off a video, or removes a section from the middle. Pick the part on a strip of pictures or type exact times. There's no watermark and nothing is uploaded.",
    },
  ],
  [
    "vmp3",
    {
      description:
        "Video to MP3 takes the sound out of a video and saves it as an MP3. Keep all of it or only the part you need, at the quality you choose. The video stays on your device.",
    },
  ],
  [
    "vgif",
    {
      description:
        "Video to GIF turns a few seconds of a video into an animated GIF. Choose the part, the width and how smooth it is, and see the real file size before you download it.",
    },
  ],
  [
    "vframe",
    {
      description:
        "Video Frame Grabber saves any moment of a video as a picture at the video's full size. Step through it frame by frame, or save one picture every few seconds in a ZIP.",
    },
  ],
  [
    "atrim",
    {
      description:
        "Audio Trimmer cuts a song or recording to the part you want, or takes a part out of the middle. Add a fade, then save it as MP3, M4A, WAV or an iPhone ringtone. The file stays on your device.",
    },
  ],
  [
    "voice",
    {
      description:
        "Voice Recorder records your microphone in the browser, with pause and a live sound wave. Trim the result and save it as an MP3. Nothing you say is uploaded.",
    },
  ],
  [
    "speak",
    {
      description:
        "Text to Speech reads your notes, articles or drafts aloud with the voices on your device. Follow the highlighted sentence, change the speed, or press any sentence to start from there.",
    },
  ],
  [
    "screen",
    {
      description:
        "Screen Recorder records your whole screen, one window or a tab, with computer sound and your microphone where the browser allows it. No install, no watermark, and the video stays on your device.",
    },
  ],
  [
    "camtest",
    {
      description:
        "Webcam and Mic Test checks your camera, microphone and speakers before a call. See yourself, watch the sound level, and play back a five-second clip that never leaves the page.",
    },
  ],
  [
    "animate",
    {
      description:
        "Logo Animator makes a still logo pop, slide, bounce or spin. Save it as a GIF, a WebP with a see-through background, or a short video. The logo stays on your device.",
    },
  ],
  [
    "sticker",
    {
      description:
        "Sticker Maker turns a photo, GIF or short video into a chat sticker with a white border and text. It keeps the file at the size and limits WhatsApp publishes. Nothing is uploaded.",
    },
  ],
  [
    "meme",
    {
      description:
        "Meme Maker adds bold captions to your own picture, on top of it or in a white strip above. The text fits itself, and there's no watermark.",
    },
  ],
  [
    "collage",
    {
      description:
        "Collage Maker puts two to nine photos in one picture. Choose a layout and shape, drag each photo into place, and download a large JPG or PNG.",
    },
  ],
  [
    "grid",
    {
      description:
        "Instagram Grid Splitter cuts one picture into posts that join up on your profile, numbered in the order to post them. It also makes carousels that flow from slide to slide.",
    },
  ],
  [
    "shot",
    {
      description:
        "Screenshot Beautifier puts a screenshot in a browser, window or phone frame on a clean background. Paste it, choose a look, then download or copy.",
    },
  ],
  [
    "palette",
    {
      description:
        "Colour Palette Picker finds the main colours of a picture and lets you pick any spot in it. Copy HEX, RGB or HSL codes, or export CSS and a swatch picture.",
    },
  ],
  [
    "diff",
    {
      description:
        "Diff Checker compares two texts or files and marks every line and word that changed. Your text stays in your browser.",
    },
  ],
  [
    "regex",
    {
      description:
        "Regex Tester shows every match and group of a JavaScript regular expression as you type, previews replacements, and stops patterns that run away.",
    },
  ],
  [
    "cron",
    {
      description:
        "Cron Expression Builder turns simple choices into a cron line, explains any line in plain English, and lists the next runs in your time zone.",
    },
  ],
  [
    "csv",
    {
      description:
        "CSV Converter changes tables between CSV, JSON and Excel in any direction. Phone numbers keep their first zero, and files stay on your device.",
    },
  ],
  [
    "loan",
    {
      description:
        "Loan Calculator works out the monthly payment, total interest and full repayment schedule, and shows what a flat rate really costs next to a normal loan.",
    },
  ],
  [
    "interest",
    {
      description:
        "Compound Interest Calculator shows how savings grow year by year with regular deposits. It also works out how much to save for a goal.",
    },
  ],
  [
    "age",
    {
      description:
        "Age Calculator gives an exact age in years, months and days on any date, the day of the week someone was born, and the days to the next birthday.",
    },
  ],
  [
    "typing",
    {
      description:
        "Typing Speed Test measures words per minute and accuracy with common words, sentences or your own text, and shows which keys you miss.",
    },
  ],
  [
    "timer",
    {
      description:
        "Study Timer runs 25-minute study sessions with short and long breaks. The lengths and the sound are up to you, and it counts what you finish each day.",
    },
  ],
  [
    "flash",
    {
      description:
        "Flashcard Maker keeps decks of question and answer cards on your device. Cards you miss come back sooner, and any deck can be printed or saved as a file.",
    },
  ],
  [
    "wheel",
    {
      description:
        "Spin the Wheel picks a name or a choice at random for raffles, giveaways and decisions. Every slice has the same chance, and winners can be taken off.",
    },
  ],
  [
    "countdown",
    {
      description:
        "Event Countdown counts down to a wedding, an exam or a launch. Share it with a link that holds all the details, so there's no account and nothing to upload.",
    },
  ],
  [
    "zones",
    {
      description:
        "Time Zone Planner lines up the hours in several cities, suggests the best meeting times and saves the one you pick to a calendar file.",
    },
  ],
  [
    "gpa",
    {
      description:
        "GPA Calculator works out your GPA for each semester and your CGPA, on the Nigerian 5.0 scale or the US 4.0 scale. It also shows what you need to reach a target.",
    },
  ],
  [
    "cite",
    {
      description:
        "Citation Generator turns the details of a book, article or website into an APA, MLA or Harvard reference, with the in-text citation. It keeps your list in order.",
    },
  ],
  [
    "handwriting",
    {
      description:
        "Text to Handwriting writes your text on lined, squared or plain paper, with small differences in every letter. Choose the hand and the ink, and save images or a PDF.",
    },
  ],
  [
    "invite",
    {
      description:
        "Invitation Maker has designs for weddings, birthdays, naming ceremonies and other events. Save a picture for WhatsApp, or a PDF that's sharp enough to print.",
    },
  ],
  [
    "keyboard",
    {
      description:
        "Keyboard Tester lights up each key as you press it, so you can find the ones that don't work. It also shows how many keys register at the same time.",
    },
  ],
];

export type HubTool = Tool & Listing;

export const hubTools: HubTool[] = listings.map(([slug, l]) => ({ ...getTool(slug), ...l }));

export { categories as hubCategories } from "@devsam/ui/tools.ts";

/** Shown on the Contact page. */
export const elsewhere = {
  linkedin: "https://linkedin.com/in/samuel-ogbodo",
  github: "https://github.com/samuel515",
};
