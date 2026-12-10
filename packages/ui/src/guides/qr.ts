import type { Guide } from "./types";

// Checked against apps/qr/src/lib/qr.ts and components/QrApp.tsx.
export const guide: Guide = {
  intro:
    "QR Code Generator makes codes that open a link, join a Wi-Fi network, save a contact or start a WhatsApp chat when someone points a phone camera at them. This guide covers each code type, how to style a code without making it hard to scan, and how to get the size right before you print.",
  sections: [
    {
      heading: "The seven code types",
      paragraphs: ["Pick the type first. Each one fills in a standard format that phone cameras know how to act on."],
      list: [
        { title: "Link", body: "opens a web page. If you type an address without `https://`, the tool adds it, so the phone treats it as a link and not as plain text." },
        { title: "Text", body: "shows a short message on the phone. Any language works, including accented letters and non-Latin scripts." },
        { title: "Wi-Fi", body: "lets guests join a network without typing the password. Enter the network name exactly as it appears, the password, and the security type (WPA/WPA2/WPA3, WEP, or none for an open network). Tick the hidden-network box if the network doesn't broadcast its name." },
        { title: "Contact", body: "creates a digital business card (vCard) with name, phone, email, company, job title and website. Scanning it offers to save the contact." },
        { title: "WhatsApp", body: "opens a chat with your number, optionally with a message already typed. Include the country code, for example +234 for Nigeria. Spaces and the plus sign are removed for you." },
        { title: "Email", body: "opens a new email to your address, with an optional subject and message." },
        { title: "SMS", body: "opens a text message to a number, with optional message text." },
      ],
    },
    {
      heading: "Styling without breaking it",
      paragraphs: [
        "Open **Style** to change the colours, the pattern of the small squares (square, rounded or dots), the shape of the three corner markers (square, rounded or circle), and to add a logo. Most of this is safe. What breaks codes is usually one of the following:",
      ],
      list: [
        { title: "Contrast", body: "Phones need a clear difference between the code and its background. A dark code on a light background works best. The tool warns you when the contrast is low, and also when the code is lighter than its background, because many phones can't read inverted codes at all." },
        { title: "The quiet zone", body: "The blank border around the code helps the camera find where it starts. The tool includes one in every download. When you place the code in a design, don't crop that border or put text and patterns right up against the code." },
        { title: "Logo size", body: "A logo hides part of the code. The tool keeps it to a small square in the centre, adds a plain backing behind it, and switches error correction to Max automatically. Use a simple, high-contrast logo; a detailed photo shrinks to an unreadable blur." },
        { title: "Transparent backgrounds", body: "The transparent option is handy for designs, but only if whatever sits behind the code is plain and light." },
      ],
    },
    {
      heading: "Error correction, explained",
      paragraphs: [
        "QR codes store extra recovery data so they still scan when part of the code is dirty, torn or covered. The **Error correction** setting chooses how much: Low, Medium, High or Max. Under the QR standard these recover roughly 7%, 15%, 25% and 30% of the code.",
        "More recovery data means more squares, so the code gets denser and each square gets smaller. Medium is the default and suits screens and clean print. Choose High or Max for codes on stickers, packaging or posters outdoors. With a logo, Max is used automatically.",
        "Content length has the same effect. A short link makes a simple, open code that scans from further away. A long address with tracking parameters makes a dense one. If a link is very long, consider a shorter page address. If there's too much content for one code, the tool tells you.",
      ],
    },
    {
      heading: "PNG or SVG?",
      list: [
        { title: "PNG", body: "works everywhere: documents, slides, social posts and messages. Choose from 512, 1,024, 2,048 or 4,096 pixels square. 1,024 is plenty for screens and small prints; use 2,048 or more for large posters." },
        { title: "SVG", body: "is a vector file, so it stays perfectly sharp at any size. Designers and print shops usually prefer it, and it's the best choice for banners, signs and anything large." },
      ],
      after: ["You can also copy the encoded content itself, which is useful for checking exactly what the code contains."],
    },
    {
      heading: "How big to print it",
      paragraphs: [
        "There's no single correct size, because it depends on how far away people will be and how dense the code is. Two rules of thumb work well in practice:",
      ],
      list: [
        { title: "A sensible minimum:", body: "about 2 × 2 cm (just under an inch) for something held in the hand, such as a business card or a product label, with a short link." },
        { title: "Scale with distance:", body: "make the code roughly one tenth of the scanning distance. A code read from a metre away should be about 10 cm wide; one on a poster read from three metres should be about 30 cm." },
      ],
      after: ["Dense codes (long content, high error correction, or a logo) need to be bigger than these figures."],
    },
    {
      heading: "Test before you print",
      steps: [
        "Scan the code on screen with at least two different phones, ideally one iPhone and one Android, using the normal camera app.",
        "Check that it does the right thing: the link opens the right page, the Wi-Fi joins the network, the contact saves with the right details.",
        "Print one copy at the final size on the final material and scan it from the distance people will actually stand.",
        "Try it in the real lighting, such as a dim restaurant or a shop window with glare.",
      ],
      after: [
        "If you have a code image and want to see what's inside it, the [QR Code Scanner](/tools/qr-code-scanner/) reads it from a photo or screenshot. Everything here is generated in your browser, so Wi-Fi passwords and contact details never leave your device. For a strong Wi-Fi password to put in the code, try the [Password Generator](/tools/password-generator/).",
      ],
    },
  ],
};
