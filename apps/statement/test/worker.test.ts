import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "../worker.ts";

const URL_ = "https://devsamtools.com/bank-statement-converter/api/interest";
const id = "3f2b8c1e-0a4d-4c55-9b1a-1234567890ab";

async function call(body: unknown, { origin = "https://devsamtools.com", method = "POST", allowed = true } = {}) {
  const saved: unknown[][] = [];
  const env = {
    DB: { prepare: () => ({ bind: (...v: unknown[]) => ({ run: async () => saved.push(v) }) }) },
    LIMIT: { limit: async () => ({ success: allowed }) },
  };
  const request = new Request(URL_, { method, headers: { Origin: origin }, body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined });
  return { status: (await worker.fetch(request, env)).status, saved };
}

test("counts a click, with or without an email", async () => {
  assert.deepEqual(await call({ id }), { status: 204, saved: [[id, null]] });
  assert.deepEqual(await call({ id, email: " Someone@Example.com " }), { status: 204, saved: [[id, "someone@example.com"]] });
});

test("refuses anything else without saving", async () => {
  const cases: [number, unknown, object?][] = [
    [400, "not json"],
    [400, "null"],
    [400, {}],
    [400, { id: "1" }],
    [400, { id, email: "nope" }],
    [400, { id, email: "" }],
    [413, { id, email: "a".repeat(1000) + "@example.com" }],
    [403, { id }, { origin: "https://example.com" }],
    [405, null, { method: "GET" }],
    [429, { id }, { allowed: false }],
  ];
  for (const [status, body, options] of cases) assert.deepEqual(await call(body, options), { status, saved: [] }, JSON.stringify(body)?.slice(0, 60));
});
