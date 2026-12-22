import type { Guide } from "./types";

// Checked against apps/grid/src/lib/pieces.ts and components/GridSplitter.tsx.
// Supported post shapes (1.91:1 to 3:4, at least 1,080 px wide): help.instagram.com/1631821640426723.
export const guide: Guide = {
  intro:
    "Instagram Grid Splitter cuts one picture into several posts that join up again on your profile. It can also cut a wide picture into slides for a carousel. This guide explains which shape to choose, the order to post in, and what happens to the picture when you post something new.",
  sections: [
    {
      heading: "Splitting a picture",
      steps: [
        "Add your picture.",
        "Choose **Profile grid** or **Swipe carousel**.",
        "Set the number of rows or slides, and the shape of each post.",
        "Drag the picture until the right part shows. Zoom in if you need to.",
        "Press the **Make** button, then download the pieces one by one or all together as a ZIP file.",
      ],
      after: ["On a phone, downloading the pieces one by one is usually easier, because phones don't always open ZIP files in the photo gallery."],
    },
    {
      heading: "The order to post in",
      paragraphs: [
        "Your newest post always goes to the top left of your profile and pushes the others along. So the picture has to be posted backwards: the bottom right piece first, and the top left piece last.",
        "You don't have to work that out. Every piece has a number, in the preview and in its file name. Start with number 1 and go up. For a carousel, the numbers simply run from left to right, and you add all the slides to one post.",
      ],
    },
    {
      heading: "Which shape should you choose?",
      paragraphs: ["At the end of 2026, a profile shows posts as upright boxes with a 3:4 shape. Posts with another shape are cropped there, although they open in full."],
      list: [
        { title: "3:4, 1080 × 1440", body: "matches the profile exactly. Nothing is hidden, so it's the best choice for most grids." },
        { title: "4:5, 1080 × 1350", body: "is the older upright size. The profile hides about 34 pixels on each side." },
        { title: "Square, 1080 × 1080", body: "loses the most on the profile: 135 pixels on each side." },
      ],
      after: [
        "For 4:5 and square posts, this page repeats the hidden strip in the neighbouring post. On the profile the picture joins up without a gap, and when somebody opens a single post it still fills the frame. The only cost is that the same strip appears in two posts.",
        "Instagram changes its layout from time to time. If your profile looks different from the preview here, post one row as a test before you post nine pieces.",
      ],
    },
    {
      heading: "Choosing a picture that works",
      list: [
        { title: "Large.", body: "Three posts side by side are 3,240 pixels wide. Most phone photos are large enough. Pictures saved from a chat usually aren't, and the page tells you when a picture is too small." },
        { title: "Simple.", body: "One clear subject on a calm background looks strong in nine pieces. A busy crowd turns into nine confusing posts." },
        { title: "With something in every piece.", body: "Each piece also appears alone in your followers' feeds. An empty piece of sky says nothing there. Move the picture until most pieces have something in them." },
        { title: "With faces away from the lines.", body: "The lines in the preview show where the cuts are. Try not to cut through eyes or words." },
      ],
    },
    {
      heading: "Keeping the picture together",
      paragraphs: [
        "When you post something new, every older post moves along by one place, and your picture no longer lines up. It comes back together after three new posts, one row lower.",
        "There are two ways to deal with that. Post in groups of three, so that your rows always stay whole. Or save the grid for a special moment, such as a launch, and leave it at the top for as long as it matters. Pinned posts also stay at the top and take up places, so remove your pins before you start.",
      ],
    },
    {
      heading: "Think about your followers",
      paragraphs: [
        "Nine posts in a row can fill somebody's feed. Three pieces in one row give most of the effect with far less noise. For anything larger, spread the posts over a few hours, and give each one its own caption so that it makes sense alone.",
        "If you want people to see the whole picture at once, a carousel is often better. It's one post, it can't be broken up by later posts, and the edge of the next slide invites people to swipe.",
      ],
    },
    {
      heading: "Making a carousel",
      paragraphs: [
        "Choose **Swipe carousel** and between two and ten slides. The slides meet exactly, so a line, a road or a sentence can run from one to the next. Wide photos and designs work best, because the full picture is as wide as all the slides together.",
        "Keep every slide in the same shape. Instagram uses the first slide's shape for the whole post.",
      ],
    },
    {
      heading: "Privacy",
      paragraphs: [
        "The picture is cut in your browser and never uploaded. The page doesn't ask for your Instagram login and can't post for you. The pieces are new JPG files, so hidden details from the original photo, such as the location, aren't in them. This page isn't connected with Instagram or Meta.",
      ],
    },
  ],
};
