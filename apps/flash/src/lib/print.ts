// Printable cards: eight to a page for two-sided printing, or four to fold for printers that do one side.
import { A4, buildPdf, LETTER, mm, type Built, type FontLoader, type Sheet, type TextStyle } from "@devsam/ui/lib/pdfdoc";
import type { Deck } from "./cards";

export type Way = "both" | "fold";
export type BuiltCards = Built & { /** Cards with more text than fits, even in small letters. */ cut: number };

const PAD = mm(5), LARGE = 17, SMALL = 7;

/** Writes text in the middle of a box, as large as fits. Returns false when some had to be left out. */
function middle(sheet: Sheet, page: number, text: string, x: number, y: number, w: number, h: number, bold: boolean): boolean {
  const style = (size: number): TextStyle => ({ size, leading: 1.25, bold, align: "center" });
  const room = h - PAD * 2, wide = w - PAD * 2;
  let size = LARGE;
  while (size > SMALL && sheet.heightOf(text, style(size), wide) > room) size--;
  let lines = sheet.layout(text, style(size), wide);
  const line = sheet.lineHeight(style(size));
  const most = Math.max(1, Math.floor(room / line + 0.01));
  const whole = lines.length <= most;
  lines = lines.slice(0, most);
  sheet.draw(page, lines, x + PAD, y + (h - lines.length * line) / 2, wide, style(size));
  return whole;
}

export async function renderCards(deck: Deck, way: Way, paper: "a4" | "letter", load?: FontLoader): Promise<BuiltCards> {
  const size = paper === "letter" ? LETTER : A4;
  const margin = mm(10);
  const rows = 4, w = (size[0] - margin * 2) / 2, h = (size[1] - margin * 2) / rows;
  const cut = new Set<number>();
  const built = await buildPdf({ family: "lato", size, top: 0, bottom: 0, title: `${deck.name} flashcards`, load }, (sheet) => {
    cut.clear();
    const grid = (page: number, fold: boolean) => {
      for (let i = 0; i <= rows; i++) sheet.rule(page, margin, margin + i * h, w * 2, "#999999", 0.5);
      for (let i = 0; i <= 2; i++) {
        const x = margin + i * w;
        // The dashed line is for folding, the others for cutting.
        for (let r = 0; r < rows; r++) {
          const y = margin + r * h;
          if (fold && i === 1) for (let d = 0; d < h; d += 6) sheet.rect(page, x - 0.25, y + d, 0.5, 3, "#999999");
          else sheet.rect(page, x - 0.25, y, 0.5, h, "#999999");
        }
      }
    };
    const put = (page: number, i: number, text: string, col: number, row: number, bold: boolean) => {
      if (!middle(sheet, page, text, margin + col * w, margin + row * h, w, h, bold)) cut.add(i);
    };
    deck.cards.forEach((c, i) => {
      if (way === "fold") {
        const page = Math.floor(i / rows), row = i % rows;
        sheet.page(page);
        if (!row) grid(page, true);
        put(page, i, c.q, 0, row, true);
        put(page, i, c.a, 1, row, false);
        return;
      }
      const page = Math.floor(i / (rows * 2)) * 2, at = i % (rows * 2), col = at % 2, row = Math.floor(at / 2);
      sheet.page(page + 1);
      // Only the front gets lines. Printers rarely line up both sides exactly, so lines on the back would show.
      if (!at) grid(page, false);
      put(page, i, c.q, col, row, true);
      // The paper turns over along its long side, so left and right swap.
      put(page + 1, i, c.a, 1 - col, row, false);
    });
  });
  return { ...built, cut: cut.size };
}
