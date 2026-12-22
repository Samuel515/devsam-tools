import type { Guide } from "./types";

// Checked against apps/shot/src/lib/layout.ts, lib/draw.ts and components/ShotFrame.tsx.
export const guide: Guide = {
  intro:
    "Screenshot Beautifier puts a plain screenshot in a frame, on a background, with a soft shadow. It takes a few seconds and makes a big difference in a portfolio, a post or a slide. This guide covers which settings to use where, how to keep text sharp, and what to check before you share a screenshot.",
  sections: [
    {
      heading: "Framing a screenshot",
      steps: [
        "Take a screenshot and paste it here with Ctrl+V, or Cmd+V on a Mac. You can also choose a file.",
        "Pick a **Frame**.",
        "Choose a background, then set the space, corners and shadow.",
        "Pick a **Shape** if the picture has to fit a certain place.",
        "Press **Download PNG**, or **Copy** to paste it straight into a chat, email or slide.",
      ],
      after: ["Your settings stay when you press **Another screenshot**, so a whole set gets the same look."],
    },
    {
      heading: "Taking a good screenshot first",
      list: [
        { title: "On Windows:", body: "press Windows, Shift and S, then drag over the part you want. It's copied, so you can paste it here at once." },
        { title: "On a Mac:", body: "press Control, Shift, Command and 4, then drag. It's copied in the same way. Without Control, it's saved as a file." },
        { title: "On a phone:", body: "take a normal screenshot and choose it from your photos. Tall screenshots get the phone frame by themselves." },
      ],
      after: ["Before you take it, close other tabs, hide bookmarks and make the window smaller. A narrow window has larger text compared with the picture, so it's easier to read once it's shared."],
    },
    {
      heading: "Choosing a frame",
      paragraphs: [
        "**Browser** suits websites and web apps. Type an address in the box and it appears in the bar. Leave it empty for a clean bar. **Window** has only a title bar, which suits desktop apps, code and settings screens. **Phone** draws a plain phone that doesn't copy any real model.",
        "Each comes in light and dark where it makes sense. Match the frame to the screenshot: a dark frame around a white page looks heavy. If your screenshot already includes its own window, choose **No frame**, or it will have two.",
      ],
    },
    {
      heading: "Backgrounds, space and shadow",
      paragraphs: [
        "The background should make the screenshot stand out, not compete with it. Blends look good on social media. For documents and slides, light grey or white is calmer. To match a brand, use the colour box at the end of the row. [Colour Palette Picker](/color-palette-picker/) can find the exact colour in a logo.",
        "**Space around it** is measured against the size of the framed screenshot. Between 6 and 10% suits most pictures. More space looks elegant, but the screenshot gets smaller wherever the picture is shown.",
        "The shadow lifts the frame off the background. On a dark background it hardly shows, which is normal. For a see-through background, a low shadow works best, because you don't know what it will sit on.",
      ],
    },
    {
      heading: "Which shape for which place",
      list: [
        { title: "Fit the screenshot", body: "keeps the same space on all sides. Use it for articles, documentation and portfolios." },
        { title: "Wide, 16:9", body: "matches most slides, videos and link previews." },
        { title: "Square and Portrait", body: "take up more of a phone screen in a feed." },
        { title: "Tall, 9:16", body: "is for a status or story. It suits phone screenshots." },
      ],
      after: ["The screenshot is never cropped or stretched to reach a shape. The background grows instead."],
    },
    {
      heading: "Keeping it sharp",
      paragraphs: [
        "The screenshot keeps all its pixels. Only when the finished picture would be larger than 4,096 pixels on one side is everything made smaller together. The size is shown under the preview.",
        "Use PNG for screenshots. It keeps text and thin lines exactly as they were. JPG makes a smaller file, but leaves a slight haze around letters. If a site refuses the PNG because it's too large, run it through [Image Compressor](/image-compressor/).",
        "If the text looks blurred after you post it, the app has probably shrunk the picture. Take a screenshot of a smaller area, so that the text is larger to begin with.",
      ],
    },
    {
      heading: "Check before you share",
      paragraphs: [
        "Screenshots show more than we notice. Look for email addresses, phone numbers, account balances, customer names, open tabs and notifications. Hide them with [Photo Blur](/photo-blur/) before you add the frame. The solid cover there is safer than a light blur for numbers and passwords.",
        "Remember that the address in the browser frame is only text you typed. Don't use it to make a page look as if it came from somebody else's website.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["Everything happens in your browser. The screenshot isn't uploaded, and no watermark is added. Nothing is kept on the page, so download or copy the result before you close the tab."],
    },
  ],
};
