import type { Guide } from "./types";

// Checked against apps/image/src/components, apps/image/src/lib/favicon.ts and packages/ui/src/lib/image.ts.
export const guide: Guide = {
  intro:
    "Image Converter changes images between the common formats in your browser. This guide explains which format to pick, what happens in the most common conversions, and how to fix the usual problems.",
  sections: [
    {
      heading: "Which format should you convert to?",
      paragraphs: ["Most conversion problems come down to picking the right target. A quick way to decide:"],
      list: [
        { title: "JPG", body: "is the safe choice for photos you need to send, upload or print. Every phone, computer, website and government portal accepts it. It doesn't support transparency, so any transparent area is filled with a background colour you choose in the options." },
        { title: "PNG", body: "is best for screenshots, logos, diagrams and anything with sharp text or flat colour. It's lossless, so it never adds blur or blocky artefacts, and it keeps transparency. The trade-off is size: a photo saved as PNG is usually several times bigger than the same photo as a JPG." },
        { title: "WebP", body: "is the everyday format for websites. It's usually 25–35% smaller than PNG or JPG at the same visual quality, supports transparency, and works in every current browser." },
        { title: "AVIF", body: "gives the smallest files, often around half the size of a JPG of similar quality. It's well supported in modern browsers, but some older apps and editors still can't open it, so keep a JPG or PNG copy if you're not sure where the image will end up." },
        { title: "ICO", body: "is only for icons: favicons for websites and shortcut icons on Windows. One .ico file can hold several sizes, and the converter lets you choose which ones to include (16, 24, 32, 48, 64, 128 and 256 pixels)." },
        { title: "GIF and BMP", body: "are mainly for compatibility with older software. GIF is limited to 256 colours, and BMP is uncompressed and very large." },
      ],
    },
    {
      heading: "Common conversions and what to expect",
      list: [
        { title: "HEIC to JPG (iPhone photos)", body: "iPhones save photos as HEIC by default. The format is efficient, but many Windows apps, websites and upload forms reject it. Converting to JPG fixes this. At the default 90% quality the result looks the same as the original. Expect the JPG to be bigger than the HEIC, because HEIC compresses photos more efficiently." },
        { title: "WebP to PNG or JPG", body: "Images saved from websites are often WebP, which some older editors and print services won't open. Choose PNG if the image has transparency or text, or JPG if it's a photo and you want a smaller file." },
        { title: "PNG to JPG", body: "This is the quickest way to shrink a large screenshot or photo for email. Transparent areas become the background colour you pick, white by default, so check the preview if your image has a transparent background." },
        { title: "JPG or PNG to WebP or AVIF", body: "Use this before putting images on a website. Smaller images make pages load faster, especially on mobile data." },
        { title: "PNG to ICO", body: "Start from a square image of at least 256 × 256 pixels, and add the 256 size for Windows desktop icons. For a website, use the favicon generator described below." },
      ],
    },
    {
      heading: "How to convert images step by step",
      steps: [
        "Open the converter and drop your images onto the page, or click to choose them. You can add several files at once and mix formats, including TIFF and SVG.",
        "Pick the output format at the top.",
        "Open **Options** if you need to change anything. For JPG, WebP and AVIF you can set the quality between 40% and 100%. Lower quality gives smaller files. For JPG and BMP, you can also pick the background colour used for transparent areas. For ICO, choose the icon sizes.",
        "Each image converts as soon as it's added. Download files one at a time, or use **Download all** to get everything in a single ZIP file.",
      ],
    },
    {
      heading: "Icons for a website",
      paragraphs: [
        "The [Favicon Generator](/image-converter/favicon-generator/) makes every icon a website needs from one logo. Add the logo, check it in the browser tab and on the phone screens, and download the ZIP. Put the files in your website's main folder and paste the tags between `<head>` and `</head>` on every page.",
        "At 16 pixels, words disappear. Use only the symbol from your logo, or one letter. An SVG stays sharp at every size, and the ZIP then includes an SVG icon too. If you still see the old icon afterwards, your browser has saved it: open the site in a private window to check.",
      ],
    },
    {
      heading: "Getting the best quality",
      list: [
        { title: "Leave quality at 90% unless you have a reason to change it", body: "For almost all photos, 90% is impossible to tell apart from the original. Going to 100% makes files much larger for no visible gain." },
        { title: "Don't convert a JPG to PNG to \"improve\" it", body: "PNG is lossless from that point on, but it can't bring back detail the JPG already lost. Convert to PNG when you need to edit an image several times without adding new artefacts, not to repair it." },
        { title: "Animated GIFs keep only the first frame", body: "Converting one to a still format such as PNG or JPG gives you the opening frame, not the animation." },
      ],
    },
    {
      heading: "Troubleshooting",
      list: [
        { title: "The converted JPG has a white (or black) box around the logo", body: "The original had a transparent background, and JPG can't store transparency. Convert to PNG or WebP instead, or set the background colour to match where the image will be used." },
        { title: "A website still rejects the file", body: "Some upload forms check the file extension, not just the content. Make sure the downloaded file ends in .jpg or .png. Many forms also have a size limit, so use the [Image Compressor](/image-compressor/) to reduce the file afterwards." },
        { title: "A very large image is slow or fails to convert", body: "Conversion happens on your device, so very large photos depend on your browser's available memory. Close other tabs, or make the image smaller first with the [Image Resizer](/image-resizer/)." },
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The converter runs entirely in your browser. Your images are decoded and re-encoded on your own device, and they're never uploaded to a server. This makes it safe for personal photos, ID documents and work files.",
      ],
    },
  ],
};
