import type { Guide } from "./types";

// Checked against packages/ui/src/lib/video.ts (toMp3) and apps/vmp3/src/components/Mp3Maker.tsx.
export const guide: Guide = {
  intro:
    "Sometimes you only need the sound: a lecture, a sermon, an interview, a voice-over or a song you recorded. Video to MP3 takes it out of the video and saves it as an MP3, which plays on nearly anything. This guide explains which quality to pick, how to save only a part, and what to check if there's no sound.",
  sections: [
    {
      heading: "Saving the sound from a video",
      steps: [
        "Add your video.",
        "Choose a quality. 192 kbps suits most things.",
        "To save only some of it, tick **Only save a part of it** and drag the handles.",
        "Press **Make MP3**.",
        "Listen to the result, then press **Download MP3**.",
      ],
      after: ["The MP3 gets the same name as your video. It's usually ready quickly, because the picture isn't touched at all."],
    },
    {
      heading: "Which quality to choose",
      paragraphs: ["Quality is measured in kilobits per second (kbps). A higher number keeps more detail and makes a bigger file. These sizes are for one hour of sound:"],
      list: [
        { title: "128 kbps, about 58 MB:", body: "fine for talks, lectures, meetings and podcasts." },
        { title: "192 kbps, about 86 MB:", body: "good for music, and a safe choice when you're not sure." },
        { title: "256 kbps, about 115 MB:", body: "for music you'll play on good speakers." },
        { title: "320 kbps, about 144 MB:", body: "the most an MP3 can hold. Choose it if you'll edit the sound later." },
      ],
      after: ["A higher number can't add detail that isn't in the video. The sound in a phone video or an online clip is already compressed, often at 128 kbps or less. Saving that at 320 makes the file bigger, not better."],
    },
    {
      heading: "Saving only a part",
      paragraphs: [
        "Tick **Only save a part of it** and a strip of pictures appears with two handles. Drag them around the part you want, or type the times. You can also play the video, pause it, and press **Start here** or **End here**.",
        "This is handy for one answer from a long interview, one song from a concert, or a ringtone. For a ringtone, choose about 30 seconds and start on a strong beat, so it doesn't fade in from silence. [Audio Trimmer](/audio-trimmer/) can add fades and save the iPhone ringtone format.",
      ],
    },
    {
      heading: "If there's no sound",
      list: [
        { title: "The video is silent.", body: "Screen recordings and clips from some apps are saved without sound. Play the video to check, with the volume up." },
        { title: "The sound is in a rare format.", body: "Some older files, and films with surround sound, use formats that browsers can't read. The page will tell you." },
        { title: "The wrong track was saved.", body: "Files with several languages have several sound tracks. The tool saves the main one." },
      ],
      after: ["If the picture doesn't show, that's fine. The tool only needs to read the sound, so it can make an MP3 even from a video that your browser can't play, such as some iPhone videos on a Windows computer."],
    },
    {
      heading: "Getting it into other apps",
      list: [
        { title: "WhatsApp:", body: "attach the MP3 as a document or as audio. It arrives as a file with its name, not as a voice note." },
        { title: "Transcripts:", body: "many transcription services take MP3 files. The sound alone is much smaller than the video, so it uploads faster." },
        { title: "Music players:", body: "the file has no artist or album details, because hidden tags in the video aren't copied. Your player will list it by its file name, so rename it first." },
        { title: "Video editors:", body: "use 320 kbps if the sound will be edited and saved again." },
      ],
    },
    {
      heading: "MP3 or the original sound?",
      paragraphs: [
        "Most videos hold their sound as AAC, which is a little better than MP3 at the same size. Changing it to MP3 loses a small amount of detail, though most people can't hear the difference at 192 kbps or more. What you get in return is a file that opens in old car stereos, simple players and every app that takes audio.",
        "If you need the video too but shorter, use [Video Trimmer](/video-trimmer/) instead. It keeps the picture and the sound together.",
      ],
    },
    {
      heading: "What you're allowed to save",
      paragraphs: [
        "Taking the sound from your own recordings is fine. For other people's work, such as songs, films and online videos, the owner decides, and the rules depend on where you live. Ask before you share or reuse it. If you recorded someone speaking, ask them before you pass the recording on.",
        "This page only works with files you already have. It doesn't download videos from websites.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "Your video is read by your own browser and isn't uploaded. The first time you make an MP3, the page downloads a small MP3 encoder, because most browsers don't have one built in. After that it's kept by your browser. Nothing about your video is sent.",
      ],
    },
  ],
};
