import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HouseholdViewerPanel, TeamFollowingPanel } from "../src/components/engage-family/access";
import { TeamGearCatalog } from "../src/components/engage-family/team-gear";
import { HouseholdCalendar } from "../src/components/family-hub/household-calendar";
import { catalog } from "../src/lib/commerce/catalog";
import { decodeFollowTeams, type HouseholdViewers } from "../src/lib/engage-family/contracts";
import { previewViewerAccess } from "../src/lib/engage-family/viewer-preview";
import { emptyFamilyHub } from "../src/lib/family-hub/input";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const household = id(1), child = id(2), org = id(3), invitation = id(4);

test("S14 Platform previews all six sample gear choices with exact prices and no transaction controls", () => {
  const render = (previewSurface?: string) => renderToStaticMarkup(createElement(TeamGearCatalog, {
    team: "Hawks", previewSurface,
  }));
  const html = render("platform");
  assert.equal(html.match(/<select/g)?.length, 2);
  assert.equal(html.match(/<option/g)?.length, 6);
  for (const product of catalog) {
    assert.ok(html.includes(product.name + " variant and price"));
    for (const variant of product.variants) {
      assert.ok(html.includes(`value="${variant.sku}"`));
      assert.ok(html.includes(variant.label + (product.slug === "boss-cap" ? " · $18.00" : " · $20.00")));
    }
  }
  assert.doesNotMatch(html, /<form|<button|<a |checkout|wallet|cart|tender/i);
  assert.doesNotMatch(render() + render("bossplus"), /<select/);
});

test("S14 following never grants gear or team room access through a supporter projection", () => {
  for (const followed of [false, true]) {
    const teams = decodeFollowTeams({ teams: [{ id: org, name: "Hawks", followed, gear: true, manage: true }] });
    assert.deepEqual(teams, [{ id: org, name: "Hawks", followed }]);
    const html = renderToStaticMarkup(createElement(TeamFollowingPanel, { teams }));
    assert.ok(html.includes(`value="${followed ? "unfollow" : "follow"}"`));
    assert.doesNotMatch(html, /gear|\/engage|manage/);
    const preview = renderToStaticMarkup(createElement(TeamFollowingPanel, { teams, previewSurface: "platform" }));
    assert.match(preview, /gear require separate access/);
    assert.doesNotMatch(preview, /href=|value="gear"|\/engage/);
  }
});

test("S15 week navigation retains the selected dependent and deduplicates only the same occurrence", () => {
  const event = {
    event_id: id(5), occurrence_key: "2026-12-14T13:00:00", title: "Practice", start_at: "2026-12-14T13:00:00Z",
    end_at: "2026-12-14T14:00:00Z", status: "scheduled", timezone: "UTC", all_day: false,
  };
  const data = {
    ...emptyFamilyHub, households: [{ id: household, name: "Oak" }, { id: id(6), name: "Oak" }], household_id: household,
    occurrences: [event, { ...event }, { ...event, occurrence_key: "2026-12-15T13:00:00", start_at: "2026-12-15T13:00:00Z" },
      { ...event, event_id: id(7) }],
  };
  const html = renderToStaticMarkup(createElement(HouseholdCalendar, { data, date: "2026-12-16", org, child, previewSurface: "platform" }));
  assert.equal(html.match(/Practice/g)?.length, 3);
  for (const date of ["2026-12-09", "2026-12-23"]) {
    assert.ok(html.includes(`date=${date}&amp;household=${household}&amp;org=${org}&amp;child=${child}`));
  }
  assert.doesNotMatch(html, /name="child"/);
});

const issued = Date.parse("2026-12-16T10:00:00Z");
const expiry = issued + 15 * 60_000;
const invite = { id: invitation, recipient: "Viewer", subject: "Player", household: "Oak",
  issuedByMe: true, status: "pending" as const, kind: "family" as const, expiresAt: new Date(expiry).toISOString() };
const events = ["Training", "Scrimmage"].map((title, index) => ({
  title, team: "Hawks", starts: `2026-12-2${index}T13:00:00Z`, ends: `2026-12-2${index}T14:00:00Z`, status: "scheduled",
}));
const renderViewer = (invitations: HouseholdViewers["invitations"], now: number, selected?: string) =>
  renderToStaticMarkup(createElement(HouseholdViewerPanel, previewViewerAccess({ subjects: [], invitations }, events, selected, now)));

test("S15 pending share code disappears at the exact 15-minute boundary even with stale read data", () => {
  assert.match(renderViewer([invite], expiry - 1), /<code>/);
  const expired = renderViewer([invite], expiry);
  assert.match(expired, /viewer · expired/);
  assert.doesNotMatch(expired, /<code>|Revoke access/);
});

test("S15 accepted viewer retains both events beyond code expiry and loses both after withdrawal", () => {
  const accepted = { ...invite, status: "accepted" as const, issuedByMe: false };
  const rendered = renderViewer([accepted], expiry + 1, invitation);
  assert.match(rendered, /Training/);
  assert.match(rendered, /Scrimmage/);
  assert.doesNotMatch(rendered, /<code>|Wallet/);
  for (const denied of [renderViewer([], expiry, invitation), renderViewer([accepted], expiry, id(8)),
    renderViewer([{ ...accepted, issuedByMe: true }], expiry, invitation),
    renderViewer([{ ...accepted, status: "revoked" }], expiry, invitation)]) {
    assert.doesNotMatch(denied, /Training|Scrimmage/);
    assert.match(denied, /schedule is unavailable/);
  }
});

test("gear prices raise the dollar sign and keep each native menu label intact", () => {
  const preview = renderToStaticMarkup(createElement(TeamGearCatalog, { team: "Hawks", previewSurface: "platform" }));
  const list = renderToStaticMarkup(createElement(TeamGearCatalog, { team: "Hawks" }));
  const raised = /<sup style="font-size:0.5em;vertical-align:super;line-height:0">\$<\/sup>(?:20|18)\.00/g;
  assert.equal(preview.match(raised)?.length, 2);
  assert.equal(list.match(raised)?.length, 6);
  assert.doesNotMatch(preview, /<option[^>]*>[^<]*<sup/);
  for (const product of catalog) {
    for (const variant of product.variants) {
      assert.ok(preview.includes(variant.label + " · $" + (variant.priceMinor / 100).toFixed(2) + "</option>"));
    }
  }
});
