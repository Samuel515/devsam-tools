import type { Guide } from "./types";

// Checked against apps/signature/src/lib/signature.ts and components/SignatureMaker.tsx.
// Menu steps from support.google.com/mail/answer/8395 and Microsoft's "How to add and change an email signature in Outlook".
export const guide: Guide = {
  intro:
    "Email Signature Generator builds a signature you paste into Gmail or Outlook once, and it then appears on every message you send. This guide covers installing it, adding a logo, choosing a layout, and fixing the problems people run into most.",
  sections: [
    {
      heading: "Adding it to Gmail",
      steps: [
        "Press **Copy signature** on this page.",
        "Open Gmail on a computer. Click the gear for Settings, then **See all settings**.",
        "On the General tab, find Signature and press **Create new**. Give it a name.",
        "Click in the box beside the name and paste.",
        "Under Signature defaults, choose it for new emails and for replies.",
        "Scroll to the bottom and press **Save Changes**. This is the step people miss.",
      ],
      after: ["Send yourself a test message and tap each link. Gmail's phone app has its own signature setting, so check there too if you send most of your email from a phone."],
    },
    {
      heading: "Adding it to Outlook",
      paragraphs: ["There are two versions of Outlook on Windows. If you see a File menu at the top, you have classic Outlook. If you don't, you have new Outlook, which works like Outlook on the web."],
      list: [
        { title: "New Outlook and the web", body: "keep signatures under Settings, then Accounts, then Signatures. Add one, paste into the editing box, choose when to use it, and save. If you have several accounts, pick the right one first." },
        { title: "Classic Outlook", body: "opens them from a new message: on the Message menu, choose Signature, then Signatures. Press New, name it, paste, set it as the default, and press OK. It won't appear in the message you already have open, only in the next one." },
      ],
    },
    {
      heading: "Logos: why a web address is needed",
      paragraphs: [
        "A signature is a small piece of web page code. It doesn't contain your logo, only the address where the logo can be found, and the reader's email app fetches it from there. So the picture has to be online, at an address that starts with https:// and that anyone can open.",
        "If your business has a website, open it, right-click the logo and copy the image address. Paste that into **Logo web address** and set the width. Between 70 and 150 pixels suits most logos.",
        "If your logo isn't online, leave the field empty. Paste the signature first, then use the insert image button in Gmail's or Outlook's own signature editor. Shrink a large file beforehand with the [Image Resizer](/image-resizer/), because images count towards Gmail's size limit.",
        "Many email apps hide pictures until the reader allows them. That's why your name and contact details are always real text, never part of an image.",
      ],
    },
    {
      heading: "Choosing a layout",
      list: [
        { title: "Bar", body: "has a coloured line down the left with everything beside it. It works with or without a logo, so it's a safe first choice." },
        { title: "Side", body: "puts the logo on the left and your details on the right, with a thin line between them. Use it with a square or round logo." },
        { title: "Stacked", body: "places the logo under your details, which suits wide logos and narrow phone screens." },
        { title: "Compact", body: "keeps your details to a few short lines. It's a good choice for replies, where a full signature gets repetitive." },
      ],
      after: [
        "The four fonts are ones that most computers already have. A signature can't bring its own font reliably, so an unusual one would be swapped for something else on the reader's screen.",
        "Pick a colour dark enough to read on white, because it's used for your name and links.",
      ],
    },
    {
      heading: "Links and WhatsApp",
      paragraphs: [
        "Your phone number, email address and website turn into links. For Instagram and X you can type only your username, and the address is filled in. For LinkedIn, paste the address of your profile.",
        "The WhatsApp link opens a chat with you, so the number has to include the country code. A Nigerian number that starts 0803 becomes +234 803. The page tells you if the code is missing, because the link wouldn't work without it.",
        "Social links are shown as words, not icons. Icons are pictures that would need to be hosted somewhere, and they vanish when pictures are blocked.",
      ],
    },
    {
      heading: "If something looks wrong",
      list: [
        { title: "Only plain text appears", body: "when the box is set to plain text, or when you pasted without formatting. Paste again with Ctrl+V, or Cmd+V on a Mac, not the option that pastes as plain text." },
        { title: "Gmail reports it's too long", body: "when the total passes 10,000 characters, including hidden code from an older signature. Clear the box completely, then paste again." },
        { title: "The logo shows as an empty box", body: "when its address isn't public. Open the address in a private browser window. If you can't see it there, nobody else can." },
        { title: "Colours change", body: "for some readers in dark mode. Email apps do this on their side, and a signature can't prevent it." },
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The signature is built in your browser and your details are saved only there. If you add a logo address, your browser loads that picture to show the preview. Nothing is added to your signature: no advert, no link back to this site and no tracking. For printed contact details to match, try the [Business Card Maker](/business-card-maker/).",
      ],
    },
  ],
};
