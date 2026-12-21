import type { Guide } from "./types";

// Checked against apps/letterhead/src/lib/{letterhead,docx}.ts and components/LetterheadMaker.tsx.
export const guide: Guide = {
  intro:
    "Letterhead Maker puts your company name, logo and contact details at the top of a page, ready for letters, quotes and official documents. You can download it as a Word file to type in, or as a PDF to print. This guide explains which to use, what to include and how to get a clean result.",
  sections: [
    {
      heading: "Word or PDF?",
      list: [
        { title: "Word file", body: "is for writing letters again and again. Open it, type, and save each letter under its own name. It's made for Microsoft Word. Other apps that open Word files, such as Google Docs, may move parts of the design, so check the page there first." },
        { title: "PDF", body: "is for printing blank headed paper, or for sending a finished letter that shouldn't change." },
      ],
      after: [
        "In the Word file, the design sits in the page header and footer. That keeps it in place while you type, and it repeats by itself when a letter runs to a second page. To change something in it, double-click the top of the page.",
        "Before you write your first letter, save a clean copy of the Word file somewhere safe. Start every new letter from that copy.",
      ],
    },
    {
      heading: "What to put on it",
      list: [
        { title: "Company name and logo", body: "come first. If your logo already includes the name, you can leave the company field empty." },
        { title: "Contact details", body: "should be ones that someone will answer: an address, a phone number, an email and a website." },
        { title: "Tagline", body: "is optional. Leave it out if it doesn't explain what you do." },
        { title: "Footer", body: "is the place for small print, such as your registered name and registration number." },
      ],
      after: [
        "Many countries have rules about what registered companies must show on business letters, such as the registered name, the registration number or the directors' names. The rules depend on where you're registered and what kind of company it is, so check with your company registry or your lawyer. This page doesn't check it for you.",
      ],
    },
    {
      heading: "The four layouts",
      list: [
        { title: "Left", body: "puts the logo first with your name beside it, and all contact details on one line. It suits most logos." },
        { title: "Centred", body: "stacks everything in the middle. It looks formal and works well with a round or square logo." },
        { title: "Split", body: "has your name on the left and contact details on the right, one under another. Choose it when you have a long address." },
        { title: "Band", body: "places everything on a strip of your colour. Text switches to black or white by itself so it stays readable, and your logo gets a white box in the PDF." },
      ],
      after: ["Band uses more ink than the others. Most office printers also leave a thin white edge around it, because they can't print right to the edge of the paper."],
    },
    {
      heading: "Writing the letter here",
      paragraphs: [
        "You can type the letter on this page too. Open **Letter**, write it, and both downloads will include it. Leave that box empty for a blank letterhead.",
        "Press Enter for a new line and leave a blank line between paragraphs. Put two asterisks on each side of words to make them bold, which is handy for a subject line. Long letters carry on to more pages, and each page has your letterhead.",
      ],
      steps: [
        "Start with the date.",
        "Add the name and address of the person you're writing to.",
        "Write the greeting, then a bold subject line.",
        "Say why you're writing in the first sentence.",
        "Close, leave three blank lines for your signature, then add your name and role.",
      ],
    },
    {
      heading: "Logos and fonts",
      paragraphs: [
        "Use a large, clear logo. A PNG with a see-through background looks best, above all on the Band layout in Word. If yours has a box around it, the [Background Remover](/background-remover/) can take it off.",
        "There are three font styles. The PDF carries its own fonts, so it looks the same everywhere. The Word file uses Calibri, Arial or Georgia, because those come with Word and other people are likely to have them. That's why the two files don't match exactly.",
        "The PDF fonts include the letters and tone marks used in Yoruba, Igbo and Hausa names, such as ẹ, ọ, ṣ and ɓ.",
      ],
    },
    {
      heading: "Printing headed paper",
      steps: [
        "Choose A4, or Letter for the US and Canada, before you download.",
        "Print one page and measure the margins.",
        "Set the scale to **100%** or **Actual size** in the print window.",
        "Check the small footer text is easy to read.",
        "For a large run, send the PDF to a print shop and ask for a proof.",
      ],
      after: ["The PDF uses screen colours (RGB) and has no bleed. Bleed is extra colour around the edge that a print shop cuts off. It only matters for the Band layout, so tell the shop if you choose that one."],
    },
    {
      heading: "Keeping it safe",
      paragraphs: [
        "A letterhead makes a document look official, so be careful who has the Word file. Send finished letters as PDFs. Only make letterheads for a company you own or work for.",
        "Everything is made in your browser. Your details, logo and letter are saved there and aren't sent anywhere. Press **Clear details** on a shared computer. To match your emails and cards, use the [Email Signature Generator](/email-signature-generator/) and the [Business Card Maker](/business-card-maker/) with the same colour.",
      ],
    },
  ],
};
