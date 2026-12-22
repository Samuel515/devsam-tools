import type { Guide } from "./types";

// Checked against packages/ui/src/lib/video.ts (compress) and apps/vcompress/src/components/Compressor.tsx.
// Limits, December 2026: faq.whatsapp.com/823886715479103, support.google.com/mail/answer/6584,
// support.discord.com article 25444343291031.
export const guide: Guide = {
  intro:
    "Phone videos are big. A minute can be more than 100 MB, and many apps and forms refuse that. Video Compressor makes a smaller copy on your own device. This guide explains how to hit a size limit, what gets lost on the way, and what to do when a video won't shrink enough.",
  sections: [
    {
      heading: "Making a video smaller",
      steps: [
        "Add your video.",
        "Choose **A file size** if you have a limit to meet, or **A quality** if you only want it smaller.",
        "Pick the size, or type your own in MB.",
        "Press **Compress video** and keep the tab open.",
        "Play the result, then press **Download video**.",
      ],
      after: ["Your original isn't changed. The new file has \"-small\" added to its name."],
    },
    {
      heading: "Which size to choose",
      paragraphs: ["These are the limits people meet most often. Apps change them, so check the app's help page if a file is refused."],
      list: [
        { title: "WhatsApp:", body: "a normal video can be up to 100 MB on a fast connection and 64 MB on a slow one. [WhatsApp's help page](https://faq.whatsapp.com/823886715479103/) says you can send files up to 2 GB if you attach them as a document." },
        { title: "Gmail:", body: "25 MB for all the attachments in one email. Larger files are [sent as a Google Drive link](https://support.google.com/mail/answer/6584) instead." },
        { title: "Discord:", body: "20 MB for each file on a free account." },
        { title: "Upload forms:", body: "the limit is usually written beside the upload button. Choose **Another size** and type it in." },
      ],
      after: ["WhatsApp also compresses videos itself when you send them the normal way. Sending as a document keeps the file exactly as you made it."],
    },
    {
      heading: "How it reaches the size you chose",
      paragraphs: [
        "A video's size depends on its length and on how much data each second gets. The tool works out how much each second can have, keeps some back for the sound, and makes the video.",
        "Busy scenes, such as crowds, water or fast movement, need more data than still ones. So the first try sometimes comes out too big. When it does, the tool tries again with less, up to three times, and you'll see a note while that happens.",
        "If there isn't enough data for a large picture, it makes the picture smaller. A clean small picture looks better than a large one full of blocks. It won't go below 240 pixels on the shorter side.",
      ],
    },
    {
      heading: "What changes in the new video",
      list: [
        { title: "Format:", body: "it's always an MP4 with H.264 video, which plays on almost every phone, computer and TV." },
        { title: "Picture:", body: "some fine detail is lost. It's hardest to see on a phone screen and easiest to see on a TV." },
        { title: "Smoothness:", body: "videos with more than 30 frames a second, such as 60 fps clips, are saved at 30. That saves a lot of space." },
        { title: "Sound:", body: "saved at 96 kbps, which is clear for speech and fine for most music. Untick **Keep the sound** to leave it out." },
        { title: "Hidden details:", body: "tags such as the title and the place it was filmed aren't copied to the new file." },
      ],
    },
    {
      heading: "When it won't get small enough",
      paragraphs: ["Length matters most. Ten minutes in 10 MB leaves very little for each second, and no tool can make that look good. Try these, in this order:"],
      list: [
        { body: "Cut off the parts you don't need with [Video Trimmer](/video-trimmer/). Half the length allows twice the quality at the same size." },
        { body: "Turn off the sound if it doesn't matter." },
        { body: "Send the video in two parts." },
        { body: "Share a link from Google Drive or a similar service instead of the file." },
      ],
      after: ["If the tool says your video is already well compressed, keep the original. Videos saved from WhatsApp or social media have usually been compressed already, and doing it again only makes them look worse."],
    },
    {
      heading: "How long it takes",
      paragraphs: [
        "It depends on your device, the length and the picture size. Newer phones and computers have a video chip that helps. A short clip can take less than a minute, while a long 4K video on an older phone can take many minutes.",
        "Keep the tab in front while it works, because browsers slow down tabs you can't see. On a phone, stop the screen from locking and plug it in for long videos. The finished video is held in memory until you download it, so very long videos can run out of memory. If that happens, cut the video into parts first.",
      ],
    },
    {
      heading: "If the video won't open",
      paragraphs: [
        "iPhones save videos in a format called HEVC unless you change it. Safari opens it, but some browsers on some computers can't. Try Safari or Edge. For future videos, go to **Settings**, **Camera**, **Formats** on the iPhone and choose **Most Compatible**.",
        "The page needs a recent browser. If yours is too old, you'll see a message before you add a file.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["Your video is read, shrunk and saved by your own browser. It isn't uploaded, so it uses no mobile data after the page has loaded, and nothing is kept when you close the tab."],
    },
  ],
};
