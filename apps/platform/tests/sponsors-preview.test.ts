import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SponsorPreview } from "../src/components/sponsors/preview";
import { emptyAdminView, type AdminViewData } from "../src/lib/admin/contracts";
import type { MerchantData, Offer } from "../src/lib/merchants/contracts";
import { sponsorOrganizations, sponsorScope } from "../src/lib/sponsors/preview";

const orgA = { id: "aaaa0000-0000-4000-8000-000000000001", label: "Synthetic Org A" };
const orgB = { id: "bbbb0000-0000-4000-8000-000000000002", label: "Synthetic Org B" };
const manager = { ...orgA, status: "active", operations: ["organization.update"], fields: { slug: "private-a" } };
const member = { ...orgB, status: "active", operations: [], fields: {} };
const data: AdminViewData = {
  ...emptyAdminView,
  person: { id: "cccc0000-0000-4000-8000-000000000003", label: "Operator" },
  provisioned: true,
  organizations: [member, manager],
};

test("sponsor preview rejects non-platform and malformed scopes before reading data", async () => {
  const fail = async () => assert.fail("Unexpected database read");
  for (const surface of [undefined, "bossplus", "other"]) {
    assert.deepEqual(sponsorOrganizations(surface, data), []);
    assert.equal(await sponsorScope(surface, orgA.id, fail), null);
  }
  for (const invalid of [null, "", "org-a", [orgA.id], [orgA.id, orgB.id]]) {
    assert.equal(await sponsorScope("platform", invalid, fail), null);
  }
});

test("sponsor access requires current per-organization authority and a matching server context", async () => {
  for (const unavailable of [
    { accessDenied: true }, { unavailable: true }, { person: null }, { provisioned: false },
    { organizations: [{ ...manager, status: "inactive" }] },
    { organizations: [member], operations: ["organization.update"] },
  ]) {
    assert.equal(await sponsorScope("platform", undefined, async () => ({ ...data, ...unavailable })), null);
  }
  const read = async (id?: string) => ({ ...data, organizationId: id ?? null });
  assert.equal(await sponsorScope("platform", orgB.id, read), null);
  assert.equal(await sponsorScope("platform", orgA.id, async () => data), null);
  for (const input of [undefined, orgA.id, orgA.id.toUpperCase()]) {
    assert.deepEqual(await sponsorScope("platform", input, read), { selected: orgA, organizations: [orgA] });
  }
});

function offer(id: string, title: string): Offer {
  return {
    id, family_id: id, terms: { title, description: "", offer_type: "percentage_off", discount_bps: 100,
      qualification: "none", exclusions: "", stacking: "none" },
    weekly_special: false, weekdays: [], starts_at: "2026-12-01", ends_at: "2026-12-31",
    usage_limit: null, reset_period: "promotion",
  };
}

function render(catalog: MerchantData) {
  return renderToStaticMarkup(createElement(SponsorPreview, { selected: orgA, organizations: [orgA], catalog }));
}

test("sponsored and advertising examples are separately labeled and never mixed into organic discovery", () => {
  const html = render({ offers: [offer("1", "Zeta"), offer("2", "Alpha")] });
  const [placements, organic] = html.split('<section class="admin-section" aria-labelledby="organic">');
  assert.equal((placements.match(/<details/g) ?? []).length, 2);
  assert.match(placements, /Sponsored · Sample/);
  assert.match(placements, /Advertisement · Sample/);
  assert.doesNotMatch(placements, /Zeta|Alpha/);
  assert.doesNotMatch(organic, /Harbor Sports Supply|Fieldside Café/);
  assert.match(organic, /<li>Zeta<\/li><li>Alpha<\/li>/);
  assert.match(organic, /href="\/app\/boss-bucks\/deals"/);
  assert.doesNotMatch(html, /<form|<script|<iframe|<img|https?:\/\//);
});

test("sponsor samples never fill empty, restricted or unavailable member results", () => {
  assert.match(render({ offers: [] }), /No eligible offers/);
  for (const gate of [{ restricted: true }, { unavailable: true }]) {
    const html = render({ ...gate, offers: [offer("1", "Hidden offer")] });
    assert.match(html, /Member offers are unavailable/);
    assert.doesNotMatch(html, /Hidden offer/);
  }
});
