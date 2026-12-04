import type { OutFormat } from "@devsam/ui/lib/image";
import type { Topic } from "@devsam/ui/components/TopicSection.astro";
import { FORMATS, type FormatKey } from "./formats";

export type Conversion = { slug: string; from: string; to: OutFormat; toLabel: string; note: string; fromKey: FormatKey; toKey: FormatKey };

const OUT_KEY: Record<OutFormat, FormatKey> = { jpeg: "jpg", png: "png", webp: "webp", avif: "avif", gif: "gif", bmp: "bmp", ico: "ico" };

function c(fromKey: FormatKey, to: OutFormat, note: string): Conversion {
  const toKey = OUT_KEY[to];
  return { slug: `${fromKey}-to-${toKey}`, from: FORMATS[fromKey].name, to, toLabel: FORMATS[toKey].name, note, fromKey, toKey };
}

// Landing pages for the most-searched conversions. Each preselects the output format.
export const conversions: Conversion[] = [
  c("heic", "jpeg", "iPhone photos are saved as HEIC, which many apps and websites can't open. JPG works everywhere."),
  c("heic", "png", "Turn iPhone HEIC photos into lossless PNG files that every editor can open."),
  c("heic", "webp", "Turn iPhone photos into small WebP files that load fast on websites."),
  c("webp", "png", "WebP images saved from websites often won't open in older editors. PNG keeps full quality and transparency."),
  c("webp", "jpeg", "Convert WebP images from the web into JPG for maximum compatibility."),
  c("webp", "gif", "Turn WebP images into GIFs for apps and platforms that only accept GIF."),
  c("png", "jpeg", "JPG files are much smaller than PNG for photos. Transparent areas are filled with a colour you choose."),
  c("jpg", "png", "Convert JPG to lossless PNG, for editing without adding more compression artefacts."),
  c("png", "webp", "WebP is usually 25–35% smaller than PNG and keeps transparency, which makes websites load faster."),
  c("jpg", "webp", "Shrink JPG photos for the web by converting them to WebP at the same visual quality."),
  c("png", "avif", "AVIF can be dramatically smaller than PNG for photos and keeps transparency."),
  c("avif", "jpeg", "AVIF is efficient but not every app supports it yet. Convert to JPG to open it anywhere."),
  c("avif", "png", "Convert AVIF images to PNG to edit them in any program, with transparency kept."),
  c("avif", "webp", "Convert AVIF to WebP for wider support with similarly small files."),
  c("jpg", "avif", "AVIF can be half the size of JPG at similar quality, ideal for fast websites."),
  c("jfif", "jpeg", "Windows and Chrome sometimes save images as .jfif. Convert them to standard .jpg so every form and app accepts them."),
  c("jfif", "png", "Turn .jfif downloads into PNG files for editing and sharing."),
  c("png", "ico", "Make a favicon or Windows icon from a PNG, with multiple sizes packed into one .ico file."),
  c("jpg", "ico", "Turn a JPG into a multi-size icon for websites and Windows shortcuts."),
  c("ico", "png", "Extract a favicon or Windows icon into a regular PNG you can edit and share."),
  c("svg", "png", "Rasterise SVG vector graphics into crisp PNG images with transparency."),
  c("svg", "jpeg", "Turn SVG logos and graphics into JPG images for documents and social media."),
  c("gif", "png", "Convert GIF images to PNG for better colour quality. Animated GIFs keep their first frame."),
  c("gif", "jpeg", "Turn GIF images into JPG photos. Animated GIFs keep their first frame."),
  c("bmp", "png", "BMP files are huge and uncompressed. PNG keeps every pixel at a fraction of the size."),
  c("bmp", "jpeg", "Shrink huge BMP files into small JPG images you can email and upload."),
  c("tiff", "jpeg", "Turn large TIFF scans and photos into small JPG files you can email and share."),
  c("tiff", "png", "Convert TIFF scans to PNG for lossless images that browsers can display."),
];

// ---------- Page copy ----------

