import type { Guide } from "./types";

// Checked against apps/sticker/src/lib/sticker.ts, lib/plan.ts and components/.
// WhatsApp: github.com/WhatsApp/stickers (Android and iOS README), faq.whatsapp.com/1056840314992666.
// Telegram: core.telegram.org/stickers.
export const guide: Guide = {
  intro:
    "Sticker Maker turns a photo, a GIF or a few seconds of video into a sticker file. It handles the parts that are easy to get wrong: the exact size, the file limits, the clear background and the white border. This guide explains how to make a good one, and how to get it into your chats.",
  sections: [
    {
      heading: "Making a sticker",
      steps: [
        "Add a photo, GIF or video. For a video, choose the part you want and press **Use this part**.",
        "Under **Background**, keep it, remove one colour, or let the AI cut out the subject of a photo.",
        "Drag the picture to move it, and use **Zoom** to make it larger or smaller.",
        "Choose a shape, and add a border or text if you want them.",
        "Press **Make sticker**, then download it. For a photo you can also press **Download PNG**.",
      ],
    },
    {
      heading: "Getting it into WhatsApp",
      paragraphs: ["A website can't add stickers to WhatsApp, and WhatsApp's help pages don't describe a way to import a finished sticker file. These are the two routes they do describe:"],
      list: [
        { title: "WhatsApp's own sticker maker", body: "starts from a photo. Download the **PNG** here and save it to your photos. In a chat, open the stickers, choose the option to create one, and pick that picture. You can then send it, and hold it to add it to a sticker pack." },
        { title: "A sticker app", body: "builds a whole pack and adds it to WhatsApp. These apps need the **WebP** file. A pack has 3 to 30 stickers, and they must be either all still or all moving." },
      ],
      after: ["The names of the buttons differ between Android and iPhone, and they change with updates. WhatsApp's [help page about custom stickers](https://faq.whatsapp.com/1056840314992666) has the current steps. Its own maker works with photos, so moving stickers need a sticker app."],
    },
    {
      heading: "Telegram and other apps",
      paragraphs: [
        "Telegram accepts still stickers as PNG or WebP with one side of exactly 512 pixels, so both files from this page fit. You add them through Telegram's own @Stickers bot. Moving stickers on Telegram use different formats, so the moving WebP from here won't work there.",
        "In apps without stickers, send the PNG as a normal picture.",
      ],
    },
    {
      heading: "The limits, and what the page does about them",
      list: [
        { title: "Size:", body: "WhatsApp asks for exactly 512 × 512 pixels. Every sticker here has that size." },
        { title: "Still stickers:", body: "at most 100 KB." },
        { title: "Moving stickers:", body: "at most 500 KB and 10 seconds." },
        { title: "Edges:", body: "WhatsApp suggests 16 pixels of space around the sticker and a white border 8 pixels wide. The page leaves the space for you, and the border is on until you untick it." },
      ],
      after: [
        "To stay under the limit, the page first lowers the picture quality a little at a time. If that isn't enough for a moving sticker, it uses fewer frames, and tells you how many it kept. The speed stays the same.",
      ],
    },
    {
      heading: "Better moving stickers",
      paragraphs: ["Five hundred kilobytes isn't much for a moving picture. To get the most from it:"],
      list: [
        { title: "Keep it short.", body: "Two or three seconds is enough for a laugh, a wave or a dance move. **Use the first** sets the length." },
        { title: "Choose a steady shot.", body: "When the whole background moves, every pixel has to be stored again. A person moving in front of a still wall takes far less." },
        { title: "Remove the background.", body: "Clear areas take almost no space. For a real scene, run the GIF through [GIF Background Remover](/background-remover/gif/) first, then open the result here." },
        { title: "Start on the best moment.", body: "WhatsApp stops a sticker on its first frame after it has played, so that frame should make sense alone." },
      ],
    },
    {
      heading: "Removing the background",
      paragraphs: [
        "**One colour** is for logos, drawings and pictures on a plain wall. The page guesses the colour from the edge of the picture, and you can choose another. Raise the slider if some of it is left, and lower it if parts of your picture disappear.",
        "**Remove with AI** is for photos. It finds the main person, animal or object. The first time, it downloads the AI, which is 115 to 175 MB, so use Wi-Fi. After that it's ready whenever you come back.",
        "Once the background is gone, choose **Its own shape**, and the white border follows the outline of the subject.",
      ],
    },
    {
      heading: "Text that people can read",
      paragraphs: [
        "Stickers are small on a phone, so use one to four words. The letters have a dark outline, which keeps them readable on light and dark chats. Put the text where it doesn't cover a face. Longer text gets smaller to fit, and soon becomes too small to read.",
      ],
    },
    {
      heading: "Privacy and other people's pictures",
      paragraphs: [
        "Your files are opened and changed on your own device. Nothing is uploaded, including when you use the AI. Remember that a sticker travels: anyone who receives it can save it and send it on. Ask your friends before you turn their faces into stickers, and don't use pictures or characters that belong to someone else in packs you share widely.",
      ],
    },
  ],
};
