import type { Guide } from "./types";

// Checked against packages/ui/src/lib/bg.worker.ts, components/BgRemover.tsx and packages/ui/src/lib/ink.ts.
export const guide: Guide = {
  intro:
    "Background Remover cuts the subject out of a photo with an AI model that runs on your own device, and has a separate mode for lifting signatures and logos off paper. This guide explains how the model works, what happens the first time you use it, which photos work best, and how to export a clean result.",
  sections: [
    {
      heading: "How the in-browser AI works",
      paragraphs: [
        "Most background removal websites upload your photo to a server, run an AI model there, and send back the result. This tool runs the model inside your browser instead.",
        "The model is a neural network trained on many thousands of images to answer one question for every pixel: is this part of the main subject, or the background? Its answer is a **mask**, a greyscale map where white means \"keep\" and black means \"remove\". Shades in between let fine detail such as hair blend smoothly instead of being cut with a hard edge. The tool applies that mask to your photo to make the cut-out.",
        "Which model you get depends on your device. On computers with a capable graphics chip, the browser uses WebGPU to run **BiRefNet Lite**, which works on a 1,024-pixel version of the image and gives the most detailed edges. Everywhere else it runs **U-2-Net** on the processor. That model works at 320 pixels, so it captures less fine detail and gives softer edges, but it runs on almost any device. The result panel shows whether the GPU or CPU was used.",
      ],
    },
    {
      heading: "The first-use download",
      paragraphs: [
        "The first time you remove a background, your browser has to download the AI engine and model files: about 115 to 175 MB depending on which model your device uses. A progress bar shows how far it has got. On a slow or metered connection, start this on Wi-Fi.",
        "After that, the browser keeps the model in its cache, so later visits start quickly and work without downloading it again, unless you clear your browser data. The engine comes from the jsDelivr CDN and the model files from Hugging Face. Both see a normal download request, including your IP address, as the [privacy page](/privacy/) explains. Your photos are never sent to either of them.",
      ],
    },
    {
      heading: "Photos that work best, and worst",
      list: [
        { title: "Best:", body: "a single clear subject (a person, a product, a pet) in good, even light, with some contrast against the background. Portraits, product shots on a table and pets on a sofa usually come out cleanly." },
        { title: "Usually fine:", body: "hair and fur. The soft mask handles them better than a manual cut-out, especially with the GPU model." },
        { title: "Harder:", body: "subjects the same colour as the background, such as a white shirt against a white wall; very dark or blurry photos; and crowds, where the model has to guess which person is \"the subject\"." },
        { title: "Hardest:", body: "glass, smoke, water and thin see-through fabric, which have no clear edge; and fine gaps such as bicycle spokes or the space between fingers, which may be filled in." },
      ],
      after: [
        "Very large images are scaled down to 4,096 pixels on the longest side before processing, which is still more than enough for print or the web.",
      ],
    },
    {
      heading: "Signatures and logos: a different mode",
      paragraphs: [
        "AI cut-out models are built for objects, and they treat the inside of an \"o\" or the loop of a signature as part of the object, leaving paper trapped inside. For ink on paper, switch to **Signature or logo** mode. It doesn't use AI at all. It works out the colour of the paper across the whole photo and makes every pixel close to it transparent, including inside loops.",
        "If you drop a signature in Photo mode, the tool notices and offers to switch. For the best result, photograph the paper flat and evenly lit, without shadows across it. If specks of paper texture remain, raise the **Clean-up** slider. A transparent signature like this can then be placed on documents with the Sign tool in [PDF Tools](/pdf-toolkit/).",
      ],
    },
    {
      heading: "GIFs",
      paragraphs: [
        "Moving pictures have [their own page](/background-remover/gif/). It clears one plain colour from every frame at once, or runs the AI on each frame. The AI can need 15 seconds or more for each frame, so a long GIF takes several minutes. The page shows how much time is left, and you can use fewer frames. Save as GIF to open it anywhere, or as WebP for smoother edges.",
      ],
    },
    {
      heading: "Cleaner edges",
      list: [
        { title: "Check with the original", body: "Hold the **Hold to see original** button to flick between the before and after, and look closely at the edges." },
        { title: "Fix it at the source", body: "There's no manual brush, so a better input is the main fix. A retake with more light, a plainer background or the subject further from the wall often helps more than anything else." },
        { title: "Crop first", body: "If the subject is small in a busy scene, crop the photo around it before removing the background. The model then sees the subject at a higher resolution." },
        { title: "Pick the background to hide halos", body: "A thin light or dark fringe is most visible on a contrasting colour. Choosing a new background close to the original's brightness makes it disappear." },
      ],
    },
    {
      heading: "Backgrounds and exporting",
      paragraphs: [
        "After the cut-out, choose what goes behind the subject: transparent, white, black, one of several light colours, any custom colour, or a blurred version of the original background for a portrait-mode look.",
      ],
      list: [
        { title: "Download PNG", body: "keeps transparency. Use it for logos, stickers, product images on websites, and anything you'll place in a design." },
        { title: "Download JPG", body: "gives a smaller file for sharing and uploads. JPG can't store transparency, so a transparent background is saved as white." },
        { title: "Download all", body: "saves every processed image as a PNG in one ZIP file when you've added several photos." },
      ],
      after: [
        "Need a specific size, such as a square profile picture? Run the result through the [Image Resizer](/image-resizer/), and use the [Image Compressor](/image-compressor/) if a site has an upload limit.",
      ],
    },
  ],
};
