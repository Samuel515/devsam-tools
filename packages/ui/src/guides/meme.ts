import type { Guide } from "./types";

// Checked against apps/meme/src/lib/draw.ts, components/MemeMaker.tsx and packages/ui/src/lib/caption.ts.
export const guide: Guide = {
  intro:
    "Meme Maker puts bold text on a picture you add. You type, it wraps and sizes the words, and you download the result without a watermark. This guide covers the two common layouts, how to keep text readable, and which pictures are safe to use.",
  sections: [
    {
      heading: "Making a meme",
      steps: [
        "Add a picture from your phone or computer. On a computer you can also paste one with Ctrl+V.",
        "Choose **On the picture** or **White strip above**.",
        "Type the text. The preview changes as you type.",
        "Drag a line of text to move it. Pull the round handle at its corner to change its box.",
        "Press **Download JPG**.",
      ],
      after: ["Need a label on somebody, or a speech line? Press **Add more text**. Each extra line gets its own box, and you can add as many as you need."],
    },
    {
      heading: "On the picture, or above it?",
      paragraphs: [
        "**On the picture** is the older style: a line at the top that sets up the joke, and a line at the bottom that finishes it. You don't have to use both. Plenty of good ones have only the bottom line.",
        "**White strip above** adds a white area on top and writes in it in black. Nothing is covered, so it's the better choice when the face or the detail that makes the joke is near the edge. It also suits longer text, such as \"When the generator goes off in the last minute of the match\". You can still add lines on the picture itself.",
      ],
    },
    {
      heading: "How the text sizes itself",
      paragraphs: [
        "Every line of text sits in a box you can see when you press it. The words are as large as possible without leaving the box, up to the limit you set with **Largest size**. That's why a short line looks huge and a long one looks smaller.",
        "If your text is smaller than you want, you have three choices: use fewer words, make the box taller, or raise **Largest size**. If only the first word of a line is short, press Enter in the text field to choose where the line breaks.",
        "On a computer you can use the keyboard too. Press Tab until the text is selected, move it with the arrow keys, and hold Shift with the arrow keys to resize the box.",
      ],
    },
    {
      heading: "Keeping it readable",
      list: [
        { title: "Leave the outline on.", body: "White letters disappear on a bright sky, and black ones disappear on a dark shirt. An outline works on both. It turns white by itself when you choose a dark colour." },
        { title: "Stay short.", body: "Most people see your picture at the width of a phone. Two lines of four or five words each is about the most they'll read." },
        { title: "Don't cover the face.", body: "The expression is usually half the joke." },
        { title: "Capitals or not?", body: "Capitals are the classic look. For the white strip, normal sentences are easier to read, so untick **ALL CAPITALS**." },
      ],
    },
    {
      heading: "The lettering",
      paragraphs: [
        "**Classic** is a typeface called Anton. It has the same tall, heavy look as the lettering most memes use, and its licence lets anybody use it for free. The page brings it along, so your meme looks the same whether you make it on an Android phone, an iPhone or a computer. **Plain** uses a bold version of your device's normal font, and suits the white strip.",
        "Accented letters work, including the ones in Yoruba, Igbo and French. If Classic doesn't have a letter, your device fills in with its own font. Emoji work as well, and look the way they do on your device.",
      ],
    },
    {
      heading: "Pictures you can use",
      paragraphs: [
        "There's no library of famous meme pictures here, and that's on purpose. Many of them are photos or film scenes that belong to someone. Use your own photos and screenshots, or pictures whose licence allows changes.",
        "Think about the people in the picture too. A joke that's funny in a family chat can hurt when strangers share it, and you can't call it back once it's out. Ask first, and leave children out. If someone in the background didn't agree to be in it, hide their face with [Photo Blur](/photo-blur/).",
      ],
    },
    {
      heading: "Saving and sharing",
      paragraphs: [
        "**JPG** is right for sharing: small, and accepted everywhere. **PNG** keeps every pixel exactly, which suits screenshots with small text. The picture keeps its own size. Only pictures larger than 4,096 pixels on one side are made smaller.",
        "Details hidden in the original photo, such as the place it was taken, aren't copied to the new picture.",
        "Chat apps shrink pictures again when you send them. If the text looks fuzzy afterwards, make it larger rather than sending a bigger file. To send it as a sticker instead, download it and open it in [Sticker Maker](/sticker-maker/).",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["Your picture and your words stay in your browser. Nothing is uploaded or saved on this page, so the picture is gone when you close the tab. Download it before you leave."],
    },
  ],
};
