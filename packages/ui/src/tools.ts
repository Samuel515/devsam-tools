// Registry of every tool in the family. The home page and "More … tools" are built from this list, and
// so is /tools.json, which fills the menus and search boxes (app/menu.ts).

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
  | "statement"
  | "cv"
  | "receipt"
  | "signature"
  | "card"
  | "certificate"
  | "letterhead"
  | "watermark"
  | "blur"
  | "vcompress"
  | "vtrim"
  | "vmp3"
  | "vgif"
  | "vframe"
  | "atrim"
  | "voice"
  | "speak"
  | "screen"
  | "camtest"
  | "animate"
  | "sticker"
  | "meme"
  | "collage"
  | "grid"
  | "shot"
  | "palette"
  | "diff"
  | "regex"
  | "cron"
  | "csv"
  | "loan"
  | "interest"
  | "age"
  | "typing"
  | "timer";

export type Category = "Image" | "Video" | "Audio" | "PDF" | "Work" | "Text" | "Developer" | "Security" | "Money" | "Everyday";

/** Sidebar order. */
export const categories: Category[] = ["Image", "Video", "Audio", "PDF", "Work", "Text", "Developer", "Security", "Money", "Everyday"];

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
  /** The tool lives at devsamtools.com/<path>/. */
  path: string;
  /** Closely related tools, shown first in "Related tools". */
  related: ToolSlug[];
  category: Category;
  /** File extensions the tool opens (lowercase, no dot). Empty if it takes no files. */
  accepts: string[];
  /** Extra words people search for, e.g. "heic to jpg". */
  keywords: string[];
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
    category: "Text",
    accepts: ["md","markdown","mdown","mkd","mkdn","mdx","txt"],
    keywords: ["markdown","md file","readme","md to pdf","md to html"],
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
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["heic to jpg","webp to png","png to jpg","jpg to png","avif","convert image","favicon generator","apple touch icon","ico"],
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
    category: "PDF",
    accepts: ["pdf"],
    keywords: ["pdf to jpg","pdf to png","pdf to image"],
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
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["compress image","reduce image size","100kb","200kb","jpg compressor"],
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
    category: "PDF",
    accepts: ["pdf"],
    keywords: ["merge pdf","split pdf","rotate pdf","sign pdf","watermark","page numbers","crop pdf","protect pdf"],
  },
  {
    slug: "qr",
    name: "QR Code Generator",
    short: "QR codes",
    tagline: "Make QR codes for links, Wi-Fi and contacts, and barcodes for products.",
    hue: 295,
    glyph: "QR",
    path: "qr-code-generator",
    related: ["qrscan", "password", "resize"],
    category: "Text",
    accepts: [],
    keywords: ["qr code","qr generator","wifi qr","barcode generator","ean-13","upc","code 128"],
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
    category: "Text",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["scan qr","qr reader","qr scanner"],
  },
  {
    slug: "dev",
    name: "Dev Formatter",
    short: "Dev formatter",
    tagline: "Format JSON, make hashes and UUIDs, encode Base64 and URLs, and decode JWTs.",
    hue: 85,
    glyph: "{}",
    path: "dev-formatter",
    related: ["minify", "obfuscate", "md"],
    category: "Developer",
    accepts: ["json"],
    keywords: ["json formatter", "base64", "url encode", "jwt decoder", "hash generator", "md5", "sha256", "sha512", "checksum", "uuid generator", "guid", "uuid v7"],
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
    category: "Developer",
    accepts: ["js","mjs","cjs","jsx","css","html","htm","json"],
    keywords: ["minify","minifier","compress javascript","css minifier","html minifier"],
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
    category: "Developer",
    accepts: ["js","mjs","cjs"],
    keywords: ["obfuscate javascript","protect javascript","js obfuscator"],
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
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["gif background remover", "transparent gif", "remove background","transparent background","cut out","background remover","signature"],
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
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["resize image","crop","passport photo","waec","instagram size"],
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
    category: "PDF",
    accepts: ["pdf"],
    keywords: ["compress pdf","reduce pdf size","1mb","2mb","pdf compressor"],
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
    category: "Text",
    accepts: ["txt"],
    keywords: ["word counter","character count","reading time"],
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
    category: "Security",
    accepts: [],
    keywords: ["password generator","strong password","passphrase"],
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
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["exif viewer","remove location","photo metadata","gps"],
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
    category: "Money",
    accepts: ["pdf"],
    keywords: ["bank statement to excel","statement to csv","opay","palmpay","moniepoint"],
  },
  {
    slug: "cv",
    name: "CV Builder",
    short: "CV builder",
    tagline: "Fill in your details, pick a template and download a CV as PDF.",
    hue: 220,
    glyph: "CV",
    path: "cv-builder",
    related: ["pdf", "pdfcompress", "words"],
    category: "Work",
    accepts: [],
    keywords: ["cv maker","resume builder","resume","curriculum vitae","cv template","ats cv"],
  },
  {
    slug: "receipt",
    name: "Receipt Maker",
    short: "Receipts",
    tagline: "Make a clean receipt for your customer as PDF or image.",
    hue: 160,
    glyph: "RC",
    path: "receipt-maker",
    related: ["card", "qr", "statement"],
    category: "Work",
    accepts: [],
    keywords: ["receipt generator","sales receipt","payment receipt","receipt template","whatsapp receipt"],
  },
  {
    slug: "signature",
    name: "Email Signature Generator",
    short: "Email signature",
    tagline: "Design an email signature and paste it into Gmail or Outlook.",
    hue: 345,
    glyph: "@",
    path: "email-signature-generator",
    related: ["card", "cv", "qr"],
    category: "Work",
    accepts: [],
    keywords: ["gmail signature","outlook signature","html signature","email footer"],
  },
  {
    slug: "card",
    name: "Business Card Maker",
    short: "Business cards",
    tagline: "Design a business card and download a print-ready PDF.",
    hue: 50,
    glyph: "BC",
    path: "business-card-maker",
    related: ["signature", "qr", "cv"],
    category: "Work",
    accepts: [],
    keywords: ["visiting card","complimentary card","name card","business card template"],
  },
  {
    slug: "certificate",
    name: "Certificate Maker",
    short: "Certificates",
    tagline: "Make one certificate or a whole class set from a list of names.",
    hue: 75,
    glyph: "CT",
    path: "certificate-maker",
    related: ["letterhead", "card", "pdf"],
    category: "Work",
    accepts: [],
    keywords: ["certificate template","award certificate","certificate of completion","bulk certificates","certificate of participation"],
  },
  {
    slug: "letterhead",
    name: "Letterhead Maker",
    short: "Letterheads",
    tagline: "Design a company letterhead and download it for Word or as PDF.",
    hue: 240,
    glyph: "LH",
    path: "letterhead-maker",
    related: ["signature", "card", "receipt"],
    category: "Work",
    accepts: [],
    keywords: ["letterhead template","headed paper","company letterhead","letterhead word"],
  },
  {
    slug: "watermark",
    name: "Photo Watermark",
    short: "Watermark photos",
    tagline: "Stamp your name or logo on one photo or a whole batch.",
    hue: 195,
    glyph: "WM",
    path: "photo-watermark",
    related: ["blur", "resize", "compress"],
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["watermark photos","add logo to photo","copyright photo","batch watermark"],
  },
  {
    slug: "blur",
    name: "Photo Blur",
    short: "Blur photos",
    tagline: "Blur or cover faces, number plates and private details in a photo.",
    hue: 305,
    glyph: "BL",
    path: "photo-blur",
    related: ["photo", "watermark", "resize"],
    category: "Image",
    accepts: ["jpg","jpeg","jfif","png","webp","avif","heic","heif","gif","bmp","tif","tiff","ico","svg"],
    keywords: ["blur face","pixelate","censor photo","hide number plate","redact image"],
  },
  {
    slug: "vcompress",
    name: "Video Compressor",
    short: "Compress video",
    tagline: "Make a video small enough to send, at the size you choose.",
    hue: 25,
    glyph: "VC",
    path: "video-compressor",
    related: ["vtrim", "vgif", "compress"],
    category: "Video",
    accepts: ["mp4","mov","m4v","webm","mkv","3gp"],
    keywords: ["compress video","reduce video size","shrink video","video for whatsapp","video for email","make video smaller"],
  },
  {
    slug: "vtrim",
    name: "Video Trimmer",
    short: "Trim video",
    tagline: "Keep the part of a video you want, or cut a part out.",
    hue: 220,
    glyph: "VT",
    path: "video-trimmer",
    related: ["vcompress", "vmp3", "vgif"],
    category: "Video",
    accepts: ["mp4","mov","m4v","webm","mkv","3gp"],
    keywords: ["trim video","cut video","video cutter","remove part of video","shorten video"],
  },
  {
    slug: "vmp3",
    name: "Video to MP3",
    short: "Video to MP3",
    tagline: "Save the sound from a video as an MP3 file.",
    hue: 165,
    glyph: "M3",
    path: "video-to-mp3",
    related: ["vtrim", "vcompress", "vframe"],
    category: "Video",
    accepts: ["mp4","mov","m4v","webm","mkv","3gp"],
    keywords: ["convert mp4 to mp3","extract audio","audio from video","video to audio","convert mov to mp3"],
  },
  {
    slug: "vgif",
    name: "Video to GIF",
    short: "Video to GIF",
    tagline: "Turn a short part of a video into a GIF.",
    hue: 300,
    glyph: "GF",
    path: "video-to-gif",
    related: ["vtrim", "vframe", "vcompress"],
    category: "Video",
    accepts: ["mp4","mov","m4v","webm","mkv","3gp"],
    keywords: ["convert mp4 to gif","gif maker","make a gif","animated gif","video clip to gif"],
  },
  {
    slug: "vframe",
    name: "Video Frame Grabber",
    short: "Video frames",
    tagline: "Save a moment from a video as a full-size picture.",
    hue: 95,
    glyph: "FR",
    path: "video-frame-grabber",
    related: ["vgif", "vtrim", "image"],
    category: "Video",
    accepts: ["mp4","mov","m4v","webm","mkv","3gp"],
    keywords: ["video to image","video to jpg","screenshot from video","extract frames","video to photo"],
  },
  {
    slug: "atrim",
    name: "Audio Trimmer",
    short: "Trim audio",
    tagline: "Cut a song or recording, add fades, or make a ringtone.",
    hue: 55,
    glyph: "AT",
    path: "audio-trimmer",
    related: ["voice", "vmp3", "vtrim"],
    category: "Audio",
    accepts: ["mp3","m4a","wav","ogg","oga","opus","flac","aac","m4r"],
    keywords: ["cut mp3","mp3 cutter","audio cutter","trim audio","ringtone maker","m4r","fade out","convert wav to mp3","convert m4a to mp3"],
  },
  {
    slug: "voice",
    name: "Voice Recorder",
    short: "Voice recorder",
    tagline: "Record your microphone, trim it and save it as an MP3.",
    hue: 345,
    glyph: "VR",
    path: "voice-recorder",
    related: ["atrim", "camtest", "screen"],
    category: "Audio",
    accepts: [],
    keywords: ["record voice","audio recorder","sound recorder","record mp3","microphone recorder","voice note"],
  },
  {
    slug: "speak",
    name: "Text to Speech",
    short: "Text to speech",
    tagline: "Have notes, articles or a draft read aloud to you.",
    hue: 225,
    glyph: "TS",
    path: "text-to-speech",
    related: ["words", "md", "voice"],
    category: "Audio",
    accepts: ["txt"],
    keywords: ["read aloud","text reader","tts","read text out loud","listen to text"],
  },
  {
    slug: "screen",
    name: "Screen Recorder",
    short: "Record screen",
    tagline: "Record your screen with sound, straight from the browser.",
    hue: 160,
    glyph: "SR",
    path: "screen-recorder",
    related: ["vtrim", "vcompress", "camtest"],
    category: "Video",
    accepts: [],
    keywords: ["screen capture","record screen","screen recording","record computer screen","record tab","tutorial video"],
  },
  {
    slug: "camtest",
    name: "Webcam and Mic Test",
    short: "Webcam and mic test",
    tagline: "Check your camera, microphone and speakers before a call.",
    hue: 295,
    glyph: "WT",
    path: "webcam-mic-test",
    related: ["voice", "screen", "qrscan"],
    category: "Video",
    accepts: [],
    keywords: ["webcam test","camera test","mic test","microphone test","speaker test","test before zoom"],
  },
  {
    slug: "animate",
    name: "Logo Animator",
    short: "Logo animator",
    tagline: "Make a logo pop, slide or spin, and save it as a GIF or video.",
    hue: 200,
    glyph: "LA",
    path: "logo-animator",
    related: ["bg", "vgif", "sticker"],
    category: "Image",
    accepts: ["png","svg","webp","jpg","jpeg"],
    keywords: ["animate logo","logo gif","animated logo","logo intro","logo to video"],
  },
  {
    slug: "sticker",
    name: "Sticker Maker",
    short: "Sticker maker",
    tagline: "Turn a photo, GIF or short video into a chat sticker.",
    hue: 150,
    glyph: "SK",
    path: "sticker-maker",
    related: ["bg", "meme", "vgif"],
    category: "Image",
    accepts: ["jpg","jpeg","png","webp","heic","heif","gif","mp4","mov","webm"],
    keywords: ["whatsapp sticker","animated sticker","photo to sticker","gif to sticker","video to sticker","webp sticker"],
  },
  {
    slug: "meme",
    name: "Meme Maker",
    short: "Meme maker",
    tagline: "Add bold captions to your own picture.",
    hue: 95,
    glyph: "MM",
    path: "meme-maker",
    related: ["sticker", "collage", "blur"],
    category: "Image",
    accepts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"],
    keywords: ["meme generator","caption photo","add text to photo","top text bottom text"],
  },
  {
    slug: "collage",
    name: "Collage Maker",
    short: "Collage maker",
    tagline: "Put two to nine photos in one picture.",
    hue: 20,
    glyph: "CO",
    path: "collage-maker",
    related: ["resize", "watermark", "meme"],
    category: "Image",
    accepts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"],
    keywords: ["photo collage","combine photos","photo grid","merge pictures","side by side"],
  },
  {
    slug: "grid",
    name: "Instagram Grid Splitter",
    short: "Grid splitter",
    tagline: "Cut one picture into posts that join up on your profile.",
    hue: 345,
    glyph: "IG",
    path: "instagram-grid-splitter",
    related: ["collage", "resize", "shot"],
    category: "Image",
    accepts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"],
    keywords: ["split image","photo grid","3x3 grid","carousel splitter","image slicer","profile grid"],
  },
  {
    slug: "shot",
    name: "Screenshot Beautifier",
    short: "Screenshot frame",
    tagline: "Put a screenshot in a clean frame on a nice background.",
    hue: 265,
    glyph: "SB",
    path: "screenshot-beautifier",
    related: ["blur", "palette", "watermark"],
    category: "Image",
    accepts: ["png","jpg","jpeg","webp","avif"],
    keywords: ["screenshot mockup","device frame","browser frame","screenshot background","app mockup"],
  },
  {
    slug: "palette",
    name: "Colour Palette Picker",
    short: "Colour palette",
    tagline: "Get the main colours of a picture as HEX and RGB codes.",
    hue: 310,
    glyph: "PL",
    path: "color-palette-picker",
    related: ["shot", "image", "qr"],
    category: "Image",
    accepts: ["jpg", "jpeg", "png", "webp", "heic", "heif", "avif"],
    keywords: ["color palette","colour picker","eyedropper","hex code","rgb","colors from image"],
  },
  {
    slug: "diff",
    name: "Diff Checker",
    short: "Compare text",
    tagline: "Compare two texts and see every line and word that changed.",
    hue: 140,
    glyph: "±",
    path: "diff-checker",
    related: ["dev", "regex", "words"],
    category: "Developer",
    accepts: ["txt", "md", "csv", "json", "js", "ts", "css", "html", "xml", "yml", "yaml", "log"],
    keywords: ["compare text","text difference","compare code","diff tool","compare files"],
  },
  {
    slug: "regex",
    name: "Regex Tester",
    short: "Regex tester",
    tagline: "Test a regular expression and see every match as you type.",
    hue: 50,
    glyph: ".*",
    path: "regex-tester",
    related: ["diff", "dev", "minify"],
    category: "Developer",
    accepts: [],
    keywords: ["regular expression","regexp","pattern tester","javascript regex","regex replace"],
  },
  {
    slug: "cron",
    name: "Cron Expression Builder",
    short: "Cron builder",
    tagline: "Build a cron line, or see what one means and when it runs next.",
    hue: 180,
    glyph: "CR",
    path: "cron-expression-builder",
    related: ["dev", "regex", "diff"],
    category: "Developer",
    accepts: [],
    keywords: ["cron", "crontab", "cron generator", "cron schedule", "github actions schedule", "cron to english"],
  },
  {
    slug: "csv",
    name: "CSV Converter",
    short: "CSV converter",
    tagline: "Convert between CSV, JSON and Excel files in any direction.",
    hue: 130,
    glyph: "CS",
    path: "csv-converter",
    related: ["dev", "statement", "diff"],
    category: "Developer",
    accepts: ["csv", "tsv", "json", "jsonl", "ndjson", "xlsx", "xlsm"],
    keywords: ["csv to json", "json to csv", "csv to excel", "excel to csv", "xlsx to csv", "json to excel", "excel to json", "tsv", "spreadsheet"],
  },
  {
    slug: "loan",
    name: "Loan Calculator",
    short: "Loan calculator",
    tagline: "See the monthly payment, the total interest and every repayment.",
    hue: 25,
    glyph: "LN",
    path: "loan-calculator",
    related: ["interest", "statement", "csv"],
    category: "Money",
    accepts: [],
    keywords: ["loan repayment", "mortgage calculator", "monthly payment", "amortization schedule", "flat rate loan", "reducing balance", "car loan", "emi"],
  },
  {
    slug: "interest",
    name: "Compound Interest Calculator",
    short: "Compound interest",
    tagline: "See how savings grow with regular deposits, or what to save for a goal.",
    hue: 150,
    glyph: "%",
    path: "compound-interest-calculator",
    related: ["loan", "statement", "csv"],
    category: "Money",
    accepts: [],
    keywords: ["savings calculator", "investment calculator", "interest calculator", "savings goal", "future value", "compounding"],
  },
  {
    slug: "age",
    name: "Age Calculator",
    short: "Age calculator",
    tagline: "Get an exact age in years, months and days, on any date.",
    hue: 345,
    glyph: "AG",
    path: "age-calculator",
    related: ["timer", "typing", "cv"],
    category: "Everyday",
    accepts: [],
    keywords: ["how old am i", "date of birth", "birthday", "days old", "age difference", "days until birthday"],
  },
  {
    slug: "typing",
    name: "Typing Speed Test",
    short: "Typing test",
    tagline: "Find your typing speed and accuracy, and the keys to practise.",
    hue: 220,
    glyph: "WPM",
    path: "typing-speed-test",
    related: ["timer", "words", "age"],
    category: "Everyday",
    accepts: [],
    keywords: ["wpm test", "words per minute", "typing practice", "keyboard speed", "typing test"],
  },
  {
    slug: "timer",
    name: "Study Timer",
    short: "Study timer",
    tagline: "Study in short sessions with breaks, and a sound when each one ends.",
    hue: 60,
    glyph: "25",
    path: "study-timer",
    related: ["typing", "speak", "words"],
    category: "Everyday",
    accepts: [],
    keywords: ["pomodoro", "pomodoro timer", "focus timer", "25 minute timer", "break timer", "countdown"],
  },
];

export const getTool = (slug: ToolSlug): Tool => {
  const t = tools.find((x) => x.slug === slug);
  if (!t) throw new Error(`Unknown tool: ${slug}`);
  return t;
};

export const origin = "https://devsamtools.com";
export const toolBase = (slug: ToolSlug) => `/${getTool(slug).path}`;
export const toolUrl = (slug: ToolSlug) => `${origin}${toolBase(slug)}/`;

export const toolsIn = (category: Category) => tools.filter((t) => t.category === category);

/** The tools shown under "More … tools": the same category first, then the related ones. */
export const nearby = (slug: ToolSlug): Tool[] =>
  [...toolsIn(getTool(slug).category), ...getTool(slug).related.map(getTool)]
    .filter((t, i, all) => t.slug !== slug && all.indexOf(t) === i)
    .slice(0, 6);
