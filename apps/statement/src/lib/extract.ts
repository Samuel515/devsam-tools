import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Page } from "./parse.ts";

/** Reads the text of every page with its position, measured from the top left. */
export async function extractPages(doc: PDFDocumentProxy, onPage?: (done: number) => void): Promise<Page[]> {
  const pages: Page[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const view = page.getViewport({ scale: 1 });
    const { items } = await page.getTextContent();
    pages.push(
      items.flatMap((i) => {
        if (!("str" in i) || !i.str.trim()) return [];
        // The viewport accounts for rotated pages and offset page boxes.
        const [x, y] = view.convertToViewportPoint(i.transform[4], i.transform[5]) as [number, number];
        return [{ text: i.str, x, y, w: i.width }];
      }),
    );
    page.cleanup();
    onPage?.(n);
  }
  return pages;
}
