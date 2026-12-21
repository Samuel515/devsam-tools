import type { Article } from "./types";

export const article: Article = {
  slug: "remove-location-from-photos",
  title: "How to remove location data from photos before you post them",
  metaTitle: "How to Remove Location Data From Photos Before Posting",
  description:
    "Photos can carry the exact place they were taken. How to check a photo for location data, remove it on iPhone, Android or any computer, and stop it being added.",
  published: "2026-12-04",
  updated: "2026-12-21",
  intro:
    "Most phone photos record where they were taken, precisely enough to point to a single house. That information travels with the file when you share it in some ways, even though you never see it. This guide explains when it matters, how to check a photo, how to remove the location on any device, and how to stop your camera adding it in the first place.",
  sections: [
    {
      heading: "What location data is and how it gets there",
      paragraphs: [
        "When location access is turned on for the camera, your phone writes GPS coordinates into each photo's metadata: hidden information stored inside the file alongside the date, time and phone model. The standard for this is called EXIF. The coordinates are often accurate to a few metres, and some phones also store altitude and the direction the camera was facing.",
        "Apple puts it plainly in its personal safety guide: when you share a photo, you may also share its metadata, including the date, time and location ([Apple Support](https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web)).",
      ],
    },
    {
      heading: "When it actually matters",
      paragraphs: [
        "Many social networks and messaging apps remove most metadata from photos when you post them as ordinary photos. But plenty of sharing routes keep the original file intact, location included:",
      ],
      list: [
        { body: "photos sent as files or documents in chat apps, to keep full quality;" },
        { body: "email attachments and cloud storage links (Google Drive, Dropbox, OneDrive);" },
        { body: "uploads to some websites, such as forums, marketplaces, blogs and portfolio sites;" },
        { body: "AirDrop and USB transfers to other people's devices." },
      ],
      after: [
        "The risk is highest for photos taken at home, at your children's school, or anywhere you go regularly. A single photo of something you're selling online, taken in your living room and posted as an original file, can reveal your address. You can't always know how a service handles files, so it's safer to remove location from anything you share publicly.",
      ],
    },
    {
      heading: "Step 1: check whether a photo has a location",
      paragraphs: [
        "On a computer, the quickest way is the [Photo Inspector](/photo-inspector/). Drop the photo onto the page and it shows, in plain language, whether a location is stored, along with the date, the camera and other details. If GPS data is present, you can see the exact spot on a map. The map only loads when you ask for it, and the photo itself is never uploaded.",
        "On a phone, open the photo in your gallery and swipe up or tap the info button. If a map or place name appears, the photo has a location.",
      ],
    },
    {
      heading: "Step 2: remove the location",
      paragraphs: ["Pick the method that suits where the photo is."],
      list: [
        { title: "On any computer", body: "Use the Photo Inspector's **Remove metadata** panel. Choose **Location only** to remove the GPS position but keep the date and camera details, or **Everything** to strip all metadata. For JPG, PNG and WebP photos the removal is lossless: the location is taken out without re-saving the image, so quality doesn't change. Then use **Check the clean copy** to confirm the location has gone." },
        { title: "On iPhone, when sharing", body: "Select the photo, tap Share, then tap **Options** at the top of the share sheet and turn off **Location**. The share sheet then shows \"Location Not Included\". This removes the location from the copy you send, not from the photo in your library." },
        { title: "On iPhone, from the photo itself", body: "Open the photo, tap the More button, then Adjust Info, Adjust Location, and choose No Location. Apple describes both iPhone methods in its [personal safety guide](https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web)." },
        { title: "On Android", body: "Options vary between phone makers and gallery apps. Some gallery apps offer to remove location when sharing. Note that in Google Photos, a location that was added by the camera can't be edited or removed ([Google Photos Help](https://support.google.com/photos/answer/6153599)), so for those photos use the Photo Inspector in your phone's browser to make a clean copy." },
      ],
    },
    {
      heading: "Step 3: stop the camera adding location",
      paragraphs: [
        "If you rarely want location in your photos, turning it off at the source is the most reliable fix. Photos you've already taken keep their location, so you'll still need to clean those before sharing.",
      ],
      list: [
        { title: "iPhone", body: "Open Settings, then Privacy & Security, then Location Services, then Camera, and choose **Never**. The camera then can't record a location ([Apple Support](https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web))." },
        { title: "Google Pixel", body: "Open the Camera app, go to its settings, and turn off **Save location** ([Pixel Camera Help](https://support.google.com/pixelcamera/answer/2838995)). On other Android phones, look for a similar location or GPS tag option in the camera app's settings." },
      ],
      after: [
        "Keeping location on has real benefits, such as finding photos by place and remembering where a trip photo was taken. A good middle ground is to leave it on and remove it from the copies you share.",
      ],
    },
    {
      heading: "Other details worth a look",
      paragraphs: [
        "Location isn't the only personal detail in a photo. Metadata can also include the exact time a photo was taken, the phone or camera model, and on some cameras a serial number or the owner's name. Editing apps may add their names and edit history. Removing **Everything** in the Photo Inspector clears all of these while keeping the colour profile and the photo's orientation, so it looks the same and stays the right way up.",
        "Also look at the picture itself. Metadata is only part of the story: a house number, a street sign, a school logo, a car number plate or the view from a window can reveal as much as GPS coordinates. Crop them out, or cover them with [Photo Blur](/photo-blur/), before posting. For text such as an address or a number plate, choose **Solid**, because blurred text can sometimes be worked out.",
      ],
    },
    {
      heading: "A routine before you post",
      steps: [
        "Check the photo for a location and any visible clues in the picture.",
        "Remove the location, or all metadata, from the copy you'll share.",
        "Confirm the clean copy has no location.",
        "Share the clean copy, and keep the original privately if you want the details for yourself.",
      ],
      after: [
        "If the photo needs converting for a website, the [Image Converter](/image-converter/) works in the browser as well. It redraws images when converting, so its output doesn't carry over the original's metadata, but it's still worth checking the result.",
      ],
    },
  ],
  tools: ["photo-inspector", "image-converter", "photo-blur"],
  sources: [
    { label: "Apple Support: Manage location metadata in Photos", url: "https://support.apple.com/guide/personal-safety/manage-location-metadata-in-photos-ips0d7a5df82/web" },
    { label: "Google Photos Help: Understand, find and edit your photos' locations", url: "https://support.google.com/photos/answer/6153599" },
    { label: "Pixel Camera Help: Change your Camera app settings", url: "https://support.google.com/pixelcamera/answer/2838995" },
  ],
};
