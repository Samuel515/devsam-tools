// POST /tools/bank-statement-converter/api/interest counts people who would pay for Pro.
// This is the only thing the converter ever sends, and only when someone presses the button.
// Body: { id: <random UUID kept by the browser>, email?: string }. Sending the same id again only adds the email.

type Env = {
  DB: { prepare(sql: string): { bind(...values: unknown[]): { run(): Promise<unknown> } } };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const EMAIL = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (!url.pathname.endsWith("/api/interest")) return reply(404);
    if (request.method !== "POST") return reply(405);
    if (request.headers.get("Origin") !== url.origin) return reply(403);
    // The address is only used for this check and isn't stored.
    const { success } = await env.LIMIT.limit({ key: request.headers.get("CF-Connecting-IP") ?? "unknown" });
    if (!success) return reply(429);

    const text = await request.text();
    if (text.length > 1000) return reply(413);
    let body: { id?: unknown; email?: unknown } | null;
    try {
      body = JSON.parse(text);
    } catch {
      return reply(400);
    }
    const id = body?.id;
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : null;
    if (typeof id !== "string" || !UUID.test(id)) return reply(400);
    if (email !== null && (email.length > 254 || !EMAIL.test(email))) return reply(400);

    await env.DB.prepare("INSERT INTO interest (id, email) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET email = COALESCE(excluded.email, email)")
      .bind(id, email)
      .run();
    return reply(204);
  },
};
