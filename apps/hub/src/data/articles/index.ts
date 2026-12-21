import type { Article } from "./types";
import { article as compressPdf } from "./compress-pdf-for-upload";
import { article as heic } from "./heic-on-windows";
import { article as location } from "./remove-location-from-photos";
import { article as formats } from "./image-formats";
import { article as passwords } from "./memorable-strong-password";
import { article as install } from "./install-and-use-offline";

// Practical articles at /guides/<slug>/, in the order the index lists them.
export const articles: Article[] = [compressPdf, heic, location, formats, passwords, install];

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
