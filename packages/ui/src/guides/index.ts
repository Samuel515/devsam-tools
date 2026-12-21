// Long guides shown on each tool's main page.
import type { ToolSlug } from "../tools";
import type { Guide } from "./types";
import { guide as bg } from "./bg";
import { guide as card } from "./card";
import { guide as compress } from "./compress";
import { guide as cv } from "./cv";
import { guide as dev } from "./dev";
import { guide as image } from "./image";
import { guide as md } from "./md";
import { guide as minify } from "./minify";
import { guide as obfuscate } from "./obfuscate";
import { guide as password } from "./password";
import { guide as pdf } from "./pdf";
import { guide as pdf2img } from "./pdf2img";
import { guide as pdfcompress } from "./pdfcompress";
import { guide as photo } from "./photo";
import { guide as qr } from "./qr";
import { guide as qrscan } from "./qrscan";
import { guide as receipt } from "./receipt";
import { guide as resize } from "./resize";
import { guide as signature } from "./signature";
import { guide as words } from "./words";

export const guides: Partial<Record<ToolSlug, Guide>> = { bg, card, compress, cv, dev, image, md, minify, obfuscate, password, pdf, pdf2img, pdfcompress, photo, qr, qrscan, receipt, resize, signature, words };
