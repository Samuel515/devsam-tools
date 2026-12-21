import type { Guide } from "./types";

// For the barcode page of the QR Code Generator. Checked against apps/qr/src/lib/barcode.ts and components/BarcodeMaker.tsx.
// Sizes and margins from GS1 UK and GS1 Sweden (gs1uk.org/knowledge-hub, gs1.se size guide).
export const guide: Guide = {
  intro:
    "This page makes barcodes for product packs, shelves and stock labels. The picture is the easy part. Choosing the right type, using a number you're allowed to use, and printing it at the right size decide whether it scans at the till. This guide covers all three.",
  sections: [
    {
      heading: "Which type do you need?",
      list: [
        { title: "EAN-13", body: "is the barcode on most retail products around the world. It holds 13 digits." },
        { title: "UPC-A", body: "is the 12-digit version used in the US and Canada." },
        { title: "EAN-8", body: "holds 8 digits and is meant for packs that are too small for EAN-13." },
        { title: "Code 128", body: "holds letters, digits and symbols. Use it for things that stay inside your business, such as stock codes, parts, shelves and parcels." },
      ],
      after: ["If the product will be sold in a supermarket or another shop that isn't yours, you need EAN-13 or UPC-A. If only your own scanner will read it, Code 128 is simpler."],
    },
    {
      heading: "Where product numbers come from",
      paragraphs: [
        "**You can't make up an EAN or UPC number.** The numbers are managed by GS1, an organisation with an office for most countries. You register with your national GS1 office, pay a fee and receive numbers that belong to your company. GS1 Nigeria is the office for Nigeria.",
        "An invented number can already belong to another product. A shop's system would then show the wrong item and price, and retailers can refuse your stock. This page draws whatever valid number you type. It can't tell whether the number is yours.",
        "Code 128 is different. For labels inside your own shop or store room, use any code you like, as long as each item has its own.",
      ],
    },
    {
      heading: "The last digit",
      paragraphs: [
        "The final digit of an EAN or UPC number is a check digit. It's calculated from the others, and scanners use it to catch mistakes.",
        "If you type the number without it, the page works it out and adds it. If you type the full number and the last digit is wrong, the page tells you what it should be. Don't just change it. A wrong check digit usually means that another digit was mistyped, so compare the whole number with your GS1 record.",
      ],
    },
    {
      heading: "Size and white space",
      paragraphs: [
        "At 100%, an EAN-13 barcode is about 37 mm wide, including its margins, and its shorter bars are about 23 mm tall. The standard allows 80% to 200% of that for shop tills, and the slider keeps to that range. Choose 100% if you have the space.",
        "The white space at each side is part of the barcode, and scanners need it to find where the bars start. It's built into every download. Don't crop it, and don't let text or a coloured background run into it.",
        "You can shorten the bars with **Bar height** to fit a small label. Shorter bars are harder to scan from an angle, so only do that when you have to.",
      ],
    },
    {
      heading: "PNG or SVG?",
      list: [
        { title: "SVG", body: "stays sharp at any size and is set to the exact printed width in millimetres. Send this to designers and print shops." },
        { title: "PNG", body: "works in Word, Excel and label apps. Choose **Print** or **Large print** for labels. If you resize it in another app, keep its shape and don't stretch it." },
      ],
      after: ["Every bar in the PNG is a whole number of pixels wide, so the edges stay crisp. Making it slightly smaller in another app can blur them. It's better to change the size here and download again."],
    },
    {
      heading: "Many barcodes at once",
      paragraphs: [
        "Put each number or code on its own line, up to 200. The first six appear in the preview, and the download is a ZIP with one file each, named after its number. If a line has a mistake, the message gives the line number.",
        "To make a series of stock codes, build the list in a spreadsheet, then copy the column and paste it here.",
      ],
    },
    {
      heading: "Printing and testing",
      steps: [
        "Keep the bars black on white. Scanners use red light, so red, orange or brown bars can disappear, and dark backgrounds don't work.",
        "Print at 100% scale, with the printer's Fit to page option turned off.",
        "Put the label on a flat part of the pack, away from folds, seams and tight curves.",
        "Scan a printed copy with a phone app and, if you can, with a shop scanner.",
        "Check the number that comes up, digit by digit, before you print the full run.",
      ],
      after: [
        "Shiny plastic, wrinkled film and a printer that's low on ink cause most failed scans. If yours won't read, print it larger before you change anything else.",
        "Barcodes are made in your browser, and the numbers you type aren't sent or saved. For a code that opens a website or saves a contact, use the [QR Code Generator](/qr-code-generator/).",
      ],
    },
  ],
};
