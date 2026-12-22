import type { Guide } from "./types";

// Checked against apps/collage/src/lib/layouts.ts, lib/draw.ts and components/CollageMaker.tsx.
export const guide: Guide = {
  intro:
    "Collage Maker joins two to nine photos into one picture. You choose how they're arranged, which part of each one shows, and what goes between them. This guide helps you pick a shape that won't be cropped when you post it, and explains how to fix the usual problems, such as heads that get cut off.",
  sections: [
    {
      heading: "Making a collage",
      steps: [
        "Add your photos. You can choose several at once.",
        "Pick a **Layout** and a **Shape**.",
        "Drag each photo inside its frame until the right part shows.",
        "Set the space, corners and background colour.",
        "Press **Download JPG**.",
      ],
      after: ["You can add more photos at any time, up to nine. The layouts change to match the number you have."],
    },
    {
      heading: "Start with the shape",
      paragraphs: ["The shape decides whether an app will crop your collage, so choose it before you spend time arranging things."],
      list: [
        { title: "Square, 1:1", body: "works almost everywhere, including shop listings and profile grids." },
        { title: "Portrait, 4:5", body: "takes up more of a phone screen in a feed than a square does." },
        { title: "Tall, 9:16", body: "fills the whole screen, for a WhatsApp status or a story. Keep faces away from the very top and bottom, where the app puts its buttons." },
        { title: "Landscape, 3:2, and Wide, 16:9", body: "suit prints, slides and websites." },
      ],
      after: ["You can change the shape later, but the frames change with it, so check each photo again."],
    },
    {
      heading: "Choosing a layout",
      paragraphs: [
        "There are up to six layouts for each number of photos. In some, every photo has the same size, which suits a set: products, team members, steps in a recipe. In others, one photo has a row or column to itself and gets a bigger share. Put your strongest photo there.",
        "Match the frames to your photos. Most phone photos are upright, and they fit tall frames without losing much. A wide group photo needs a wide frame, or the people at the ends disappear.",
      ],
    },
    {
      heading: "When part of a photo is cut off",
      paragraphs: [
        "A photo always fills its frame, so there are never empty bars. If the photo and the frame have different shapes, something has to be left out. By default that's an equal amount on both sides, which can cut off a head.",
        "Drag the photo to choose what stays. If it only moves one way, that's because it already fits exactly in the other direction. Zoom in a little and it moves both ways. If you still can't fit everything, try a layout with a frame closer to the photo's shape.",
        "With a keyboard, press Tab to reach a photo and move it with the arrow keys.",
      ],
    },
    {
      heading: "Swapping and removing",
      paragraphs: ["Press a photo to select it. **Swap** then waits for you to press another photo, and the two change places. **Remove** takes it out, and the page moves to a layout for the photos that are left. Zoom and position start fresh after a swap, because the frames are usually different."],
    },
    {
      heading: "Space, corners and colour",
      paragraphs: [
        "**Space between photos** also sets the border around the outside, so the whole thing looks even. Zero puts the photos edge to edge. That looks strong with photos that have different colours, and confusing with photos that look alike, because the eye can't find where one ends.",
        "**Round corners** gives a softer look and shows more of the background, so choose the colour with care. White is clean and safe. Black makes bright photos stand out. For anything else, pick a colour that already appears in one of the photos.",
      ],
    },
    {
      heading: "Ideas",
      list: [
        { title: "Before and after:", body: "two photos side by side, taken from the same place. Zoom until the subject has the same size in both." },
        { title: "Products:", body: "one large photo of the whole item and three small ones of the details." },
        { title: "Events:", body: "one wide group photo with a row of close-ups under it." },
        { title: "Family:", body: "nine squares, one for each person or each year." },
      ],
      after: ["Photos taken in very different light can look messy together. Putting the darkest ones at opposite corners helps."],
    },
    {
      heading: "Quality and printing",
      paragraphs: [
        "The finished collage is 3,000 pixels on its longest side. Printed at 300 dots per inch, that's about 25 cm, or 10 inches. It's plenty for any screen.",
        "To keep phones from running out of memory, each photo is reduced to 1,800 pixels on its longest side when you add it. You won't notice that unless you zoom in a long way. JPG suits photos. PNG makes a much larger file and is worth it only for drawings and screenshots.",
        "To add your name before you post it, open the collage in [Photo Watermark](/photo-watermark/). If a site says the file is too large, use [Image Compressor](/image-compressor/).",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["Your photos are opened and joined in your browser, and never uploaded. Hidden details such as the location aren't copied to the collage. Nothing is saved on this page, so finish and download before you close the tab."],
    },
  ],
};
