import type { Guide } from "./types";

// Checked against apps/receipt/src/lib/receipt.ts, render.ts and components/ReceiptMaker.tsx.
export const guide: Guide = {
  intro:
    "Receipt Maker is for small sellers who need to give a customer proof of payment without buying a receipt booklet or an accounting app. This guide explains how the totals are worked out, how to handle deposits and discounts, which layout to use, and how to keep your own records.",
  sections: [
    {
      heading: "Setting up your business once",
      paragraphs: [
        "Type your business name, phone number and address, and add a logo if you have one. These stay in your browser, so the next receipt starts with them filled in. The address box also takes an email address or a social media handle, which is useful if customers find you online.",
        "Any common image works as a logo. It's reduced to at most 600 pixels on its longest side, which is sharp enough for print. If your logo sits on a white box, the [Background Remover](/background-remover/) has a mode for logos that clears it.",
      ],
    },
    {
      heading: "How the total is worked out",
      paragraphs: ["The receipt follows the same order every time:"],
      steps: [
        "Each item's quantity is multiplied by its price. Quantities can have decimals, such as 3.5 yards or 0.75 kg.",
        "The items are added to give the subtotal.",
        "The discount is taken off, either as an amount or as a percentage of the subtotal.",
        "Tax is added to what's left, at the rate you enter.",
        "Delivery is added last, with no tax on it.",
      ],
      after: [
        "For example, two fabrics at ₦12,500 and one at ₦28,000 come to ₦53,000. With 10% off that's ₦47,700. Add ₦2,000 for delivery and the customer pays ₦49,700.",
        "Amounts are calculated in whole kobo, cents or pence, not in decimals, because computers can lose a fraction when they add decimals. Each line is rounded once, with halves rounded up. CFA francs have no smaller unit, so they're rounded to whole francs.",
        "If something isn't a number, the receipt says which item to fix and holds back the download until it's right. A discount larger than the items is flagged too.",
      ],
    },
    {
      heading: "Deposits, balances and change",
      paragraphs: [
        "Leave **Amount paid** empty when the customer has paid in full. If they paid a deposit, enter it, and the receipt adds a **Balance due** line. If they gave you more than the total in cash, it shows the change.",
        "When they pay the rest later, make a second receipt with its own number for that payment, and mention the first receipt number in the note. Two clear receipts are easier to follow than one that has been edited.",
      ],
    },
    {
      heading: "Choosing a layout",
      list: [
        { title: "Classic", body: "is a white page with your name in colour. It uses the least ink, so it's the one to print." },
        { title: "Bold", body: "puts your name on a coloured band. It looks best on a screen." },
        { title: "Slip", body: "is a narrow 80 mm strip, like a till receipt. It grows to fit the number of items, and it fills a phone screen nicely in a chat." },
      ],
      after: [
        "Classic and Bold come in A5, which is half a sheet of A4, or full A4. Long lists carry on to another page with the column headings repeated. For the slip, print at actual size and turn off any fit-to-page setting.",
      ],
    },
    {
      heading: "Sending it on WhatsApp",
      paragraphs: [
        "On most phones a **Share** button appears. It opens your phone's share menu with the receipt as an image, and you pick WhatsApp and the customer. If you don't see the button, press **Image**, then attach the saved picture as usual.",
        "Send the PDF instead if the customer needs it for work or for an expense claim. In WhatsApp, attach it as a document. Text in the PDF stays sharp at any size and can be searched and copied.",
      ],
    },
    {
      heading: "Keeping your own records",
      paragraphs: [
        "This page holds one receipt at a time. **Next receipt** clears the customer, items, discount and delivery, sets today's date and raises the number by one, so 007 becomes 008 and INV-99 becomes INV-100. The tax rate, note and payment method stay as they were.",
        "Because older receipts aren't kept here, save each PDF in a folder for that month. The file name includes your business name and the receipt number, so they sort in order. Clearing your browser data removes your saved details, and a different phone or browser starts empty.",
        "To check your sales against your bank account, the [Bank Statement Converter](/bank-statement-converter/) turns a PDF statement into a spreadsheet you can compare with your receipts.",
      ],
    },
    {
      heading: "What this receipt is not",
      paragraphs: [
        "It's a plain record of a sale between you and your customer. It isn't a tax invoice, and it isn't registered with any authority. Only charge VAT or another tax if your business is registered to collect it, and check with your tax office or accountant what your invoices must show.",
        "Use it only for real sales by your own business. A receipt for something that wasn't sold, or in another company's name, is fraud.",
      ],
    },
  ],
};