// Page-specific detail, one short paragraph per conversion (checked against packages/ui/src/lib/image.ts).
const DETAILS: Record<string, string> = {
  "heic-to-jpg":
    "The HEIC decoder loads only when your first HEIC file arrives, so the first photo takes a moment longer than the rest. The JPG is usually larger than the HEIC it came from, because HEIC packs photos more efficiently; that's the price of a file every app accepts. Location and camera details from the original aren't copied into the JPG.",
  "heic-to-png":
    "PNG keeps every decoded pixel, which makes it a good intermediate format if you plan to edit an iPhone photo in several steps. Expect large files: a 12-megapixel photo as PNG is often around ten times the size of the HEIC. For sharing rather than editing, JPG is the better choice.",
  "heic-to-webp":
    "This is the most compact way to put iPhone photos on a website: WebP files are far smaller than JPG at the same quality and load in every current browser. On iPhone and Mac Safari, which can't create WebP files natively, the converter uses a built-in WebAssembly encoder instead, so conversion there is a little slower.",
  "webp-to-png":
    "Images saved from websites as WebP are often already compressed, and converting to PNG can't restore detail that compression removed; it just stops any further loss. Transparent WebP images such as logos and stickers keep their transparency in the PNG. Animated WebP files keep only their first frame.",
  "webp-to-jpg":
    "Choose JPG when a WebP photo needs to go somewhere older: an email to someone on an old computer, a print service, or an upload form that only lists JPG and PNG. If the WebP has a transparent background, set the background colour under Options before converting, since JPG fills transparent areas with a solid colour.",
  "webp-to-gif":
    "GIF output is a single still image limited to 256 colours, chosen from the colours in your picture. That suits simple graphics and icons, but photos may show banding in smooth areas such as skies. GIF transparency is all-or-nothing, so soft, semi-transparent edges become hard edges.",
  "png-to-jpg":
    "This is the fastest way to shrink a large screenshot or a photo that was saved as PNG. The saving is biggest for photos; for screenshots of text, JPG can add faint smudges around letters, so check the result. Transparent areas are filled with white unless you pick another colour under Options.",
  "jpg-to-png":
    "The PNG will be noticeably larger than the JPG, often several times, because PNG stores every pixel exactly. That's useful when you're about to edit an image repeatedly, as each save no longer adds compression artefacts. It won't remove artefacts that are already in the JPG.",
  "png-to-webp":
    "Use this for logos, screenshots and graphics on a website. The converter uses lossy WebP at 90% quality by default, which is far smaller than PNG and looks the same for most images; for pixel-perfect graphics with sharp text, try 100%. Transparency is kept.",
  "jpg-to-webp":
    "Converting your website's JPG photos to WebP is one of the simplest ways to make pages load faster. Convert from the original JPG at 90% quality, and keep the JPG as a fallback if you're unsure every visitor's app will display WebP. Camera details and location in the JPG aren't carried into the WebP.",
  "png-to-avif":
    "AVIF is encoded by a WebAssembly encoder running in a background worker, so it takes longer than the other formats, especially for large images. The quality slider still works as usual: the default 90% is mapped to AVIF's own scale, where lower numbers look better than they would in JPG. Transparency is kept.",
  "avif-to-jpg":
    "Newer phones and websites increasingly save AVIF images, but many editors, office apps and upload forms still refuse them. If your browser can't decode AVIF natively, the converter falls back to a built-in WebAssembly decoder, so the conversion works in older browsers too.",
  "avif-to-png":
    "Because PNG is lossless, this gives you an exact copy of the decoded AVIF that any editor can open, with transparency kept. File sizes grow a lot, since AVIF is one of the most efficient formats there is. Animated AVIF files keep only their first frame.",
  "avif-to-webp":
    "WebP is a good compromise when AVIF is too new for where an image is going: it's supported by more apps and services while still keeping files small. Both formats are lossy, so use the original AVIF as the source rather than converting a copy that has already been converted.",
  "jpg-to-avif":
    "AVIF encoding is slower than JPG or WebP because it runs a WebAssembly encoder on your device, so give large batches a little time. Compare the results before replacing JPGs on a website: at the default quality, AVIF files are usually much smaller, but keep JPG versions for visitors with older browsers.",
  "jfif-to-jpg":
    "A .jfif file is already a JPEG inside, so renaming the file to end in .jpg is often enough on its own. This converter decodes and re-saves the image instead, at 90% quality by default, which guarantees a clean, standard JPG that every form accepts. Raise the quality to 100% under Options if you want to minimise any change.",
  "jfif-to-png":
    "Converting to PNG gives you a lossless copy you can edit freely without adding JPEG compression each time you save. The file will be larger than the .jfif. Because the image inside a .jfif is an ordinary JPEG, any compression artefacts it already has will still be visible in the PNG.",
  "png-to-ico":
    "Each icon size is drawn from your PNG with high-quality smoothing and placed in the centre of a transparent square, so a non-square image gets transparent padding rather than being stretched. Every size is stored as a PNG inside the .ico, which all current versions of Windows and every modern browser read.",
  "jpg-to-ico":
    "JPG has no transparency, so the icon will be a solid square with whatever background the photo has. For a cleaner favicon, remove the background first and start from a transparent PNG. Simple, bold shapes stay recognisable at 16 and 32 pixels; detailed photos turn into a blur.",
  "ico-to-png":
    "The PNG keeps the icon's transparency and its original pixel size. Favicons are often only 16 to 48 pixels wide, and the converter doesn't enlarge them, so if you need a bigger image, start from the original logo instead of the icon.",
  "svg-to-png":
    "SVGs are drawn onto pixels at a crisp size: small SVGs are scaled up so the long side is at least 1,024 pixels, and SVGs without a set width and height are sized from their viewBox. Transparency is kept. Fonts or images that the SVG loads from other files or websites may not appear, so convert from an SVG with its text turned into outlines if possible.",
  "svg-to-jpg":
    "Small SVGs are scaled up so the long side is at least 1,024 pixels before saving, which keeps lines sharp. Most logos have transparent backgrounds; JPG fills those areas with white by default, or any colour you choose under Options, so match it to where the image will be used.",
  "gif-to-png":
    "PNG isn't limited to 256 colours, but it can't add colours that the GIF never had, so the image looks the same, just in a more widely editable format. Animated GIFs keep only their first frame. Transparency is kept.",
  "gif-to-jpg":
    "Only the first frame of an animated GIF is converted. JPG often makes GIF photos smaller, but for simple graphics with flat colours the JPG may come out larger and slightly blurrier, in which case PNG is the better choice. Transparent areas become white unless you choose another background colour.",
  "bmp-to-png":
    "A typical 24-bit BMP stores three bytes for every pixel with no compression, so a 12-megapixel BMP is about 36 MB. PNG keeps exactly the same pixels in a fraction of that, often a third or less for screenshots and graphics, with no loss of quality.",
  "bmp-to-jpg":
    "BMP files store every pixel uncompressed, about 36 MB for a 12-megapixel image. As a JPG at the default 90% quality, the same photo usually shrinks to a few megabytes, small enough to email or upload. For screenshots and diagrams with text, PNG keeps edges sharper.",
  "tiff-to-jpg":
    "Multi-page TIFF files, common from scanners and fax software, are converted from their first page only. TIFF scans are often huge because they're stored with little compression, so the JPG is usually a small fraction of the original size.",
  "tiff-to-png":
    "PNG keeps the full pixel detail of a TIFF scan without lossy compression, and unlike TIFF, it displays in every browser. Only the first page of a multi-page TIFF is converted. Transparency in the TIFF is kept.",
};

