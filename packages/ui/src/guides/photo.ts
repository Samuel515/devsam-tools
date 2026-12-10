import type { Guide } from "./types";

// Checked against apps/photo/src/lib/{inspect,container,strip,credentials}.ts and components/PhotoInspector.tsx.
export const guide: Guide = {
  intro:
    "Photo Inspector reads the hidden information stored inside a photo, explains in plain language what it reveals, and can remove it before you share the picture. This guide covers what that information is, the privacy risks it carries, how to read the report, and how to clean a photo properly.",
  sections: [
    {
      heading: "What photo metadata is",
      paragraphs: [
        "Besides the picture itself, an image file carries text about the picture, known as **metadata**. Most of it is written automatically by the camera or phone, and more is added by every app that edits or saves the file. It comes in several standard formats you may see in the report:",
      ],
      list: [
        { title: "EXIF", body: "is written by cameras and phones: the date and time, camera make and model, lens, exposure settings, which way up the photo was taken, and often the GPS location." },
        { title: "XMP and IPTC", body: "are used by editing apps, photo agencies and AI tools for captions, credits, copyright, edit history and labels such as \"made with AI\"." },
        { title: "Content Credentials (C2PA)", body: "are a newer, signed record of how an image was made and edited, added by some cameras, Adobe apps and AI image generators." },
      ],
    },
    {
      heading: "Why location and device details matter",
      paragraphs: [
        "The biggest risk is the **GPS position**. Phones with location turned on for the camera store the exact spot a photo was taken, often accurate to a few metres, along with altitude and the direction the camera was facing. A photo taken at home and sent as an original file can reveal your address. Several photos together can reveal your routine: home, school, workplace, gym.",
        "Other details are quieter but still personal. The exact date and time show when you were somewhere. Some cameras store a serial number, which can link photos to the same device, and some store the owner's name in every picture.",
        "Many social networks and messaging apps remove most metadata when you post, but you can't rely on that for everything. Photos sent as files or documents, shared through email or cloud storage, uploaded to some websites, or posted on forums and marketplaces often keep it all.",
      ],
    },
    {
      heading: "Reading the report",
      paragraphs: [
        "Drop one or more photos. JPG, PNG, WebP, HEIC and several other formats are supported. Each photo gets a summary of the key facts (when it was taken, the camera, and whether a location is stored), followed by **clues**: plain-language findings, each tagged by type and by how much weight it deserves.",
      ],
      list: [
        { title: "Location", body: "If GPS data is present, it's shown with coordinates, altitude and direction. The map is only loaded, from OpenStreetMap, when you ask for it." },
        { title: "Shared or downloaded", body: "File names and sizes typical of WhatsApp, Telegram and Facebook, Meta's download marker, missing camera details and heavy compression all suggest a copy that has passed through an app." },
        { title: "Edited", body: "The name of the app that last saved it, an Adobe edit history, a save date later than the capture date, or an embedded preview whose shape doesn't match the photo (a sign of cropping)." },
        { title: "AI labels", body: "IPTC \"made by generative AI\" labels, AI credit lines, Content Credentials, and the prompt and settings that Stable Diffusion tools write into PNG files." },
        { title: "Screenshots:", body: "iPhone screenshot markers, screenshot file names, and phone-screen-shaped PNGs." },
      ],
      after: [
        "Everything the file contains is also listed in full under **All metadata** if you want the raw values.",
      ],
    },
    {
      heading: "What the clues can't tell you",
      paragraphs: [
        "Metadata is easy to remove and, with the right software, easy to fake. Treat it as evidence, not proof. A present AI label is strong evidence that an AI tool made or edited the image. A missing label proves nothing, because screenshots, re-saves and most social apps strip labels away. A file name can be renamed in seconds.",
        "To trace where a photo really came from, use reverse image search. The tool links to several engines, including TinEye, Bing and Yandex. Finding older copies of the same picture is usually the best way to discover its original source and context.",
      ],
    },
    {
      heading: "Removing metadata",
      paragraphs: ["Under **Remove metadata**, choose what to take out:"],
      list: [
        { title: "Everything", body: "removes location, camera details, dates, software names, captions and Content Credentials. It keeps the colour profile, so colours look the same, and the orientation, so the photo stays the right way up." },
        { title: "Location only", body: "removes the GPS position and the XMP, IPTC and Content Credentials data that can repeat it, but keeps the camera and date details. It's useful when you want to keep a record of when and how a photo was taken." },
      ],
      after: [
        "For JPG, PNG and WebP, removal is **lossless**: the tool takes the metadata blocks out of the file without re-saving the image, so not a single pixel changes. HEIC, AVIF, TIFF, GIF and BMP can't be cleaned that way in a browser, so they're re-saved as JPG (or PNG if the image has transparency). The result explains which happened.",
        "Use **Check the clean copy** to run the cleaned file back through the inspector and confirm nothing sensitive is left. With several photos, you can download every clean copy at once as a ZIP file.",
      ],
    },
    {
      heading: "A quick check before you post",
      steps: [
        "Drop the photo into the inspector and look for the location and privacy clues.",
        "If a location is shown, download a clean copy with Location only or Everything.",
        "Run Check the clean copy to confirm the location has gone.",
        "Post or send the clean copy, and keep the original privately if you want the details.",
      ],
      after: [
        "Photos are read and cleaned entirely in your browser and never uploaded. If a photo is in a format a website won't accept, convert it with the [Image Converter](/tools/image-converter/), and to cut out the subject before sharing, try the [Background Remover](/tools/background-remover/).",
      ],
    },
  ],
};
