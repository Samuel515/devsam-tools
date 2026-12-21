import type { Guide } from "./types";

// Checked against apps/blur/src/lib/hide.ts, components/Blurrer.tsx and packages/ui/src/lib/photo.ts.
// Recovering pixelated text: bishopfox.com/blog/unredacter-tool-never-pixelation.
export const guide: Guide = {
  intro:
    "Photo Blur hides the parts of a photo you don't want to share: faces, number plates, addresses, account numbers. You drag over an area and choose how to cover it. The choice matters, because some ways of hiding text can be undone. This guide explains which to use and what else to check before you post.",
  sections: [
    {
      heading: "Hiding part of a photo",
      steps: [
        "Add your photo.",
        "Drag across the part you want to hide. A box appears over it.",
        "Drag the box to move it, or pull a corner to resize it.",
        "Choose Blur, Pixels or Solid.",
        "Add as many areas as you need, then press **Download photo**.",
      ],
      after: [
        "Each area can have its own style and shape. Tap an area to select it, then change it or press **Remove**. If dragging is difficult, press **Add an area** to place one in the middle.",
        "On a computer you can also use the keyboard. Press Tab to reach an area, the arrow keys to move it, Shift with the arrow keys to resize it, and Delete to remove it.",
      ],
    },
    {
      heading: "Blur, pixels or solid?",
      list: [
        { title: "Solid", body: "replaces the area with one flat colour. Nothing from underneath is left in the saved photo. Use it for anything someone could read: names, account numbers, addresses, passwords, ID cards, QR codes and barcodes." },
        { title: "Pixels", body: "turns the area into large squares. It suits faces and number plates in the background." },
        { title: "Blur", body: "is the softest looking. It suits faces, children in the background and anything distracting." },
      ],
      after: [
        "**Don't rely on blur or pixels for text.** Security researchers at [Bishop Fox](https://bishopfox.com/blog/unredacter-tool-never-pixelation) have shown that pixelated text can be worked out. A program guesses letters, pixelates them the same way and compares the result. Their advice is to use solid bars, and it's ours too.",
      ],
    },
    {
      heading: "How strong the hiding is",
      paragraphs: [
        "Many apps let you choose a light blur that only softens the picture. This page doesn't offer that. Even the lowest setting, **Strong**, leaves about nine blocks across the shorter side of the area. **Strongest** leaves about four.",
        "Blur starts from those same blocks, not from the original photo, so the fine detail is thrown away before anything is smoothed. The colour of each block is also shifted slightly at random, which makes guessing harder. It's still not a guarantee, so use Solid when it matters.",
        "The strength depends on the size of the area. One big box over a whole group leaves larger blocks than a small box on each face, but each face may then cover several blocks. For faces, draw a box or oval around each one.",
      ],
    },
    {
      heading: "Hiding a face properly",
      paragraphs: [
        "Cover more than the eyes. A bar across the eyes leaves the mouth, hair and face shape, and people who know the person will still recognise them. Cover the whole head.",
        "Then look at the rest of the picture. A school uniform, a name badge, a tattoo, a house number or a well-known street can identify someone too. Ask before you post photos of other people, and ask the parents if they're children.",
      ],
    },
    {
      heading: "Screenshots and documents",
      paragraphs: ["Bank alerts, chats and ID cards hold more than you notice at first. Before you share one, look for:"],
      list: [
        { body: "account numbers, card numbers and balances" },
        { body: "phone numbers and email addresses, including other people's" },
        { body: "transaction references and order numbers" },
        { body: "QR codes and barcodes, which can hold the same details in a form that phones can read" },
        { body: "notifications at the top of the screen, and names in other tabs" },
      ],
      after: ["Make each solid area a little larger than the text. The tops and tails of letters that stick out can give words away. For a PDF, use the redact tool in [PDF Tools](/pdf-toolkit/redact-pdf/), so you don't need to take a screenshot."],
    },
    {
      heading: "What's in the saved photo",
      paragraphs: [
        "The download is a new, flat image with \"-hidden\" added to its name. There are no layers, so nobody can move a box aside to see what was under it. It has the same width and height as your original. PNG and WebP photos keep their format, and JPG and HEIC photos are saved as high-quality JPGs.",
        "Hidden details such as the location and the camera model aren't copied to the new file. To see what your original photo reveals, open it in [Photo Inspector](/photo-inspector/).",
        "Your original isn't changed, so be careful to share the right one. Zoom in on the new photo and check every area first.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The photo is opened and changed in your browser. It isn't uploaded, and it isn't saved on this page either: when you close the tab, it's gone. That also means you can't come back later to edit the areas, so download your photo before you leave.",
      ],
    },
  ],
};
