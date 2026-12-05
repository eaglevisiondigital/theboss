import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { HouseholdViewerPanel, TeamFollowingPanel } from "../src/components/engage-family/access";
import { TeamGearCatalog } from "../src/components/engage-family/team-gear";
import { decodeFollowTeams, decodeHouseholdViewers, decodeViewerSchedule, familyAccessActionPath,
  parseFamilyAccessMutation, type HouseholdViewers } from "../src/lib/engage-family/contracts";

const id = "00000000-0000-4000-8000-000000000007";
const recipient = "00000000-0000-4000-8000-000000000008";
const input = (fields: Record<string, string>) => parseFamilyAccessMutation(new URLSearchParams(fields));

test("E5 invite intake binds exact subject and recipient relationship records", () => {
  assert.deepEqual(input({ action: "issue", subject: id, recipient }), {
    kind: "viewers", command: { p_action: "issue", p_subject: id, p_recipient: recipient },
  });
  assert.equal(input({ action: "issue", subject: id, recipient: id }), null);
  assert.equal(input({ action: "issue", subject: id, recipient: "self-asserted@example.invalid" }), null);
  assert.equal(input({ action: "issue", subject: id, recipient, role: "guardian" }), null);
});

test("E5 accepts only scoped viewer and follow mutations through the signed form contract", () => {
  assert.deepEqual(input({ action: "accept", invitation: id }), { kind: "viewers", command: { p_action: "accept", p_invitation: id } });
  assert.deepEqual(input({ action: "unfollow", team: id }), { kind: "teams", command: { p_action: "unfollow", p_team: id } });
  assert.equal(input({ action: "revoke", invitation: "undefined" }), null);
  assert.equal(input({ action: "gear", team: id }), null);
  assert.equal(input({ action: "follow", team: id, household: recipient }), null);
  assert.equal(parseFamilyAccessMutation(new URLSearchParams(`action=follow&team=${id}&team=${recipient}`)), null);
});

test("E5 projections discard contact, management and private event fields", () => {
  const access = decodeHouseholdViewers({ subjects: [{ id, name: "Dependent", household: null, recipients: [
    { id: recipient, name: "Viewer", kind: "grandparent", email: "private@example.invalid" },
  ] }], invitations: [] });
  assert.deepEqual(access?.subjects[0], { id, name: "Dependent", household: "Household", recipients: [
    { id: recipient, name: "Viewer", kind: "grandparent" },
  ] });
  const event = { title: "Practice", team: "Owls", starts: "2026-12-04T00:00:00Z", ends: "2026-12-04T01:00:00Z", status: "scheduled" };
  assert.deepEqual(decodeViewerSchedule({ events: [{ ...event, instructions: "internal", person_id: recipient }] }), [event]);
  assert.equal(decodeViewerSchedule({ events: [{ ...event, starts: "invalid" }] }), null);
});

test("E5 shows active codes to the issuer and schedules to the accepted viewer", () => {
  const invitation = { id, household: "Household A", recipient: "Recipient", subject: "Dependent", kind: "grandparent" as const };
  const page = (current: HouseholdViewers["invitations"][number]) => renderToStaticMarkup(createElement(HouseholdViewerPanel,
    { access: { subjects: [], invitations: [current] } }));
  const expiresAt = "2026-12-05T15:15:00Z";
  const pending = page({ ...invitation, issuedByMe: true, status: "pending", expiresAt });
  assert.ok(pending.includes(`<code>${id}</code>`));
  assert.match(pending, /Revoke access/);
  assert.doesNotMatch(pending, /View shared schedule/);
  const expired = decodeHouseholdViewers({ subjects: [], invitations: [
    { ...invitation, issued_by_me: true, status: "expired", expires_at: expiresAt },
  ] });
  assert.ok(expired);
  const expiredPage = page(expired.invitations[0]);
  assert.match(expiredPage, /viewer · expired/);
  assert.doesNotMatch(expiredPage, /Share this code|Revoke access|<code/);
  const accepted = page({ ...invitation, issuedByMe: false, status: "accepted" });
  assert.doesNotMatch(accepted, /<code/);
  assert.match(accepted, /View shared schedule/);
  assert.match(accepted, /Remove my viewer access/);
});

test("supporter follow and unfollow use one signed action with an accessible team label", () => {
  const teams = decodeFollowTeams({ teams: [{ id, name: "Owls", followed: true }, { id: recipient, name: "Hawks", followed: false }] });
  const html = renderToStaticMarkup(createElement(TeamFollowingPanel, { teams }));
  assert.ok(html.includes(`action="${familyAccessActionPath}"`));
  assert.match(html, /aria-label="Unfollow Owls"/);
  assert.match(html, /aria-label="Follow Hawks"/);
  assert.doesNotMatch(html, /\/engage\//);
});

test("the Engage gear catalog shows existing variants with no cart or order action", () => {
  const html = renderToStaticMarkup(createElement(TeamGearCatalog, { team: "Owls" }));
  assert.match(html, /Team gear for Owls/);
  assert.match(html, /BOSS Tee/);
  assert.match(html, /BOSS Cap/);
  assert.doesNotMatch(html, /<form|<button|checkout|add.to.cart/i);
});
