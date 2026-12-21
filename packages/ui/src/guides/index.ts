// Long guides shown on each tool's main page.
import type { ToolSlug } from "../tools";
import type { Guide } from "./types";
import { guide as bg } from "./bg";
import { guide as blur } from "./blur";
import { guide as card } from "./card";
import { guide as certificate } from "./certificate";
import { guide as compress } from "./compress";
import { guide as cv } from "./cv";
import { guide as dev } from "./dev";
import { guide as image } from "./image";
import { guide as letterhead } from "./letterhead";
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
import { guide as watermark } from "./watermark";
import { guide as words } from "./words";

export const guides: Partial<Record<ToolSlug, Guide>> = { bg, blur, card, certificate, compress, cv, dev, image, letterhead, md, minify, obfuscate, password, pdf, pdf2img, pdfcompress, photo, qr, qrscan, receipt, resize, signature, watermark, words };
