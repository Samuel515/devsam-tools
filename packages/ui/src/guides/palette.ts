import type { Guide } from "./types";

// Checked against apps/palette/src/lib/palette.ts and components/PalettePicker.tsx.
// Contrast: WCAG 2.2, success criterion 1.4.3.
export const guide: Guide = {
  intro:
    "Colour Palette Picker finds the main colours in a picture and gives you their codes. You can also press any spot to get that exact colour. This guide explains what the codes mean, how to turn a palette into a design that works, and how to check that people can read your text.",
  sections: [
    {
      heading: "Getting colours from a picture",
      steps: [
        "Add a photo, logo or screenshot.",
        "Set how many **Main colours** you want, from 3 to 12.",
        "Press the picture to add the colour of one spot.",
        "Press a colour to copy its code, or use **Copy all** at the bottom.",
      ],
      after: ["With a keyboard, move to the picture with Tab, use the arrow keys to move the marker, and press Enter to pick. Hold Shift to move faster."],
    },
    {
      heading: "Main colours and picked colours",
      paragraphs: [
        "A photo can hold hundreds of thousands of different colours. The page sorts similar ones into groups and shows the average of each group, with the largest group first. The percentage tells you how much of the picture is closest to that colour.",
        "Colours that cover less than about 0.3% are left out, because they're mostly blurred edges. Because it's an average, a main colour may not match any single pixel. That's usually what you want from a photo. For a logo, where the exact code matters, press the logo itself. The colour you pick is read from that one spot.",
        "Pick from a flat area, not from an edge. The pixels along an edge are a mix of the two colours beside them. If the logo is a JPG, colours can also vary slightly from pixel to pixel, so a PNG or SVG gives a more reliable answer.",
      ],
    },
    {
      heading: "HEX, RGB and HSL",
      paragraphs: ["These are three ways to write the same colour:"],
      list: [
        { title: "HEX,", body: "such as #1F4FD8, is the most common. Canva, Figma, Word and web code all accept it." },
        { title: "RGB,", body: "such as rgb(31, 79, 216), gives the amounts of red, green and blue from 0 to 255." },
        { title: "HSL,", body: "such as hsl(224, 75%, 48%), gives the hue, the strength and the lightness. It's the easiest to adjust by hand: change only the last number for a lighter or darker version." },
      ],
      after: ["Printers use a fourth system, CMYK, and bright screen colours can't always be printed. If you're having something printed, ask the print shop for a proof."],
    },
    {
      heading: "Turning a palette into a design",
      paragraphs: [
        "Six colours in equal amounts look noisy. A simple rule helps: use one quiet colour for most of the space, a second for larger shapes, and one strong colour for the few things people should notice, such as a button or a price.",
        "Photos often give you several similar browns or greys. Keep one of them and drop the rest. Then press a small, bright detail in the picture, such as a flower or a sign, for your strong colour.",
        "Most designs also need a near-white and a near-black for backgrounds and text. If your picture doesn't have them, add your own.",
      ],
    },
    {
      heading: "Can people read text on it?",
      paragraphs: [
        "Each colour shows whether black or white text is easier to read on it, with a contrast number. The number runs from 1, which is invisible, to 21, which is black on white. The WCAG accessibility rules ask for at least 4.5 for normal text and 3 for large text.",
        "One of black and white always reaches 4.5, so the number is mostly a guide to how comfortable the text will be. Below about 6, use larger or bolder letters. Many people read on a phone in bright sunlight, where weak contrast disappears first.",
      ],
    },
    {
      heading: "Using the colours elsewhere",
      list: [
        { title: "CSS variables", body: "go at the top of your style sheet. Then write var(--colour-1) wherever you need the colour." },
        { title: "Tailwind CSS 4 theme", body: "goes in your main CSS file, and gives you classes such as bg-palette-1." },
        { title: "JSON and Plain list", body: "are for scripts, spreadsheets and notes." },
        { title: "Swatch picture", body: "is a PNG with every colour, its HEX and its RGB code. Send it to a designer, or keep it next to your logo." },
      ],
      after: ["The colours you picked yourself are included, after the main ones. Give them clearer names in your own project, such as brand and accent, because numbers are hard to remember."],
    },
    {
      heading: "Picking from anywhere on the screen",
      paragraphs: ["In Chrome and Edge on a computer there's an extra button, **Pick from anywhere on screen**. It lets you take a colour from another window, a video or a website. Other browsers don't offer this to web pages, so the button isn't shown there. Take a screenshot and add it here instead."],
    },
    {
      heading: "Privacy",
      paragraphs: ["The picture is read in your browser and isn't uploaded. A colour can't be owned like a photo can, but a company's logo and its combination of colours may be protected. Take ideas from other brands, not their whole identity."],
    },
  ],
};
