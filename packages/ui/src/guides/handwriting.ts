import type { Guide } from "./types";

// Checked against apps/handwriting/src/lib/layout.ts, lib/draw.ts and components/HandwritingApp.tsx.
export const guide: Guide = {
  intro: "This page writes your text on paper, one letter at a time. It's made for letters, notes, cards and classroom sheets. This guide explains the settings, and how to get pages that look natural and print well.",
  sections: [
    {
      heading: "From text to pages",
      steps: [
        "Type or paste your text. Until you do, you see a sample letter.",
        "Choose a **Handwriting**, an ink colour and a paper.",
        "Look at the preview. Use the arrows below it if there's more than one page.",
        "Press **Save PDF** for all pages in one file, or **Save picture** for an image."
      ],
      after: [
        "Your line breaks and empty lines are kept. Start a line with a few spaces to move it in, for example for a signature on the right. With more than one page, the pictures come together in a ZIP file."
      ]
    },
    {
      heading: "Choosing a handwriting",
      list: [
        { title: "Quick", body: "is a fast, friendly hand that suits notes." },
        { title: "Round", body: "is clear and easy to read, which helps with children's sheets. It has the most letters, too." },
        { title: "Neat", body: "looks like careful printing." },
        { title: "Slanted and Joined", body: "link the letters, like a formal letter." },
        { title: "Loose, Upright and Scribble", body: "are more casual, like notes for yourself." }
      ]
    },
    {
      heading: "Making it look natural",
      paragraphs: [
        "Real handwriting is never the same twice. **Untidiness** controls how far the letters lean, move and change size. At 0% every letter is identical, and at 100% the page looks written in a hurry. Something between 30% and 60% works for most pages.",
        "**Write it again** keeps all your settings but moves every letter in a new way. The file you save is exactly the page you see. In joined handwriting, whole words move instead of single letters, so the links don't break.",
        "Blue or black ink on lined paper looks the most ordinary. A very light ink is hard to read once it's printed. If you want a page to look like notes taken in class, try Quick or Loose with an untidiness of 60%. For a letter, Slanted at 30% looks calmer."
      ]
    },
    {
      heading: "Paper and size",
      paragraphs: [
        "The lines are 8 mm apart, like common writing paper. Squared paper has squares of 4 mm. You can take away the red margin line, and the text then starts further to the left.",
        "**Letter size** makes the writing larger or smaller between the same lines. Large letters may touch the line above.",
        "When you print, choose **Actual size** or 100% in the print window. **Fit to page** makes everything a little smaller. To print on real lined paper, choose **Plain** and do a test page first, because the lines won't match exactly. Hold the test page against a sheet of your paper in front of a window to see how far off it is."
      ]
    },
    {
      heading: "Accents and other alphabets",
      paragraphs: [
        "Most handwriting fonts were made for English. If a word has a letter that your choice doesn't include, such as ẹ, ọ or ṣ in Yoruba, or ị and ụ in Igbo, the whole word is written in the Round handwriting. That looks better than one odd letter in the middle. If your text has many of these words, choose **Round** for everything.",
        "The Hausa letters ɓ, ɗ, ƙ and ƴ aren't in any of the eight. Neither are Arabic, Chinese or emoji. They're drawn in a normal font from your device, and the page tells you which ones."
      ]
    },
    {
      heading: "Limits",
      paragraphs: [
        "One document can have up to 30 pages. If your text is longer, the page says so, and you can do the rest separately. There's no bold, no headings in another size, and no pictures or tables.",
        "The files hold pictures of the pages, at 200 dots per inch. That's sharp on paper, but you can't select or search the words. Keep your typed text if you want to change something later."
      ]
    },
    {
      heading: "Using it fairly",
      paragraphs: [
        "If a teacher or an examiner asks for handwritten work, they want to see your own writing, so don't hand these pages in as yours. The same goes for signatures and anything official. For your own signature, use the signature maker instead."
      ]
    },
    {
      heading: "Your text stays with you",
      paragraphs: [
        "The pages are drawn by your own browser. Your text isn't uploaded. It's saved on this device, so it's still there when you come back. Press **Clear the text** to remove it, especially on a shared computer."
      ]
    }
  ]
};
