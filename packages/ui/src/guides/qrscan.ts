import type { Guide } from "./types";

// Checked against apps/qrscan/src/components/QrScanTool.tsx.
export const guide: Guide = {
  intro:
    "QR Code Scanner reads QR codes with your camera or from an image file. It shows you what a code contains before anything happens, which makes it a safer way to check an unfamiliar code. This guide covers both ways of scanning, camera permissions, what to do when a code won't read, and how to judge a link before you open it.",
  sections: [
    {
      heading: "Two ways to scan",
      list: [
        { title: "Camera", body: "is the quickest for a code in front of you: on a poster, a menu, a parcel or another screen. Start the camera, hold the code steady inside the frame, and the result appears as soon as it's read. The back camera is used by default on phones, and you can switch to the front camera." },
        { title: "Image", body: "is for codes you already have as a picture: a screenshot of a payment code, a code in a PDF ticket, or a photo someone sent you. Drop the image onto the page or choose it, or simply paste a screenshot anywhere on the page with Ctrl+V (Cmd+V on a Mac). PNG, JPG and WebP all work." },
      ],
      after: [
        "Image mode is the answer to a common problem: you can't point your phone's camera at a code that's on your phone's own screen. Take a screenshot instead and scan that.",
      ],
    },
    {
      heading: "Camera permission prompts",
      paragraphs: [
        "The first time you start the camera, your browser asks whether this site may use it. Choose **Allow**. The video is analysed frame by frame inside your browser and never recorded or sent anywhere. The camera turns off when you switch to image mode or leave the page.",
        "If you pressed Block by mistake, the camera won't start and the tool shows the error. To fix it, open the site settings for the page (usually the icon to the left of the address bar), set Camera to Allow, and reload. On iPhone, also check that your browser has camera access in the phone's Settings app.",
        "Camera access only works on secure (https) pages and in browsers that support it. If your browser can't open the camera, use image mode instead: take a photo with your normal camera app and drop it in.",
      ],
    },
    {
      heading: "Reading the result",
      paragraphs: [
        "Each result is labelled by what it looks like: **Link**, **Email**, **Phone**, **Wi-Fi** or **Text**. The full content is always shown as plain text, and there's a Copy button. For links, email addresses and phone numbers there's also an **Open** button, which opens the link in a new tab or starts a new email or call.",
        "Wi-Fi codes are shown as text in a standard format, such as `WIFI:T:WPA;S:CafeGuest;P:coffee123;;`. The part after `S:` is the network name and the part after `P:` is the password. Copy the password and paste it into your Wi-Fi settings.",
        "Your last eight scans are listed under the result for as long as the page is open, so you can go back to an earlier code. They're cleared when you leave.",
      ],
    },
    {
      heading: "When a code won't scan",
      list: [
        { title: "Move back a little", body: "Phones can't focus very close up. Hold the phone 15–30 cm away so the whole code, including its blank border, fits inside the frame." },
        { title: "Fix the light", body: "Glare on glossy paper or a screen hides parts of the code. Tilt the code or the phone slightly, or move out of direct light. In dim places, add light." },
        { title: "Hold still", body: "Motion blur stops a code from reading. Rest your elbows or the code on something steady." },
        { title: "Crop the image", body: "In image mode, a small code in a large photo can be missed. Crop closer to the code and try again." },
        { title: "Inverted and coloured codes", body: "Light codes on dark backgrounds are tried both ways round, so they usually read. Very low contrast between the code and background may still fail." },
        { title: "Damaged or partly covered codes", body: "QR codes can lose a part and still work, but there's a limit. If a corner square is torn or covered, the code usually can't be read." },
        { title: "It's not a QR code", body: "The scanner reads QR codes only. Ordinary barcodes on products, and other square codes such as Data Matrix, won't be detected." },
      ],
    },
    {
      heading: "Checking a link before you open it",
      paragraphs: [
        "A QR code hides its destination, which makes it a popular trick for scammers. Fake codes are stuck over real ones on parking meters and posters, or sent in messages that claim a parcel is waiting or a payment failed. Because this tool shows the link and doesn't open it automatically, you get a moment to check it:",
      ],
      list: [
        { title: "Read the domain", body: "Look at the part just before the first single `/`. `https://pay.example.com/...` belongs to example.com; `https://example.com.pay-now.xyz/...` belongs to pay-now.xyz. Lookalike spellings and odd endings are warning signs." },
        { title: "Be wary of short links", body: "Link shorteners hide the real destination. If the code is supposed to come from a known company, the link should usually be on that company's own domain." },
        { title: "Never enter passwords or card details", body: "on a page you reached from a code in a public place or an unexpected message. Go to the company's website or app yourself instead." },
        { title: "Check physical codes", body: "If a code on a meter or sign is a sticker on top of another code, don't use it." },
      ],
    },
    {
      heading: "Privacy, and making your own",
      paragraphs: [
        "Scanning happens entirely in your browser, using the browser's built-in barcode reader where available and an open-source decoder otherwise. Camera frames and images aren't uploaded, and scan history isn't saved.",
        "To create a code for your own link, Wi-Fi network or WhatsApp number, use the [QR Code Generator](/tools/qr-code-generator/). If a code image comes in a format your device won't open, such as HEIC, convert it first with the [Image Converter](/tools/image-converter/).",
      ],
    },
  ],
};
