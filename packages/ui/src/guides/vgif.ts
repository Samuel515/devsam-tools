import type { Guide } from "./types";

// Checked against packages/ui/src/lib/video.ts (toGif, GIF_RATES, MAX_GIF_FRAMES) and apps/vgif/src/components/GifMaker.tsx.
export const guide: Guide = {
  intro:
    "A GIF plays by itself, repeats, and works in places that don't take video, such as documents, emails and help pages. It's also an old format that makes large files. This guide shows how to turn a few seconds of video into a GIF that looks good and is small enough to use.",
  sections: [
    {
      heading: "Making a GIF",
      steps: [
        "Add your video.",
        "Drag the handles around the part you want. It starts with the first four seconds.",
        "Choose the width and the number of frames a second.",
        "Press **Make GIF**.",
        "Watch it, check the size, then press **Download GIF**.",
      ],
      after: ["You can change the settings and make it again as often as you like. The video stays open until you choose another one."],
    },
    {
      heading: "Keeping the file small",
      paragraphs: ["A GIF stores every frame as a picture, so it can easily be larger than the video it came from. Three things decide the size, and it helps to change them in this order:"],
      list: [
        { title: "Length:", body: "half the time is about half the size. Two or three seconds is enough for most reactions and demos." },
        { title: "Width:", body: "half the width means a quarter of the pixels. 320 pixels is fine for chat, and 480 suits a web page or a document." },
        { title: "Frames a second:", body: "10 looks natural for most things. Use 5 for slides or a screen recording, and 20 only for fast movement." },
      ],
      after: ["What's in the picture matters too. A person against a plain wall makes a much smaller file than a crowd, moving water or a shaky camera. The page shows the real size once the GIF is made, because it can't be known exactly before that."],
    },
    {
      heading: "Choosing a good moment",
      list: [
        { body: "Start just before the action and stop just after it." },
        { body: "For a smooth loop, pick a start and an end that look alike, such as a person in the same position." },
        { body: "Avoid parts where the camera moves. Every pixel changes, so the file grows and the picture looks worse." },
        { body: "GIFs have no sound. If the joke is in the words, a short video works better." },
      ],
      after: ["To be exact, pause the video at the right moment and press **Start here** or **End here**, or type the time."],
    },
    {
      heading: "Why the colours look different",
      paragraphs: [
        "A video can show millions of colours. Each frame of a GIF can only use 256. The tool picks the best 256 for every frame, which keeps skin and scenery close to the original, but smooth areas such as skies and shadows can show visible bands.",
        "Clips with a few strong colours, such as cartoons, screen recordings and logos, come out best. If a GIF looks poor, try a brighter part of the video.",
      ],
    },
    {
      heading: "The limits",
      paragraphs: [
        "One GIF can have up to 600 frames. That's 30 seconds at 20 frames a second, one minute at 10, or two minutes at 5. In practice, anything over about ten seconds is usually too big to send.",
        "The three frame rates are there for a reason. A GIF measures time in hundredths of a second, so 5, 10 and 20 frames a second come out at exactly the right speed. Rates such as 30 don't fit, and the GIF would play a little fast or slow.",
        "The GIF is never wider than your video, because stretching it would only add size.",
      ],
    },
    {
      heading: "Using the GIF",
      list: [
        { title: "Documents and slides:", body: "insert it like any picture. It moves in PowerPoint during the slide show, and stays still in a PDF or on paper." },
        { title: "Email:", body: "keep it under about 1 MB. Some versions of Outlook only show the first frame, so make sure that frame makes sense alone." },
        { title: "WhatsApp:", body: "WhatsApp turns GIFs into short videos. If it's only for WhatsApp, sending a short clip from [Video Trimmer](/video-trimmer/) looks better and is smaller." },
        { title: "Websites:", body: "a large GIF slows a page down. For anything longer than a few seconds, a short MP4 set to loop is much lighter." },
      ],
    },
    {
      heading: "When a video is better",
      paragraphs: [
        "Use a GIF when it has to play by itself in a place that only takes pictures. Use a video when you need sound, good colour or more than a few seconds. If your video is only too big to send, [Video Compressor](/video-compressor/) keeps the sound and the colours and will nearly always give you a smaller file than a GIF.",
        "If you only need one still moment, [Video Frame Grabber](/video-frame-grabber/) saves it as a full-size picture.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["The GIF is made in your browser. Your video isn't uploaded, no watermark is added, and nothing is kept when you close the tab. If other people are in the clip, ask them before you post it."],
    },
  ],
};