const yes = (b: boolean) => (b ? "Yes" : "No");

export function topicFor(x: Conversion): Topic {
  const a = FORMATS[x.fromKey];
  const b = FORMATS[x.toKey];
  const quality = !b.lossy
    ? `${b.name} is lossless, so the converted image keeps every pixel of the decoded ${a.name}.`
    : a.lossy
      ? `Both formats are lossy. The converter uses 90% quality by default, which looks the same as the original for almost every photo. You can raise it under Options.`
      : `${b.name} is lossy, so a little invisible detail is traded for a much smaller file. The default 90% quality looks identical to the original for most images.`;
  const transparency = a.alpha && !b.alpha
    ? `${b.name} can't store transparency, so any transparent areas in your ${a.name} are filled with a solid colour. It's white by default, and you can pick another under Options.`
    : a.alpha && b.alpha
      ? `Transparency is kept: both ${a.name} and ${b.name} support transparent backgrounds.`
      : `${a.name} images don't have transparency, so nothing changes there.`;
  const anim = a.animation && !b.animation
    ? ` ${a.name} can be animated, but ${b.name} can't, so animated files keep only their first frame.`
    : "";
  return {
    heading: `About converting ${a.name} to ${b.name}`,
    paragraphs: [
      `${a.what} ${a.support}`,
      `People usually convert ${a.name} to ${b.name} because ${a.pain}, while ${b.name} is useful because ${b.gain}. ${b.what}`,
      `${quality} ${transparency}${anim}`,
      ...(DETAILS[x.slug] ? [DETAILS[x.slug]!] : []),
    ],
    list: [
      { title: `${a.name}:`, body: `${a.full}. Lossy: ${yes(a.lossy)}. Transparency: ${yes(a.alpha)}. Animation: ${yes(a.animation)}.` },
      { title: `${b.name}:`, body: `${b.full}. Lossy: ${yes(b.lossy)}. Transparency: ${yes(b.alpha)}. Animation: ${yes(b.animation)}.` },
    ],
  };
}

