import type { Guide } from "./types";

// Checked against apps/animate/src/lib/pose.ts, components/LogoAnimator.tsx and packages/ui/src/lib/anim.ts.
export const guide: Guide = {
  intro:
    "Logo Animator takes a still logo and makes it move: it can pop up, slide in, bounce, spin or keep turning. You save the result as a GIF, a WebP or a short video. This guide covers which logo file to start with, which movement suits which use, and how to avoid the rough edges that GIFs are known for.",
  sections: [
    {
      heading: "Animating a logo",
      steps: [
        "Add your logo.",
        "Choose a **Movement**. The preview starts playing straight away.",
        "Set how long the movement takes and how long the logo stays afterwards.",
        "Choose the shape, the size and the kind of file.",
        "Press the **Make** button, check the result, then download it.",
      ],
      after: ["If you change a setting later, press the button again. The file on the page is the one you made last."],
    },
    {
      heading: "Start with the right logo file",
      list: [
        { title: "SVG", body: "is best. It's a drawing rather than a photo of one, so it stays sharp at every size here." },
        { title: "PNG with a clear background", body: "is just as good if it's large. Use one at least as wide as the file you plan to save." },
        { title: "JPG", body: "always has a solid box behind it, and the box moves with the logo. Take it off first with [Background Remover](/background-remover/), using its Signature or logo mode." },
      ],
      after: ["Trim empty space around the logo too. The page can't tell empty space from logo, so a wide clear border makes the logo look small and off-centre."],
    },
    {
      heading: "Choosing a movement",
      paragraphs: ["There are two kinds. The first kind brings the logo in, and then it stays still:"],
      list: [
        { title: "Pop up", body: "grows quickly, goes a little too far and settles. Friendly, and good for shops and apps." },
        { title: "Fade in and Wipe across", body: "are the calmest. They suit law firms, schools and churches." },
        { title: "Slide in and Roll in", body: "come from the side you choose. Roll looks best on round logos." },
        { title: "Drop and bounce, and Spin in", body: "are the liveliest. Keep them short." },
      ],
      after: [
        "The second kind, **Pulse**, **Swing** and **Keep turning**, never stops. The end matches the beginning exactly, so there's no jump when it repeats. Use these for a loading picture or a small badge on a website.",
        "Tick **Leave the same way at the end** to send the logo out again. In a GIF that repeats, this looks much smoother than a logo that suddenly vanishes and starts over.",
      ],
    },
    {
      heading: "How long should it be?",
      paragraphs: [
        "Shorter than you think. Between half a second and one second is enough for the movement. After that, give people time to read the name: one or two seconds for a short name, more if there's a slogan.",
        "Longer animations also make larger files, because every moment is stored as a picture. A GIF here has 20 pictures for each second, a WebP has 25 and a video has 30.",
      ],
    },
    {
      heading: "GIF, WebP or MP4",
      list: [
        { title: "GIF", body: "opens almost everywhere, including email, slides and documents. It has at most 256 colours in each picture, so smooth colour changes can show bands." },
        { title: "WebP", body: "has full colour and soft, clear edges, and is usually smaller. Every current web browser shows it, but some email and office apps don't." },
        { title: "MP4", body: "is for WhatsApp, Instagram, TikTok, YouTube and video editors. It has no sound, and it can't be see-through, so choose a background colour." },
      ],
      after: ["If this browser can't make videos, the page says so. GIF and WebP still work."],
    },
    {
      heading: "See-through GIFs and rough edges",
      paragraphs: [
        "In a GIF, each pixel is either completely clear or completely solid. The soft pixels that make a curve look smooth aren't possible, so a round logo gets small steps along its edge. A fade is worse, because half-faded pixels can only be on or off.",
        "The fix is simple when you know where the GIF is going. Untick **See-through background** and choose the same colour as the page, slide or email it will sit on. The edges then blend into that colour and look smooth.",
      ],
    },
    {
      heading: "Size and shape",
      paragraphs: [
        "**Square** suits profile pictures, chats and most websites. **Wide** matches a normal video, so use it for the start of a YouTube video. **Tall** fills a phone screen, for a status or story.",
        "For an email or a website, 240 to 480 pixels is plenty. For a video, choose 1080. Large GIFs get heavy quickly: doubling the width makes about four times as many pixels to store. If your GIF comes out at several megabytes, make it smaller or shorter, or save an MP4 instead.",
      ],
    },
    {
      heading: "Using it in an email signature",
      paragraphs: [
        "Some email apps show only the first picture of a GIF. For movements that bring the logo in, that picture is empty, and those readers would see nothing. For a signature, choose Pulse or Swing, which start with the whole logo showing. Our [Email Signature Generator](/email-signature-generator/) makes the rest of the signature.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: ["The logo is opened, animated and saved in your browser. It isn't uploaded, and nothing is added to it: no watermark and no credit. Use only logos that belong to you or that you have permission to use."],
    },
  ],
};
