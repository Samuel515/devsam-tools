import type { Guide } from "./types";

// For the WhatsApp link page of the QR Code Generator. Checked against apps/qr/src/lib/whatsapp.ts and components/WhatsAppLink.tsx.
// Link format from WhatsApp's help page "How to use click to chat" (faq.whatsapp.com).
export const guide: Guide = {
  intro: "A WhatsApp link opens a chat with you in one press. It's a normal web address, so it works anywhere a link does. Most links that don't work have the same problem: the number is written the wrong way. This guide explains how the link is built, how to write a message that helps, and what can go wrong.",
  sections: [
    {
      heading: "Making a link",
      steps: [
        "Keep **Chat with a number** selected, and choose the country of your number.",
        "Type the number as you'd write it at home, such as 0801 234 5678. It appears below with its country code.",
        "Add a message if you like. It will be typed in for the person who opens the link.",
        "Press **Test it** to see the chat open.",
        "Press **Copy link**, and paste it where you need it."
      ]
    },
    {
      heading: "How the link is built",
      paragraphs: [
        "WhatsApp calls this click to chat. The address starts with `https://wa.me/`, followed by the full number with its country code. The number has no plus sign, spaces, brackets or dashes. A message comes after `?text=`, with spaces and special letters written as codes.",
        "For a Nigerian number, 0801 234 5678 becomes `https://wa.me/2348012345678`. The first 0 is only for calls inside the country, so it goes away."
      ]
    },
    {
      heading: "Why the country matters",
      paragraphs: [
        "Leaving out the first 0 is right in most countries, but not in all of them. Numbers in Ivory Coast and the Republic of the Congo keep it. Russians dial 8 first, and Argentina has a 15 that disappears and a 9 that is added. The page knows these rules, which is why it asks for the country.",
        "If you type a number that already starts with a plus or with 00, its own country code is used, and the country in the list doesn't matter.",
        "The page also checks the length. When a digit is missing, you'll see a warning and no link. When the length is fine but no phone company there uses such numbers, you get the link with a note to check the digits. It can't tell if the number is really yours, or if it has a WhatsApp account."
      ]
    },
    {
      heading: "Writing the message",
      paragraphs: [
        "The person can change the message before sending it, so write it from their side. A good one tells you what they want before you've answered."
      ],
      list: [
        { title: "For a shop:", body: "\"Hi, I'd like to order: \" leaves room for them to finish it." },
        { title: "For one product:", body: "\"Is the blue bag from Instagram still available?\" tells you which post they saw." },
        { title: "For bookings:", body: "\"I'd like to book a haircut. Name: Day: Time:\" saves a few questions." }
      ],
      after: [
        "New lines and emoji are kept. WhatsApp shows words between *stars* in bold and words between _underscores_ in italics. The message can have up to 1,000 characters, but one or two lines work best."
      ]
    },
    {
      heading: "A message without a number",
      paragraphs: [
        "**Message to share** makes a link with no number in it. Whoever opens it sees their own chats and chooses where to send your text. Use it for \"tell a friend\" links, event invitations and appeals. Put the web address you want to spread inside the message."
      ]
    },
    {
      heading: "The QR code and the button",
      list: [
        { title: "The QR code", body: "holds the same link. Save it as a PNG for screens or as an SVG for printing. A long message makes a dense code that's harder to scan, so keep it short for print. If the message is too long for any code, the page tells you." },
        { title: "The button", body: "is a line of HTML for your own website. Change the text on it, press **Copy HTML** and paste it into the page. It needs no script, and doesn't slow the page down." }
      ],
      after: [
        "To add colours or a logo, use the [QR Code Generator](/qr-code-generator/) and choose WhatsApp."
      ]
    },
    {
      heading: "On a computer",
      paragraphs: [
        "On a phone, the link opens the app. On a computer, it opens a page that offers WhatsApp's desktop app or WhatsApp Web. The visitor needs WhatsApp on their side too, so give a phone number or an email address as well."
      ]
    },
    {
      heading: "Before you share it",
      paragraphs: [
        "Your number is part of the link, so anyone who sees the link can read it. On a public page, expect some unwanted messages. Many businesses use a separate number for this reason.",
        "If you change your number, the old link stops reaching you. A printed code can't be changed, so test it before you print a hundred copies.",
        "This page makes the link inside your browser. Your number and message aren't saved or sent to us. WhatsApp sees them only when someone opens the link."
      ]
    }
  ]
};
