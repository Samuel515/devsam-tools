/** Whether any of a tool's words contain the query. An empty query matches everything. */
export function matches(t: { name: string; short: string; tagline: string; category: string; keywords: string[] }, query: string): boolean {
  const q = query.trim().toLowerCase();
  return [t.name, t.short, t.tagline, t.category, ...t.keywords].some((x) => x.toLowerCase().includes(q));
}
