import type { Guide } from "./types";

// Checked against packages/ui/src/lib/video.ts (frameImages, timesEvery) and apps/vframe/src/components/Grabber.tsx.
export const guide: Guide = {
  intro:
    "The best photo of a moment is sometimes inside a video. Video Frame Grabber saves any frame as a picture, at the video's full size and without the play button and bars that a screenshot picks up. This guide helps you find a sharp frame, choose a format and save many frames at once.",
  sections: [
    {
      heading: "Saving one frame",
      steps: [
        "Add your video.",
        "Play it and pause near the moment you want.",
        "Press **Frame** with the left or right arrow to step to the exact picture.",
        "Choose JPG or PNG.",
        "Press **Save this frame**.",
      ],
      after: ["The time is added to the file name, so a picture from one minute and 5.2 seconds ends in \"1m05s20\". That makes it easy to find the same moment again. You can also type a time in the **Go to** box."],
    },
    {
      heading: "Finding a sharp picture",
      paragraphs: [
        "A video shows about 30 pictures every second, and many of them are blurred by movement. You don't notice while it plays, but you do in a still. Two frames that are next to each other can look very different, so step through several before you save.",
      ],
      list: [
        { body: "Look for the moment when movement stops: the top of a jump, the end of a wave, a pause between words." },
        { body: "For a person talking, step forward until the eyes are open and the mouth is relaxed." },
        { body: "Bright scenes are sharper. In dim light, cameras take longer over each frame, which adds blur." },
        { body: "Save three or four that look good, and compare them at full size." },
      ],
    },
    {
      heading: "How big the picture is",
      paragraphs: [
        "The picture is exactly as large as the video. That's smaller than a normal photo from the same phone:",
      ],
      list: [
        { title: "720p:", body: "1280 × 720, just under 1 megapixel. Fine for chat and web pages." },
        { title: "1080p:", body: "1920 × 1080, about 2 megapixels. Good for social media and small prints." },
        { title: "4K:", body: "3840 × 2160, about 8 megapixels. Good for prints up to about A4." },
      ],
      after: ["If you know you'll want stills, film in 4K. For a particular size, such as a profile picture, put the frame through [Image Resizer](/image-resizer/) afterwards. Videos filmed upright on a phone give upright pictures."],
    },
    {
      heading: "JPG or PNG?",
      list: [
        { title: "JPG", body: "makes small files and suits people, places and anything filmed with a camera." },
        { title: "PNG", body: "keeps every pixel exactly as it was in the frame. Use it for screen recordings, slides and text, or if you'll edit the picture. The files are several times larger." },
      ],
      after: ["PNG can't bring back detail that the video had already lost. If a frame looks blocky, it will look the same in both."],
    },
    {
      heading: "Saving many frames at once",
      paragraphs: [
        "Type a number of seconds under **Or save a picture every** and press **Save them all**. You get a ZIP file with one picture for each step, starting at the beginning of the video. Decimals work, so 0.5 gives two pictures a second.",
        "One ZIP can hold up to 200 pictures. For more, cut the video into parts with [Video Trimmer](/video-trimmer/) and do each one. This is useful for:",
      ],
      list: [
        { body: "turning a recorded lecture into pictures of its slides" },
        { body: "choosing a cover picture for a video" },
        { body: "making a storyboard, or pictures for a step-by-step guide" },
        { body: "checking your form in a sport, one position at a time" },
      ],
    },
    {
      heading: "Better than a screenshot",
      paragraphs: [
        "A screenshot saves your screen, not the video. It's limited to the size the video is shown at, and it can include the player's buttons, subtitles and rounded corners. This tool reads the frame from the file itself, so a 4K video gives a 4K picture even on a small phone.",
      ],
    },
    {
      heading: "If something looks wrong",
      list: [
        { title: "Washed-out colours:", body: "the video was probably filmed in HDR, which holds more brightness than a normal picture can. Turn HDR video off in your camera settings before filming if you need stills." },
        { title: "Thin horizontal lines:", body: "old TV recordings store each picture as two halves. Try a frame with no movement." },
        { title: "The video doesn't play:", body: "you'll see still pictures instead. Type a time to move through it, and saving works as normal." },
        { title: "The video doesn't open:", body: "it may be an iPhone video in HEVC format, which some browsers can't read. Try Safari or Edge." },
      ],
    },
    {
      heading: "Privacy and permission",
      paragraphs: [
        "Everything happens in your browser. The video isn't uploaded, and nothing is kept when you close the tab. The pictures don't include the location or other hidden details from the video.",
        "A still of a person is a photo of them, so ask before you post it. To hide a face or a number plate, use [Photo Blur](/photo-blur/). Films and other people's videos belong to their owners, even one frame at a time.",
      ],
    },
  ],
};
