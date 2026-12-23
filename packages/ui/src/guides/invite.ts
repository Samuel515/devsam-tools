import type { Guide } from "./types";

// Checked against apps/invite/src/lib/invite.ts, lib/draw.ts and components/InviteMaker.tsx.
export const guide: Guide = {
  intro: "An invitation has two jobs: to make people want to come, and to get them to the right place at the right time. The page takes care of the look. This guide helps with the wording, the sizes and the printing.",
  sections: [
    {
      heading: "Making one",
      steps: [
        "Choose the occasion. The preview shows a sample for it.",
        "Type your own details, or press **Start from the sample** and change it.",
        "Pick a design and a set of colours.",
        "Choose the size, then press **Save picture** or **Save PDF**."
      ],
      after: [
        "While you haven't typed anything, a new occasion also changes the design. Once you start, the design stays until you change it yourself. Leave any field empty and its line disappears. The rest moves together to fill the space."
      ]
    },
    {
      heading: "Writing the words",
      list: [
        { title: "First line", body: "says who invites. For a wedding, that may be the parents or both families." },
        { title: "Names or title", body: "is the largest text. Keep it short, because fewer words can be written larger." },
        { title: "What it's for", body: "completes the sentence, such as: invite you to celebrate their wedding." },
        { title: "Date and time", body: "should include the day of the week. If guests must be seated early, say so." },
        { title: "Place", body: "can have two lines, for example one for the ceremony and one for the reception." },
        { title: "Dress code or note", body: "is a good place for colours, gifts, parking or children." },
        { title: "How to reply", body: "needs a name, a number and a last day." }
      ],
      after: [
        "Press Enter in the larger boxes to start a new line where you want it."
      ]
    },
    {
      heading: "When the letters get small",
      paragraphs: [
        "Everything has to fit inside the design. If you write a lot, or a name is very long, all the words become smaller together, and nothing is cut off. The page tells you when they've become too small to read easily.",
        "If that happens, move the details that don't help people arrive. A gift list, a programme or directions can go in the message you send with the picture."
      ]
    },
    {
      heading: "Choosing a design",
      paragraphs: [
        "**Gold frame**, **Flowers** and **Leaves** suit weddings and naming ceremonies. **Arch** and **Evening** are more formal. **Balloons** and **Confetti** are for birthdays and parties, and **Bold pattern** works for community and cultural events.",
        "Every design works with every set of colours. The dark ones look rich on a screen, but use a lot of ink. For home printing, a light background is cheaper and dries faster."
      ]
    },
    {
      heading: "Which size to use",
      list: [
        { title: "WhatsApp picture", body: "is a little taller than wide, so it's large in a chat and also works on Instagram and Facebook." },
        { title: "Status or story", body: "fills a phone screen from top to bottom." },
        { title: "Print, 5 × 7 inches", body: "is a common card size and fits envelopes sold for it." },
        { title: "Print, A5", body: "is half an A4 sheet, so you can print two and cut." }
      ],
      after: [
        "You can change the size at any time and save again. The words are placed anew for each shape."
      ]
    },
    {
      heading: "Sending it",
      paragraphs: [
        "On WhatsApp, send the picture and write the date and place again in the message. People can then search for it, and a screen reader can read it aloud. WhatsApp makes photos smaller, so send it as a document if you want full quality. A link to the map is worth adding, because a link inside a picture can't be pressed."
      ]
    },
    {
      heading: "Printing it",
      paragraphs: [
        "Choose one of the print sizes and save the PDF. Print one copy first and check the spelling, the date and the number on paper. Ask another person to read it, too.",
        "Many home printers leave a white border, so the background may not reach the edge. A print shop can cut it off. The PDF has no extra colour around the page for cutting, so mention that when you order. Ask for a test print as well. Colours on paper are usually a little darker than on a phone."
      ]
    },
    {
      heading: "Letters and privacy",
      paragraphs: [
        "Yoruba, Igbo and Hausa letters are included. If the font of a design doesn't have a letter, the whole line uses one that does. Emoji and scripts such as Arabic are drawn with your device's own font, and may look different on another device before you save.",
        "The invitation is made in your browser and saved there. Names, addresses and phone numbers aren't uploaded. Remember that a picture is easily passed on, so leave out anything that only your guests should know."
      ]
    }
  ]
};
