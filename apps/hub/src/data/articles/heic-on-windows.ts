import type { Article } from "./types";

export const article: Article = {
  slug: "open-convert-heic-on-windows",
  title: "How to open and convert iPhone HEIC photos on Windows",
  metaTitle: "How to Open and Convert iPhone HEIC Photos on Windows",
  description:
    "Why iPhone photos arrive as .heic files, how to open them on a Windows PC, how to convert them to JPG, and how to stop the problem at the source.",
  published: "2026-12-04",
  updated: "2026-12-04",
  intro:
    "You copy photos from an iPhone to a Windows PC, or someone sends you pictures, and they end up as .heic files that won't open, won't upload and won't attach to forms. This guide explains what HEIC is, the ways to open it on Windows, the quickest way to convert it to JPG, and the iPhone settings that avoid the problem in future.",
  sections: [
    {
      heading: "What HEIC is and why iPhones use it",
      paragraphs: [
        "HEIC is Apple's name for photos saved in the HEIF format (High Efficiency Image File Format). iPhones and iPads use it by default because it stores photos at roughly half the size of JPG with similar quality, which saves a lot of space on a phone that takes thousands of pictures.",
        "The catch is compatibility. Apple devices read HEIC natively, but many Windows programs, websites, upload forms and older apps don't. That's why the same photo looks fine on the iPhone and then becomes a problem on a PC.",
      ],
    },
    {
      heading: "Option 1: let Windows open HEIC files",
      paragraphs: [
        "Windows can show HEIC photos in the Photos app and File Explorer once the right extensions are installed from the Microsoft Store. The main one is [HEIF Image Extensions](https://apps.microsoft.com/detail/9PMMSR1CGPWG). On its own, though, it can't read .heic files: it also needs the HEVC Video Extensions package, because HEIC photos are compressed with the same technology as HEVC video. Some PCs already have that installed by the manufacturer, and on others it has to be added from the Store, sometimes for a small fee.",
        "This route is worth it if you regularly receive HEIC photos and only need to look at them. It doesn't help when a website or form rejects the file, because the file is still HEIC. For that, you need to convert it.",
      ],
    },
    {
      heading: "Option 2: convert HEIC to JPG in your browser",
      paragraphs: [
        "Converting gives you an ordinary JPG that works everywhere: Windows, Office, email, social media and upload portals. With the [Image Converter](/image-converter/) you don't need to install anything:",
      ],
      steps: [
        "Open the Image Converter in any browser on your PC.",
        "Drag your .heic files onto the page, or click to choose them. You can add many photos at once.",
        "Make sure the output format is **JPG**. Leave quality at the default 90%, which looks the same as the original for almost every photo.",
        "Each photo converts as soon as it's added. Download them one by one, or use **Download all** to get a single ZIP file with every JPG.",
      ],
      after: [
        "The conversion happens on your own computer, so your photos are never uploaded. That's worth knowing with personal pictures, which can contain your location and the faces of family and friends.",
        "Expect the JPGs to be larger than the HEIC files; that's the efficiency you're giving up for compatibility. If a form has a strict size limit, run the JPG through the [Image Compressor](/image-compressor/) afterwards.",
      ],
    },
    {
      heading: "Which format should you convert to?",
      list: [
        { title: "JPG", body: "for almost everything: sending, uploading, printing and Office documents." },
        { title: "PNG", body: "if you plan to edit the photo several times and want to avoid adding compression each time you save. Files are much larger." },
        { title: "WebP", body: "if the photos are going on a website. Files are small and every current browser supports it." },
      ],
    },
    {
      heading: "Option 3: get JPGs from the iPhone in the first place",
      paragraphs: [
        "If you often move photos to Windows, it's easier to avoid HEIC entirely. Apple documents two settings in its support article [Using HEIF or HEVC media on Apple devices](https://support.apple.com/en-us/116944):",
      ],
      list: [
        { title: "Shoot in a compatible format", body: "On the iPhone, open Settings, then Camera, then Formats, and choose **Most Compatible**. New photos are then saved as JPEG (and videos as H.264). Photos you've already taken stay as HEIC, and the files will take more space on the phone." },
        { title: "Let transfers convert for you", body: "When you import photos from an iPhone to a Windows PC over a USB cable, the iPhone can convert them to JPEG during the transfer. This is controlled by the Transfer to Mac or PC option in the Photos settings: Automatic converts, while Keep Originals sends the HEIC files unchanged." },
      ],
      after: [
        "Apple also notes that sharing through some routes, such as Mail or Messages, may send a more compatible version automatically when the receiving device needs it. Cloud services that keep originals, such as iCloud Photos, keep the HEIC format.",
      ],
    },
    {
      heading: "Common problems and fixes",
      list: [
        { title: "\"This file can't be opened\" in Photos", body: "The HEIF extension is missing, or it's installed without the HEVC package it depends on. Convert the file instead, or install both extensions." },
        { title: "A website says the file type isn't allowed", body: "Upload forms usually check the extension. Convert to JPG so the file ends in .jpg." },
        { title: "The photo is sideways after converting", body: "Phones record which way up a photo was taken in its metadata rather than rotating the pixels. Most converters, including this one, apply that orientation when converting. If an old program still shows it sideways, rotate it once and save." },
        { title: "A HEIC file won't convert at all", body: "A few HEIC files use features that browser decoders don't support. For those, get a JPG from the iPhone itself, for example by emailing the photo to yourself, which may send a compatible version." },
        { title: "Live Photos come with a separate video", body: "A Live Photo is a still image plus a short video clip. Converting the HEIC gives you the still. The motion part is a separate video file." },
      ],
    },
    {
      heading: "What about privacy?",
      paragraphs: [
        "iPhone photos often include the GPS location where they were taken. The Image Converter redraws each picture before saving it, so the JPGs it produces don't carry over the original's metadata, location included. Other converters, and files transferred straight from the phone, often keep it. If you're sharing photos publicly, check them with the [Photo Inspector](/photo-inspector/) and remove the location before you post. Our guide on [removing location data from photos](/guides/remove-location-from-photos/) explains the options in more detail.",
      ],
    },
    {
      heading: "Summary",
      list: [
        { body: "HEIC is an efficient iPhone photo format that many Windows apps and websites don't accept." },
        { body: "To just view HEIC on Windows, install HEIF Image Extensions (and the HEVC package it needs)." },
        { body: "To share or upload, convert to JPG in the browser with the Image Converter." },
        { body: "To avoid it in future, set the iPhone camera to Most Compatible, or let USB transfers convert automatically." },
      ],
    },
  ],
  tools: ["image-converter", "image-compressor", "photo-inspector"],
  sources: [
    { label: "Apple Support: Using HEIF or HEVC media on Apple devices", url: "https://support.apple.com/en-us/116944" },
    { label: "Microsoft Store: HEIF Image Extensions", url: "https://apps.microsoft.com/detail/9PMMSR1CGPWG" },
  ],
};