export function faqsFor(x: Conversion): { q: string; a: string }[] {
  const a = FORMATS[x.fromKey];
  const b = FORMATS[x.toKey];
  const faqs = [
    {
      q: `How do I convert ${a.name} to ${b.name}?`,
      a: `Drop your ${a.name} files onto the converter above. ${b.name} is already selected, so they convert straight away. Download each file, or all of them at once as a ZIP.`,
    },
    {
      q: `Will converting ${a.name} to ${b.name} reduce quality?`,
      a: b.lossy
        ? `${b.name} uses lossy compression, set to 90% quality by default, which is visually identical to the original for nearly all images. Raise the quality under Options if you need to.`
        : `No. ${b.name} is lossless, so the converted file keeps every pixel of the original image.`,
    },
    {
      q: `Can I convert many ${a.name} files to ${b.name} at once?`,
      a: `Yes. Drop as many ${a.name} files as you like. They convert one after another in your browser, and Download all saves them as a single ZIP.`,
    },
  ];
  if (a.alpha && !b.alpha) {
    faqs.push({
      q: `What happens to transparency when converting ${a.name} to ${b.name}?`,
      a: `${b.name} doesn't support transparency, so transparent areas are filled with a background colour: white by default, or any colour you choose under Options. Choose PNG or WebP instead if you need to keep transparency.`,
    });
  }
  if (x.fromKey === "heic") {
    faqs.push({ q: "How do I stop my iPhone saving photos as HEIC?", a: "On your iPhone, open Settings, then Camera, then Formats, and choose Most Compatible. New photos will be saved as JPG. Existing HEIC photos still need converting." });
  }
  if (x.fromKey === "jfif") {
    faqs.push({ q: "Why are my downloads saved as .jfif?", a: "Some versions of Windows register .jfif as the default extension for JPEG images, so Chrome and Edge save downloads that way. The image inside is a normal JPEG; converting gives it the standard .jpg extension." });
  }
  if (x.toKey === "ico") {
    faqs.push({ q: "Which icon sizes are included?", a: "16, 32, 48 and 256 pixels by default, which covers browser tabs, bookmarks and Windows. Change the sizes under Options. Square images with simple shapes look best as icons." });
  }
  return faqs;
}
