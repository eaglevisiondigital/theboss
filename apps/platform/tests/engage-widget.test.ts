import assert from "node:assert/strict";
import test from "node:test";
import { renderWidget, widgetOrigin } from "../src/lib/engage/widget";

const organization_id = "a1200000-0000-4000-8000-000000000020";
const offering_id = "a1200000-0000-4000-8000-000000000021";
const origin = "https://sports.example.org";

test("iframe response permits the exact configured origin and escapes title and event text", async () => {
  const response = renderWidget({ organization_id, origin, kind: "schedule", label: "<Synthetic>", items: [
    { label: 'Game <script>alert("x")</script>', start: "2026-11-30T02:00:00Z", status: "canceled" },
  ] });
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-security-policy") ?? "", /frame-ancestors https:\/\/sports\.example\.org$/);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const html = await response.text();
  assert.match(html, /&lt;Synthetic&gt;/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Canceled/);
  assert.doesNotMatch(html, /<script>/);
});

test("standings table uses team totals and registration uses a controlled top-level handoff", async () => {
  const standings = await renderWidget({ organization_id, origin, kind: "standings", label: "Synthetic division",
    items: [{ label: "Synthetic Falcons", rank: 1, wins: 2, losses: 0, ties: 1 }] }).text();
  assert.match(standings, /<td>1<\/td><th scope="row">Synthetic Falcons<\/th><td>2<\/td><td>0<\/td><td>1<\/td>/);
  const registration = await renderWidget({ organization_id, origin, kind: "registration", label: "Synthetic program",
    items: [{ label: "Synthetic program", offering_id }] }).text();
  assert.ok(registration.includes(`/app/registrations?org=${organization_id}&amp;offering=${offering_id}`));
  assert.match(registration, /target="_blank" rel="noopener noreferrer"/);
  assert.doesNotMatch(registration, /<form|checkout/);
});

test("standings preserve signed whole adjustments and distinguish missing values from zero", async () => {
  const html = await renderWidget({ organization_id, origin, kind: "standings", label: "Synthetic division",
    items: [{ label: "Owls", rank: 1, wins: -1, losses: 0, ties: null },
      { label: "Falcons", rank: null, wins: true, losses: 1.5 }] }).text();
  assert.match(html, /<td>-1<\/td><td>0<\/td><td>Unavailable<\/td>/);
  assert.equal(html.match(/<td>Unavailable<\/td>/g)?.length, 5);
  assert.doesNotMatch(html, /NaN/);
});

test("unknown or improperly scoped widgets cannot be framed", () => {
  for (const invalid of ["https://*.example.org", "https://example.org/path", "https://example.org;script-src *", "https://example..org", "http://example.org"]) {
    assert.equal(widgetOrigin(invalid), null);
    const response = renderWidget({ organization_id, origin: invalid, kind: "schedule", label: "Synthetic", items: [] });
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("content-security-policy"), "frame-ancestors 'none'");
  }
  assert.equal(renderWidget(null).status, 404);
});
