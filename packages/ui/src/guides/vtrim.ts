import type { Guide } from "./types";

// Checked against packages/ui/src/lib/video.ts (cut, canCopy) and apps/vtrim/src/components/Trimmer.tsx.
export const guide: Guide = {
  intro:
    "Most videos start too early and end too late. Video Trimmer keeps the part you want, or takes a part out of the middle and joins the rest. This guide covers finding the exact moment, the difference between a clean cut and a quick one, and why that matters if you're cutting out something private.",
  sections: [
    {
      heading: "Cutting the start and end",
      steps: [
        "Add your video.",
        "Leave **Keep it** selected.",
        "Drag the yellow handles so the bright part of the strip is what you want to keep.",
        "Check **New length**, then press **Trim video**.",
        "Play the result and press **Download video**.",
      ],
      after: ["The new file has \"-cut\" added to its name. Your original isn't changed, so you can always start again."],
    },
    {
      heading: "Taking a part out of the middle",
      paragraphs: [
        "Choose **Cut it out**, then put the handles around the part you don't want. It turns dark on the strip. Press the **Cut it out** button and the two sides are joined, with the sound kept in step.",
        "To remove more than one part, download the result, add it again and cut the next part. Each pass saves the video again, which loses a little quality, so try to do it in as few passes as you can.",
      ],
    },
    {
      heading: "Finding the exact moment",
      list: [
        { title: "Play and mark:", body: "play the video, pause at the right moment, then press **Start here** or **End here**." },
        { title: "Type it:", body: "enter a time such as 1:05.3, which means one minute and 5.3 seconds. Plain seconds, such as 65.3, work too." },
        { title: "Use the keyboard:", body: "press Tab to reach a handle, then use the arrow keys to move it a tenth of a second at a time." },
      ],
      after: ["When you move a handle, the video jumps to that moment, so you can see exactly where the cut will be."],
    },
    {
      heading: "Clean or quick?",
      paragraphs: ["When you keep a part, some videos give you two ways to cut."],
      list: [
        { title: "Clean", body: "makes a new video from only the part you chose. It takes longer and saves the picture again at high quality. Nothing from outside your part is in the file." },
        { title: "Quick", body: "copies the video without changing it. It takes seconds and keeps the full quality, but a copy can only begin at certain points, called key frames. If your start is between two of them, the footage from the earlier one is copied too and marked to be skipped." },
      ],
      after: [
        "**Use Clean if you're cutting out something private.** After a quick cut, players skip the extra footage at the start, but it's still inside the file, and someone with the right software could see it. It's often a second or two, and it can be longer.",
        "Quick only appears for videos that can go into an MP4 as they are. Others, such as most WebM files, always get a clean cut. Taking a part out of the middle is always clean too.",
      ],
    },
    {
      heading: "What the new video is like",
      paragraphs: [
        "You always get an MP4, whatever you started with. It has the same width and height, and videos filmed upright on a phone stay upright. Hidden tags, such as the title and the place it was filmed, aren't copied.",
        "A clean cut can come out larger or smaller than you expect, because the picture is saved again at a high quality setting. If the file is too big to send, put it through [Video Compressor](/video-compressor/) afterwards. Trim first, then compress: the shorter video will look better at the same size.",
      ],
    },
    {
      heading: "Before you share a clip",
      list: [
        { body: "Watch the whole result once, with the sound on. A word or a face at the very edge of a cut is easy to miss." },
        { body: "Check what's in the background: screens, documents, house numbers and people who didn't agree to be filmed." },
        { body: "Make sure you're sending the new file and not the original. Look for \"-cut\" in the name." },
        { body: "Don't cut a clip so that it changes what someone meant." },
      ],
    },
    {
      heading: "Long videos and older devices",
      paragraphs: [
        "A clean cut has to make every frame you keep, so a long 4K part takes a while. Keep the tab in front, because browsers slow down the ones you can't see. The finished video is held in memory until you download it. If your device runs out, keep a shorter part, or use Quick.",
        "If a video opens but doesn't play, you'll see still pictures instead. You can still choose a part and cut it. If it doesn't open at all, it's probably an iPhone video in HEVC format. Try Safari or Edge.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["The cutting happens in your browser. The video isn't uploaded, no watermark is added, and nothing is kept when you close the tab."],
    },
  ],
};
