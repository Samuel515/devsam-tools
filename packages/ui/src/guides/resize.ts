import type { Guide } from "./types";

// Checked against apps/resize/src/lib/presets.ts and components/Resizer.tsx.
export const guide: Guide = {
  intro:
    "Image Resizer changes an image to an exact width and height in pixels, with a live frame so you decide what stays in the picture. This guide lists the built-in sizes, explains the difference between pixel size and file size, and clears up the common confusion about DPI.",
  sections: [
    {
      heading: "The built-in sizes",
      paragraphs: ["Pick a preset from the menu, or choose a custom size. Every preset is an exact pixel size:"],
      list: [
        { title: "Instagram:", body: "square post 1,080 × 1,080, portrait post 1,080 × 1,350, Story or Reel 1,080 × 1,920." },
        { title: "WhatsApp:", body: "profile photo 640 × 640, Status 1,080 × 1,920." },
        { title: "YouTube:", body: "thumbnail 1,280 × 720, channel banner 2,560 × 1,440." },
        { title: "Facebook:", body: "cover photo 1,640 × 624, post 1,200 × 630." },
        { title: "X (Twitter):", body: "header 1,500 × 500, post image 1,600 × 900." },
        { title: "LinkedIn:", body: "profile banner 1,584 × 396, profile photo 400 × 400." },
        { title: "Passport and ID:", body: "2 × 2 inch (600 × 600), 35 × 45 mm (413 × 531), and a WAEC GCE photo preset (275 × 314, kept under 50 KB)." },
        { title: "Screens:", body: "Full HD 1,920 × 1,080 and 4K 3,840 × 2,160." },
      ],
      after: [
        "Social networks change their recommended sizes from time to time, so check the platform's help pages if an image is cropped unexpectedly after posting.",
      ],
    },
    {
      heading: "A note on passport and ID photos",
      paragraphs: [
        "The passport presets give you the right **shape and pixel count** for those print sizes. The 2 × 2 inch and 35 × 45 mm presets are exactly those sizes at 300 DPI. But official photo rules cover much more than size: how large the head must be, where the eyes sit, the background colour, lighting, expression, glasses and how recent the photo is. The resizer doesn't check any of that.",
        "Before you upload or print an ID photo, read the current instructions from the organisation that will receive it, and follow its rules over anything here. The WAEC preset reminds you of this too.",
      ],
    },
    {
      heading: "Pixel size and file size are different things",
      paragraphs: [
        "**Pixel size** is the width and height of the image, such as 1,080 × 1,080. It decides how the image fits a space and how much detail it can hold. **File size** is how much storage it takes, such as 240 KB. It depends on the pixel size, but also on the format, the quality setting and how detailed the picture is.",
        "This tool controls pixel size. Before you download a single image, it shows an estimate of the file size. The WAEC preset also has a file-size limit: the tool lowers JPG quality step by step until the file fits under 50 KB, and saves a PNG as JPG for that preset because PNG can't be squeezed that way. For any other limit, resize here first, then reduce the file with the [Image Compressor](/tools/image-compressor/), which can aim for a target such as 100 KB or 200 KB.",
      ],
    },
    {
      heading: "Aspect ratio: crop or border?",
      paragraphs: [
        "When your photo's shape doesn't match the target (a tall phone photo going into a wide YouTube thumbnail, say), something has to give. The **When the shape is different** setting offers two answers:",
      ],
      list: [
        { title: "Crop to fill", body: "fills the whole frame and cuts off whatever doesn't fit. Drag the photo inside the frame to choose what stays in view, and use the zoom slider (or your mouse wheel) to zoom in up to four times. Each image in a batch keeps its own position, so you can frame them one by one." },
        { title: "Fit with border", body: "keeps the whole photo and fills the leftover space with a border colour you choose. Good for product photos and artwork where nothing may be cut off." },
      ],
      after: [
        "For a **Custom size**, the lock button keeps width and height in proportion to the original photo as you type, so nothing is cropped or squashed. Unlock it to set both numbers freely.",
      ],
    },
    {
      heading: "The DPI myth",
      paragraphs: [
        "Many people are told a photo must be \"300 DPI\" and look for a setting to change it. DPI (dots per inch) only describes how an image is spread over paper when printed. On screens it means nothing, and the DPI number stored in a file is just a label: changing it adds no detail.",
        "What matters for print is the pixel count compared with the print size. To find the pixels you need, multiply the print size in inches by the DPI you want. A 4 × 6 inch print at 300 DPI needs 1,200 × 1,800 pixels. For millimetres, divide by 25.4 first: 35 mm is 1.38 inches, and at 300 DPI that's 413 pixels, which is exactly how the 35 × 45 mm preset was worked out.",
        "Enlarging a small image to a big pixel size makes it larger, but not sharper; the extra pixels are smoothed guesses. Start from the largest original you have.",
      ],
    },
    {
      heading: "Resizing step by step",
      steps: [
        "Choose a preset or enter a custom width and height.",
        "Drop one or more images. JPG, PNG, WebP and iPhone HEIC photos all work.",
        "Choose Crop to fill or Fit with border, and frame each image if needed.",
        "Pick JPG for photos, PNG for graphics and screenshots, or WebP for websites.",
        "Download. One image saves directly, named with its new size, such as photo-1080x1080.jpg. Several download together as a ZIP.",
      ],
      after: [
        "Everything happens in your browser, so photos of you and your documents never leave your device. To remove a background before resizing a profile picture, try the [Background Remover](/tools/background-remover/).",
      ],
    },
  ],
};
