import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DigitalCard } from "../src/components/discounts/console";
import { DiscountExpiryReminders } from "../src/components/discounts/expiry-reminders";
import { DiscountsNavigation } from "../src/components/discounts/navigation";
import { DiscountsTeamSwitch } from "../src/components/discounts/team-switch";
import { discountsScopedHref, discountsTeam } from "../src/lib/discounts/discovery";
import { membershipExpiry, type DiscountMember } from "../src/lib/discounts/contracts";

const org = "11111111-1111-4111-8111-111111111111";
const team = "22222222-2222-4222-8222-222222222222";
const sibling = "33333333-3333-4333-8333-333333333333";
const expired: DiscountMember = {
  id: org, display_id: "BBD-DISPOSABLE", name: "Synthetic membership", display_name: "Synthetic holder",
  subject_type: "person", base_source_id: null, cards: [], sources: [],
  effective: { available: false, state: "expired", tier: null, source: null, starts_at: null,
    ends_at: null, source_id: null, country: "US", region: "VA", market: "Synthetic market" },
};

test("Discounts team switch uses only supplied current team choices and preserves the organization context", () => {
  const html = renderToStaticMarkup(createElement(DiscountsTeamSwitch, {
    organizationId: org,
    teamId: team,
    teams: [{ id: team, name: "Falcons" }, { id: sibling, name: "Wildcats" }],
  }));
  assert.match(html, /name="team"/);
  assert.match(html, new RegExp(`value="${team}" selected="">Falcons`));
  assert.match(html, new RegExp(`value="${sibling}">Wildcats`));
  assert.match(html, /All my coverage/);
  assert.match(html, new RegExp(`name="org" value="${org}"`));
});

test("Discounts navigation retains organization and team on every destination", () => {
  const html = renderToStaticMarkup(createElement(DiscountsNavigation, {
    active: "near-me", organizationId: org, teamId: team,
  }));
  assert.equal((html.match(new RegExp(`org=${org}&amp;team=${team}`, "g")) ?? []).length, 5);
  assert.equal(discountsScopedHref("/app/boss-bucks/deals?range=local#merchant-directory", org, team),
    `/app/boss-bucks/deals?range=local&org=${org}&team=${team}#merchant-directory`);
});

test("Discounts team selection distinguishes clear selection from malformed scope", () => {
  assert.equal(discountsTeam(team), team);
  assert.equal(discountsTeam(""), undefined);
  assert.equal(discountsTeam(undefined), undefined);
  assert.equal(discountsTeam([team, sibling]), null);
  assert.equal(discountsTeam("bogus"), null);
});

test("DX12 expired cards show the last valid expiry when effective access has ended", () => {
  const source = { kind: "supporter_gift", tier: "local" as const, starts_at: "2025-12-01T00:00:00Z",
    ends_at: "2026-12-01T00:00:00Z", revoked: false };
  const membership = { ...expired, sources: [
    { ...source, ends_at: "2026-12-02T00:00:00Z", revoked: true }, source,
    { ...source, ends_at: "2026-11-30T00:00:00Z" },
    { ...source, starts_at: "2098-01-01T00:00:00Z", ends_at: "2099-01-01T00:00:00Z" },
  ] };
  assert.equal(membershipExpiry(membership, Date.parse("2026-12-27T00:00:00Z")), source.ends_at);
  const html = renderToStaticMarkup(createElement(DigitalCard, { membership }));
  assert.match(html, /Expired on Dec 1, 2026 \(UTC\)/);
  assert.doesNotMatch(html, /Not active through Not active/);
  assert.match(renderToStaticMarkup(createElement(DigitalCard, { membership: expired })), /Expiry date unavailable/);
});

test("expired memberships expose an exact read-only renewal path", () => {
  const html = renderToStaticMarkup(createElement(DigitalCard, { membership: expired }));
  assert.match(html, /discount-card-inactive/);
  assert.match(html, new RegExp(`membership=${org}&amp;renewal=info#membership-renewal`));
  assert.match(html, /Renewal information/);
  const current = { ...expired, effective: { ...expired.effective, available: true, state: "active", tier: "local" as const } };
  assert.doesNotMatch(renderToStaticMarkup(createElement(DigitalCard, { membership: current })), /Renewal information/);
});

test("reminder preference defaults to a clear opt-in and claims no push delivery", () => {
  const html = renderToStaticMarkup(createElement(DiscountExpiryReminders, { enabled: false, onChange: async () => {} }));
  assert.match(html, /Turn on expiry reminders/);
  assert.match(html, /name="enabled" value="yes"/);
  assert.match(html, /each day in the final week/);
  assert.match(html, /Push delivery is currently unavailable/);
});

test("reminder preference supports explicit opt-out and no form when unavailable", () => {
  const onChange = async () => {};
  const enabled = renderToStaticMarkup(createElement(DiscountExpiryReminders, { enabled: true, onChange }));
  assert.match(enabled, /Turn off expiry reminders/);
  assert.match(enabled, /name="enabled" value="no"/);
  const unavailable = renderToStaticMarkup(createElement(DiscountExpiryReminders, { enabled: null, onChange }));
  assert.match(unavailable, /Your reminder preference is unavailable/);
  assert.doesNotMatch(unavailable, /<form/);
});
