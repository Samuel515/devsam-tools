import type { Guide } from "./types";

// Checked against apps/compress/src/components/Compressor.tsx, packages/ui/src/lib/image.ts and codec.worker.ts.
export const guide: Guide = {
  intro:
    "Image Compressor makes photos and graphics smaller so they upload faster, fit under form limits and load quicker on websites. This guide explains in plain terms how compression works, how to choose between a quality level and a size limit, and when compression simply won't help.",
  sections: [
    {
      heading: "How image compression works",
      paragraphs: [
        "A digital photo is a grid of millions of coloured dots. Stored one by one, those dots take a lot of space. Compression finds shorter ways to describe them.",
        "**Lossy** compression, used by JPG, WebP and AVIF, throws away detail your eye is unlikely to notice: tiny colour differences, fine texture in busy areas, and noise from the camera sensor. The lower the quality setting, the more it discards. Done well, a photo can shrink to a fraction of its original size and still look the same on screen.",
        "**Lossless** compression, used by PNG, keeps every pixel exact and just packs the data more tightly. It can't shrink files as far. To go further, this tool can also reduce a PNG to a palette of 256 or 128 colours. That's invisible on most logos and screenshots, but can cause banding in smooth gradients.",
        "For JPG output the tool uses mozjpeg, an encoder tuned to produce smaller files than a browser's built-in JPG encoder at the same quality.",
      ],
    },
    {
      heading: "Quality level or a maximum file size?",
      paragraphs: ["There are two ways to tell the tool how small to go. Pick based on what you know."],
      list: [
        { title: "Compression level", body: "is best when there's no fixed limit and you just want smaller files. **Balanced** is the default and suits almost everything. **Best quality** compresses gently and keeps PNGs lossless. **Smallest** squeezes hardest, which is fine for thumbnails and previews but can show artefacts on large photos." },
        { title: "Max file size", body: "is best when a form or website states a limit. Choose from 20 KB, 50 KB, 100 KB, 200 KB, 500 KB or 1 MB. The tool searches for the highest quality that fits under the limit. If even low quality is too big, it reduces the pixel dimensions step by step until the file fits. Each result is marked as fitting, or tells you if it couldn't get under the limit." },
      ],
      after: [
        "Size limits are measured strictly, with 1 KB counted as 1,000 bytes. Some websites count 1 KB as 1,024 bytes, so this way the file passes either rule. In max-size mode the output is always JPG, or WebP if you've chosen WebP, because those formats allow fine control over quality.",
      ],
    },
    {
      heading: "The other two settings",
      list: [
        { title: "Resize", body: "limits the longest side to 3,840, 2,560, 1,920, 1,280, 1,024, 800 or 640 pixels. Images that are already smaller aren't enlarged. Reducing dimensions is the single most effective way to cut file size: a phone photo of 4,000 pixels across shown on a website at 1,280 pixels wide carries about ten times more pixels than it needs." },
        { title: "Format", body: "is **Same as original** by default. HEIC, BMP and TIFF files become JPG, and GIF, SVG and ICO become PNG, because those formats have no useful compressed version. You can also convert everything to JPG, WebP, AVIF or PNG while compressing." },
      ],
    },
    {
      heading: "Typical size limits you'll meet",
      paragraphs: [
        "Limits vary widely, so always read the one stated on the form. As a rough picture: application portals, exam registration and ID uploads often ask for small images, somewhere between 20 KB and a few hundred KB, especially for passport photos and signatures. Website images are usually best kept under a few hundred KB each so pages load quickly on mobile data.",
        "Email allows much larger attachments. Gmail, for example, accepts up to 25 MB in total, according to [Google's Gmail help](https://support.google.com/mail/answer/6584). Several full-size phone photos can still go past that, so compressing a batch before sending saves time and data for both you and the person receiving it.",
      ],
    },
    {
      heading: "Compressing many images at once",
      steps: [
        "Drop all the images onto the tool together. You can mix JPG, PNG, WebP, AVIF, HEIC and other formats.",
        "Set the level or size limit, the resize option and the format once. They apply to every image.",
        "Each image is processed in turn, and the list shows the old size, the new size and the percentage saved.",
        "Use **Download all** to get everything as a single ZIP file, or download images one at a time.",
      ],
      after: ["Changing a setting reprocesses the whole batch with the new values, so you can try Balanced and Smallest and compare the totals."],
    },
    {
      heading: "When compression won't help",
      list: [
        { title: "The file is already small", body: "Images that were compressed well before have little left to remove. If the result would be bigger than the original in the same format, the tool keeps your original and marks it as already optimised." },
        { title: "PNG screenshots of photos", body: "A photo saved as PNG is huge, and PNG compression can't fix that. Switch the format to JPG or WebP, or convert it first with the [Image Converter](/tools/image-converter/). The saving is often dramatic." },
        { title: "Screenshots with text as JPG", body: "Text and sharp edges compress badly as JPG and pick up blur. Keep them as PNG, or try WebP." },
        { title: "The limit is very small", body: "Fitting a 12-megapixel photo into 20 KB means shrinking it to a small thumbnail. If the form expects a specific pixel size, set that first with the [Image Resizer](/tools/image-resizer/), then compress." },
      ],
    },
    {
      heading: "Checking the result",
      paragraphs: [
        "Click a compressed image to open the before-and-after comparison, then drag the slider across the picture. Look at faces, text, skies and fine patterns such as hair or fabric. Those show artefacts first. If you can see a difference at normal viewing size, go up one level.",
        "Everything happens in your browser, and your photos are never uploaded. For PDFs rather than images, use the [PDF Compressor](/tools/pdf-compressor/).",
      ],
    },
  ],
};
