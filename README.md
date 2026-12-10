# devsam tools

Browser-only utilities. Files are processed locally and never uploaded.

| Tool | Site | App |
| --- | --- | --- |
| Markdown Reader | [/tools/markdown-reader/](https://devsamc.xyz/tools/markdown-reader/) | `apps/md` |
| Image Converter | [/tools/image-converter/](https://devsamc.xyz/tools/image-converter/) | `apps/image` |
| PDF to Image | [/tools/pdf-to-image/](https://devsamc.xyz/tools/pdf-to-image/) | `apps/pdf2img` |
| Image Compressor | [/tools/image-compressor/](https://devsamc.xyz/tools/image-compressor/) | `apps/compress` |
| PDF Tools (edit, sign, merge, split, protect…) | [/tools/pdf-toolkit/](https://devsamc.xyz/tools/pdf-toolkit/) | `apps/pdf` |
| QR Code Generator | [/tools/qr-code-generator/](https://devsamc.xyz/tools/qr-code-generator/) | `apps/qr` |
| QR Code Scanner | [/tools/qr-code-scanner/](https://devsamc.xyz/tools/qr-code-scanner/) | `apps/qrscan` |
| Dev Formatter | [/tools/dev-formatter/](https://devsamc.xyz/tools/dev-formatter/) | `apps/dev` |
| Code Minifier | [/tools/code-minifier/](https://devsamc.xyz/tools/code-minifier/) | `apps/minify` |
| JavaScript Obfuscator | [/tools/javascript-obfuscator/](https://devsamc.xyz/tools/javascript-obfuscator/) | `apps/obfuscate` |
| Background Remover | [/tools/background-remover/](https://devsamc.xyz/tools/background-remover/) | `apps/bg` |
| Image Resizer | [/tools/image-resizer/](https://devsamc.xyz/tools/image-resizer/) | `apps/resize` |
| PDF Compressor | [/tools/pdf-compressor/](https://devsamc.xyz/tools/pdf-compressor/) | `apps/pdfcompress` |
| Word Counter | [/tools/word-counter/](https://devsamc.xyz/tools/word-counter/) | `apps/words` |
| Password Generator | [/tools/password-generator/](https://devsamc.xyz/tools/password-generator/) | `apps/password` |
| Photo Inspector | [/tools/photo-inspector/](https://devsamc.xyz/tools/photo-inspector/) | `apps/photo` |
| Bank Statement Converter | [/tools/bank-statement-converter/](https://devsamc.xyz/tools/bank-statement-converter/) | `apps/statement` |

## Stack

- Astro (static) with React islands, Tailwind CSS v4
- npm workspaces: one app per tool in `apps/`, shared code in `packages/ui`
- WebAssembly codecs (mozjpeg, libwebp, libavif) in a Web Worker
- pdf.js, pdf-lib and qpdf (WebAssembly) for PDFs
- exifr and c2pa-web for photo metadata and Content Credentials
- transformers.js for background removal: BiRefNet (MIT) on WebGPU, U-2-Net (Apache-2.0) on CPU

```
apps/<tool>/          Astro site + wrangler.jsonc
packages/ui/src/
  tools.ts            tool registry (names, hues, related tools)
  config.ts           shared settings
  layouts/            ToolLayout (head, meta, JSON-LD, header/footer)
  components/         shared page sections
  react/              Dropzone, dialogs, small controls
  guides/             long guides for the main pages
  worker.ts           redirects from the old subdomains
  lib/                image codecs, PDF rendering, file helpers
  styles/base.css     tokens and component styles
scripts/              scaffolding, icons, OG images, checks
```

## Development

Node 22+.

```sh
npm install
npm run dev -w apps/md
npm run build -w apps/md
npm run build            # all apps
npm run seo              # titles, descriptions, H1s, canonicals, sitemaps
npm run lighthouse       # needs Edge
```

New tool: add it to `packages/ui/src/tools.ts`, run `node scripts/new-app.mjs <slug>`, `npm install`, then `npm run og` and `npm run icons`.

## Deploy

Each app is a separate Cloudflare Worker built from the repo root:

| | |
| --- | --- |
| Root directory | *(empty)* |
| Build | `npm run build -w apps/<tool>` |
| Deploy | `npx wrangler deploy --config apps/<tool>/wrangler.jsonc` |
| Watch paths | `apps/<tool>/*`, `packages/*`, `package-lock.json` |

The Worker name must match `name` in the app's `wrangler.jsonc`, which also defines its routes: `devsamc.xyz/tools/<path>/` for the tool, and the old `<tool>.devsamc.xyz` subdomain, which redirects there. The tools index, guides, privacy page and main sitemap (which includes every tool's pages) are in the portfolio repo. Builds run `scripts/check-assets.mjs` to stay under the 25 MiB per-asset limit.

### Bank Statement Converter Pro waiting list

`apps/statement/worker.ts` takes the "I'd pay for this" clicks and optional emails and stores them in the D1 database `devsam-statement`. Conversion never leaves the browser.

```sh
npm run interest -w apps/statement   # how many would pay, how many left an email
npm run emails -w apps/statement     # the email list
```

Bulk conversion (many statements, one combined workbook) is built but hidden until Pro launches. Try it locally with `PUBLIC_PRO_PREVIEW=1 npm run dev -w apps/statement`.

The database was created with `wrangler d1 create devsam-statement` and set up with `wrangler d1 migrations apply devsam-statement --remote --config apps/statement/wrangler.jsonc`.

## License

MIT
