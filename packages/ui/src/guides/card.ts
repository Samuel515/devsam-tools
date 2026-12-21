import type { Guide } from "./types";

// Checked against apps/card/src/lib/card.ts and components/CardMaker.tsx.
// Sizes and bleed from jukeboxprint.com, instantprint.co.uk and moo.com.
export const guide: Guide = {
  intro:
    "Business Card Maker turns your details into a card you can send to a print shop or print yourself. This guide explains what to put on the card, how to pick a size and design, what bleed means, and how to print at home without the cards coming out the wrong size.",
  sections: [
    {
      heading: "What to put on the card",
      paragraphs: [
        "A card has room for a handful of facts. Your name, what you do and one or two ways to reach you matter most. Everything you add after that makes the rest smaller.",
        "All details are optional except that a card needs either a name or a company. Parts you leave empty take up no space.",
      ],
      list: [
        { title: "Phone", body: "is easiest to use in full international form, such as +234 800 000 0000, if you meet people from other countries." },
        { title: "Address", body: "is worth including only if customers visit you." },
        { title: "Tagline", body: "helps when your company name doesn't say what you do. Keep it to a few words." },
      ],
      after: ["Long text shrinks to fit. If anything drops below 6 points, a note appears under the preview, because print that small is hard to read. Shorten a detail or try another design."],
    },
    {
      heading: "Choosing a size and design",
      paragraphs: [
        "There are two sizes. Cards of 85 × 55 mm are common in the UK and much of Europe. Cards of 3.5 × 2 inches, about 89 × 51 mm, are standard in the US and Canada. Choose the one your print shop offers, since a file in the wrong size has to be trimmed or stretched.",
        "**Classic** and **Panel** suit most businesses. **Centred** works well with a round or tall logo. **Solid** and **Band** use a lot of colour, so they look best from a print shop and use plenty of ink at home. **Minimal** leaves the most white space.",
        "Text on a coloured area switches between black and white by itself, whichever is easier to read. On a coloured area your logo gets a white box behind it, so a dark logo doesn't disappear.",
      ],
    },
    {
      heading: "Sending it to a print shop",
      steps: [
        "Ask the shop which card size, bleed and colour format they want.",
        "Check every detail in the preview. Read the phone number aloud, digit by digit.",
        "Press **PDF for a print shop**.",
        "Send the file, and ask for a proof before the full run.",
      ],
      after: [
        "Bleed is extra colour around the outside of the card. Cutting is never perfectly exact, so without it a thin white line could show along the edge. The file adds 3 mm on every side for the metric size and an eighth of an inch for the US size. Both are common, but shops differ, so check yours.",
        "The PDF also records where the card should be cut, and all text stays 5 mm inside that line. It looks bigger than the preview because of the bleed. That's expected.",
        "Colours are saved as RGB, the format screens use. Printers use inks, and the shop converts one to the other. Bright blues, greens and oranges can come out duller.",
      ],
    },
    {
      heading: "Printing at home",
      steps: [
        "Press **Sheet of 10** to get ten cards on one page.",
        "Load thick paper. Check your printer's manual for the heaviest it can take.",
        "Print one test page on plain paper at **100%** or **Actual size**. Don't use Fit to page.",
        "Measure a card with a ruler. If it's right, print on the thick paper.",
        "Cut along the marks around the outside, using a ruler and a sharp blade.",
      ],
      after: [
        "If the card has a back, the file has two pages. Print on both sides and flip on the long edge. Printers often shift the second side by a millimetre or so, which is why a plain back is more forgiving than a detailed one.",
        "Metric cards are always laid out on A4. The US size can go on A4 or Letter. The sheet isn't matched to any brand of ready-cut card paper, so use plain sheets.",
      ],
    },
    {
      heading: "Adding a QR code",
      paragraphs: [
        "Under **Back of the card**, choose QR code. It can save your contact details to the phone that scans it, or open your website.",
        "The contact version contains your name, role, company, phone, email and website. Your address and logo aren't included. Everything sits inside the code itself, so it works without this site and never expires.",
        "Always scan the printed test page with a phone before you order hundreds. If you want a code in another style or for something else, such as Wi-Fi, use the [QR Code Generator](/qr-code-generator/).",
      ],
    },
    {
      heading: "Logos that print well",
      paragraphs: [
        "Use the largest version of your logo you have. A small picture saved from a website may look fine on screen and blurry on paper. Large files are reduced to a size that stays sharp on a card.",
        "If your logo has a white or coloured box around it, the [Background Remover](/background-remover/) can take it off first.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The card is drawn in your browser. Your details and logo are saved there so you can come back to them, and they aren't sent anywhere. Press **Clear details** when you're done on a shared computer. For matching details in your emails, try the [Email Signature Generator](/email-signature-generator/).",
      ],
    },
  ],
};
