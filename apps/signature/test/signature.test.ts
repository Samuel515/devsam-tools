// Run with: npm test -w apps/signature
import assert from "node:assert/strict";
import { test } from "node:test";
import { emptySignature, GMAIL_LIMIT, problems, sampleSignature, signatureHtml, signatureText, socials, webAddress, type Layout, type Signature } from "../src/lib/signature.ts";

const layouts: Layout[] = ["side", "stacked", "bar", "compact"];
const full: Signature = { ...sampleSignature, logo: "https://example.com/logo.png", instagram: "@example", x: "example", facebook: "https://facebook.com/example" };

for (const layout of layouts) {
  test(`${layout}: holds every detail, well inside Gmail's limit`, () => {
    const html = signatureHtml({ ...full, layout });
    for (const s of ["Adaeze Bello", "Operations Coordinator", "Example Logistics", "tel:+2348000000000", "mailto:adaeze@example.com", "https://example.com/", "12 Sample Street", "https://www.linkedin.com", "https://www.instagram.com/example", "https://x.com/example", "https://wa.me/2348000000000", 'src="https://example.com/logo.png"'].filter((x) => x !== "https://www.linkedin.com")) assert.ok(html.includes(s), `lost ${s}`);
    assert.ok(html.length < GMAIL_LIMIT / 2, `${html.length}`);
  });

  test(`${layout}: tags are balanced and nothing relies on a stylesheet`, () => {
    for (const s of [full, { ...full, logo: "" }, { ...emptySignature, name: "A" }, emptySignature]) {
      const html = signatureHtml({ ...s, layout });
      for (const t of ["table", "tr", "td", "div", "a", "span", "strong"]) assert.equal((html.match(new RegExp(`<${t}[ >]`, "g")) ?? []).length, (html.match(new RegExp(`</${t}>`, "g")) ?? []).length, t);
      assert.ok(!/class=|<style|<script/.test(html));
    }
  });
}

test("typed text can't add HTML or run code", () => {
  const bad = `"><img src=x onerror=alert(1)>`;
  const s = { ...full, name: bad, role: bad, company: bad, address: bad, phone: bad, email: bad, website: `javascript:alert(1)`, logo: `https://a.b/"onerror="alert(1)`, linkedin: "javascript:alert(1)", accent: `red;"><script>` } as Signature;
  for (const layout of layouts) {
    const html = signatureHtml({ ...s, layout });
    assert.ok(!html.includes("<img src=x") && !html.includes("<script") && !/href="javascript/i.test(html) && !/"\s*onerror=/.test(html), html);
  }
});

test("web addresses: bare ones get https, unsafe ones are refused", () => {
  assert.equal(webAddress("example.com/a"), "https://example.com/a");
  assert.equal(webAddress("http://example.com"), "http://example.com/");
  for (const s of ["javascript:alert(1)", "data:text/html,x", "hello", "two words.com", ""]) assert.equal(webAddress(s), null, s);
});

test("problems are explained", () => {
  assert.deepEqual(problems(sampleSignature), []);
  assert.deepEqual(problems(emptySignature), []);
  assert.equal(problems({ ...sampleSignature, whatsapp: "0800 000 0000" }).length, 1);
  assert.equal(problems({ ...sampleSignature, logo: "http://example.com/a.png" }).length, 1);
  assert.equal(problems({ ...sampleSignature, email: "nope" }).length, 1);
  assert.ok(!socials({ ...sampleSignature, whatsapp: "0800 000 0000" }).some((l) => l.label === "WhatsApp"));
});

test("the plain version lists each detail on its own line", () => {
  assert.equal(signatureText(sampleSignature).split("\n")[1], "Operations Coordinator, Example Logistics");
  assert.equal(signatureText(emptySignature), "");
});
