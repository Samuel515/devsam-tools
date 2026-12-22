import type { Guide } from "./types";

// Checked against apps/screen/src/components/ScreenRecorder.tsx and recordScreen in packages/ui/src/lib/capture.ts.
export const guide: Guide = {
  intro:
    "Screen Recorder makes a video of your screen without installing anything. Use it to show someone how to do something, record a presentation, or capture a problem for support. This guide covers what to share, how to get the sound right, how big the files are, and what to check before a long recording.",
  sections: [
    {
      heading: "Recording your screen",
      steps: [
        "Tick **Computer sound**, **Your microphone**, both or neither.",
        "Choose the picture size. **Clear, up to 1080p** suits most things.",
        "Press **Start recording**. Your browser opens a window that asks what to share.",
        "Pick a tab, a window or the whole screen. If you want the computer's sound, turn on the sound switch in that window too.",
        "Do what you want to show. You can minimise the browser, but don't close this tab.",
        "Come back and press **Stop**, or press your browser's own button to stop sharing. Watch the video and download it.",
      ],
    },
    {
      heading: "Tab, window or whole screen?",
      list: [
        { title: "Tab:", body: "records one web page and nothing around it. It's the safest choice for privacy, and the most likely to include sound." },
        { title: "Window:", body: "records one app. Other windows don't show, even if they cover it on most computers. If you resize the window, the video keeps its first size and adds black bars where they're needed." },
        { title: "Whole screen:", body: "records everything, including notifications and other apps. Turn on Do Not Disturb first, and close anything private." },
      ],
    },
    {
      heading: "Getting the sound right",
      paragraphs: [
        "Computer sound is whatever your computer plays: a video, music or the other people in a call. Chrome, Edge and similar browsers can record it. Firefox and Safari can't, so the box is switched off there.",
        "On Windows and ChromeOS, sound can be recorded with the whole screen. On a Mac or Linux, browsers may only offer it for a tab. While you record, the page says exactly which sounds are included, so look at that line before you carry on.",
        "If you record your voice and the computer together, wear headphones. Otherwise the microphone hears the speakers, and everything plays twice. For a clear voice, check your microphone first with [Webcam and Mic Test](/webcam-mic-test/).",
      ],
    },
    {
      heading: "Picture size and file size",
      paragraphs: ["A busy screen, such as a film or a game, makes a bigger file. A document or a slide that hardly moves makes a much smaller one. These are the most to expect:"],
      list: [
        { title: "Smaller file, up to 720p:", body: "about 16 MB a minute. Fine for showing where to click." },
        { title: "Clear, up to 1080p:", body: "about 31 MB a minute. Good for most lessons and demos." },
        { title: "Sharpest, up to 4K:", body: "about 61 MB a minute. Use it when small text has to be readable on a large screen. A slower computer may struggle to keep up." },
      ],
      after: ["All three record up to 30 frames a second. If the file is still too big to send, [Video Compressor](/video-compressor/) can bring it down to a size you choose."],
    },
    {
      heading: "Making a good tutorial",
      list: [
        { body: "Zoom in on the page or app, so that text is easy to read on a phone." },
        { body: "Move the mouse slowly, and stop for a moment before you click." },
        { body: "Say what you're about to do, then do it." },
        { body: "Press **Pause** while something loads. Nothing is recorded until you press **Carry on**." },
        { body: "Cut off the first and last few seconds with [Video Trimmer](/video-trimmer/)." },
      ],
    },
    {
      heading: "Before a long recording",
      paragraphs: [
        "The page sets no time limit, but the video is held by your browser until you download it. Make a one-minute test with the same settings and check the picture and sound. Plug in your laptop, and make sure there's plenty of free disk space. An hour at 1080p can take up to about 1.8 GB.",
        "If you try to close the tab before you've downloaded the video, the page asks first. If the browser or the computer crashes, the recording is lost.",
      ],
    },
    {
      heading: "If it doesn't work",
      list: [
        { title: "On an Android phone:", body: "browsers there can't record the screen. Use the recorder in the phone's quick settings." },
        { title: "On a Mac:", body: "the first time, macOS may block the browser. Allow it under screen recording in the Privacy & Security settings, then restart the browser." },
        { title: "The picture is black:", body: "films and streaming services often protect their video, so it can't be recorded. Some apps hide their windows too." },
        { title: "The video won't open:", body: "a few browsers make a WebM file instead of MP4. Any recent browser can play it." },
      ],
    },
    {
      heading: "Privacy and permission",
      paragraphs: [
        "The video is made on your computer and isn't uploaded. The page can only see what you choose to share, and only until you stop. Your browser asks every time.",
        "Tell people before you record a call or a meeting. In many places you need their agreement. Don't record films, lessons or other work that you're not allowed to copy.",
      ],
    },
  ],
};
