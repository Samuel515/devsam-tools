import type { Guide } from "./types";

// Checked against apps/watermark/src/lib/{place,stamp}.ts, components/Watermarker.tsx and packages/ui/src/lib/photo.ts.
export const guide: Guide = {
  intro:
    "Photo Watermark stamps your name, business or logo on photos before you post them. Set it up once and it goes on every photo you add. This guide explains where to put a watermark, how strong to make it, and what it can and can't protect.",
  sections: [
    {
      heading: "Stamping your photos",
      steps: [
        "Add one photo or many. JPG, PNG, WebP and HEIC photos from iPhones all work.",
        "Choose **Text** and type your name, or choose **Logo** and pick an image.",
        "Set the position, size and opacity while you watch the preview.",
        "Tap the small pictures under the preview to check a few other photos.",
        "Press download. One photo is saved on its own, and several come as a ZIP file.",
      ],
      after: ["Your settings are remembered in this browser, so next time you only need to add the photos."],
    },
    {
      heading: "Once, or all over?",
      paragraphs: ["The placement you choose decides how hard the mark is to remove, and how much it gets in the way."],
      list: [
        { title: "Once, in a corner", body: "looks tidy and tells people whose photo it is. It's easy to crop out." },
        { title: "Once, in the centre", body: "is harder to crop, but it covers your subject. Use a low opacity." },
        { title: "All over", body: "repeats the mark across the whole photo, with every other row shifted. Cropping can't avoid it. Use it for proofs and previews that people haven't paid for yet." },
      ],
      after: ["For product photos, try placing the mark over part of the product's edge. Someone would have to repair the product itself to remove it."],
    },
    {
      heading: "Size, opacity and angle",
      list: [
        { title: "Size", body: "is a percentage of the photo's width, not a fixed number of pixels. A mark set to 30% takes up 30% of a small photo and of a large one, so a mixed batch looks consistent." },
        { title: "Opacity", body: "sets how solid the mark looks. Between 50% and 80% works for a corner. For a mark that repeats all over, start at about 20% to 30%." },
        { title: "Angle", body: "turns the mark. A slant of around 30 degrees is common for repeated marks." },
      ],
      after: ["A single mark always stays completely inside the photo. If it's too large for the space, it's made smaller."],
    },
    {
      heading: "Making text easy to read",
      paragraphs: [
        "White text disappears on a pale sky and black text disappears on a dark jacket. Leave the **Shadow** box ticked to fix both. It adds a soft dark edge to light text and a soft light edge to dark text.",
        "Keep it short: your name, your business name or your social media handle. You can use two lines, for example a name with a website under it. The © sign is optional. In most countries your photo is protected by copyright from the moment you take it, whether or not you mark it, but the sign does remind people.",
      ],
    },
    {
      heading: "Using a logo",
      paragraphs: [
        "A PNG with a see-through background is best. A logo saved as a JPG has a solid box behind it, and that box shows up on the photo. The [Background Remover](/background-remover/) can take the box off first.",
        "Simple logos in one colour work better than detailed ones. If you have a white version, use it for darker photos.",
      ],
    },
    {
      heading: "What a watermark can't do",
      paragraphs: [
        "A watermark discourages people from reusing your photo, and it helps others find you. It doesn't make copying impossible. Photo editing apps can remove marks, above all small ones on a plain background.",
        "Two habits help more than a stronger mark. Post a smaller version of the photo, about 1,200 to 1,600 pixels on the long side, and keep the full-size one for paying customers. The [Image Resizer](/image-resizer/) does that. Also keep your originals, because having the untouched full-size file helps you show that a photo is yours.",
      ],
    },
    {
      heading: "What happens to your files",
      paragraphs: [
        "Your original photos aren't changed. You get new copies with \"-watermarked\" added to the name, at the same width and height. PNG and WebP photos keep their format. JPG and HEIC photos are saved as high-quality JPGs. An animated GIF becomes a single still picture.",
        "The new copies don't include hidden details such as the location, the camera model or the date. That's usually what you want before posting. If you need those details, keep the original.",
        "Photos are opened one at a time while saving, which keeps memory use down on phones. A large batch still takes a while, and you can press **Stop**. If your phone struggles, do 20 or so at a time.",
        "Everything happens in your browser and nothing is uploaded. Only your settings and logo are saved on this device. To hide a face or a number plate as well, use [Photo Blur](/photo-blur/) first, then add the watermark.",
      ],
    },
  ],
};
