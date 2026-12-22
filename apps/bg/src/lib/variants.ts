// Pages of Background Remover that differ only in their text and starting background.
export const variants = [
  {
    slug: "white-background",
    label: "Make background white",
    title: "Make Photo Background White Online Free — AI | devsam",
    description: "Replace any photo background with clean white in seconds, for product photos, IDs and profile pictures. Free, private, no uploads.",
    h1: "Make a photo background white",
    intro: "Perfect for product listings, passport-style photos and profile pictures. The AI finds the subject and puts it on pure white.",
    bg: "#ffffff",
    topic: {
      "heading": "When you need a white background",
      "paragraphs": [
        "Online marketplaces, ID applications and professional profiles often require a plain white background. Product photos on white look cleaner, and many document photos are rejected if the background is busy or coloured.",
        "This page replaces the background with pure white automatically. For passport and ID photos, crop the result to the right size afterwards with the <a href=\"https://devsamtools.com/image-resizer/passport-photo/\">Image Resizer</a>.",
        "The cut-out keeps your photo's size and framing, up to 4,096 pixels on the longest side, so leave some space around the subject when you take the picture. Edges the AI is unsure about, such as hair and fur, are blended softly into the white rather than cut with a hard line, which avoids a grey outline. Both the PNG and JPG downloads come out on white, and Download all saves every photo as a PNG in one ZIP file."
      ],
      "list": [
        {
          "title": "Product photos:",
          "body": "shoot on any surface, then put the item on white for listings."
        },
        {
          "title": "ID and profile photos:",
          "body": "replace a messy room or outdoor scene with a clean white backdrop."
        }
      ]
    },
  },
  {
    slug: "transparent-background",
    label: "Transparent background",
    title: "Make Image Background Transparent Online Free | devsam",
    description: "Remove the background from any image and download a transparent PNG. AI-powered, free, and your photos never leave your device.",
    h1: "Make an image background transparent",
    intro: "Get a clean transparent PNG of any person, product or object, ready for designs, slides and stickers.",
    bg: undefined,
    topic: {
      "heading": "What a transparent background is for",
      "paragraphs": [
        "A transparent PNG has no background at all, so the subject sits directly on whatever is behind it: a slide, a poster, a website or a sticker.",
        "Download as PNG to keep the transparency. JPG doesn't support transparency, so a JPG download is placed on white instead.",
        "Where the AI isn't sure, around hair, fur or motion blur, the edge is made partly transparent rather than cut sharply, so the subject blends onto whatever you place it on. To check the edges before downloading, preview the cut-out on the black or white swatch, then switch back to transparent. On devices with a capable graphics chip a more detailed model is used, which gives the cleanest edges."
      ],
      "list": [
        {
          "title": "Designs and slides:",
          "body": "drop people or products onto any background."
        },
        {
          "title": "Stickers and logos:",
          "body": "cut out a shape and use it anywhere."
        }
      ]
    },
  },
] as const;
