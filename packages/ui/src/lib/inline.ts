// Turns guide text into safe HTML. Supports `code`, **bold** and [text](url). Everything else is escaped.
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function inline(text: string): string {
  // Code spans are held aside so their contents aren't read as bold or links.
  const codes: string[] = [];
  const held = text.replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(c) - 1}\u0000`);
  return escape(held)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\u0000(\d+)\u0000/g, (_, i: string) => `<code>${escape(codes[Number(i)]!)}</code>`);
}
