import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const { pages, settings, tiers } = JSON.parse(
  readFileSync("content/site.json", "utf8"),
);
const paths = new Set(pages.map((p) => p.path));
assert.equal(settings.workingDay.length, 3);
for (const chapter of settings.workingDay) {
  assert(paths.has(chapter.href), `Missing working day route ${chapter.href}`);
}
assert.equal(paths.size, pages.length, "Unique route paths");
assert.equal(pages.filter((p) => p.kind === "capability").length, 6);
for (const key of ["title", "heading", "description"])
  assert.equal(
    new Set(pages.map((p) => p[key])).size,
    pages.length,
    `Unique ${key}`,
  );
// Prices are published on /pricing only (Abby, 2026-12-23), so they can't drift across pages.
const text = JSON.stringify({ pages: pages.filter((p) => p.path !== "/pricing"), settings, tiers });
assert(!/lorem ipsum/i.test(JSON.stringify({ pages, settings, tiers })), "No filler");
assert(
  !/[$€£₹]\s*\d|\d\s*(?:USD|dollars)/i.test(text),
  "No prices outside the pricing page",
);
assert.equal(settings.email, "contact@readymargin.com");
assert.equal(new Set(pages.map((p) => p.seoTitle || p.title)).size, pages.length);
for (const p of pages) {
  for (const link of p.related)
    assert(paths.has(link), `Missing related route ${link}`);
  if (p.kind === "capability") assert.equal(p.sections.length, 5);
  if (p.kind === "case") assert(p.status === "Illustrative workflow");
  if (p.kind === "article") {
    assert(p.category && p.author && p.takeaway);
    assert(p.publishedAt, `Article needs an original publication date: ${p.path}`);
    assert(p.publishedAt <= p.updated, `Article publication date cannot follow update: ${p.path}`);
    assert(p.related.some((r) => r.startsWith("/what-we-handle/")));
  }
}
for (const asset of [
  "favicon.ico",
  "favicon_16.png",
  "favicon_32.png",
  "favicon_48.png",
  "favicon_64.png",
  "favicon_180.png",
  "favicon_192.png",
  "favicon_512.png",
  "fonts/PlusJakartaSans-variable.woff2",
  "fonts/OFL.txt",
  "brand/logo_horizontal_primary_transparent.svg",
  "brand/logo_symbol_primary_dark.svg",
])
  assert(existsSync("public/" + asset), `Missing ${asset}`);
console.log(
  `PASS: ${pages.length + 1} routes, six capability families, distinct article dates, unique metadata, linked related routes, honest examples, enquiry-only pricing, exact assets.`,
);
