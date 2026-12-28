import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { GroupedRankings } from "../src/components/money-board/rankings";
import { EndFundraiser } from "../src/components/fundraising/end-fundraiser";
import { parseFundraisingCommand } from "../src/lib/fundraising/input";
import {
  fundraisingReportCsv, fundraisingReportHref, fundraisingReportQuery, parseFundraisingReportFilters,
} from "../src/lib/fundraising/report";

const org = "11111111-1111-4111-8111-111111111111";
const campaign = "22222222-2222-4222-8222-222222222222";
const team = "33333333-3333-4333-8333-333333333333";
const fundraiser = "44444444-4444-4444-8444-444444444444";
const metrics = { confirmed_gross_minor: "2500", contribution_count: "1", average_minor: "2500" };
const report = {
  campaign: "Fall, \"Team\" drive",
  currency: "USD",
  summary: { scope: "Club", board_state: "published", ...metrics },
  participants: [{ scope: "Falcons", participant_display: " \t=2+3", board_state: null, email: "hidden@example.invalid", ...metrics }],
  next_cursor: fundraiser,
};

test("FR13 grouped supporter rankings honor public eligibility, order and campaign currency", () => {
  const team = { kind: "team" as const, name: "River Hawks", raised_minor: 7500 };
  const person = { kind: "participant" as const, name: "Casey R.", raised_minor: 5000 };
  const render = (entries: (typeof person | typeof team)[]) =>
    renderToStaticMarkup(createElement(GroupedRankings, { entries, currency: "USD" }));
  const html = render([team, person]);
  assert.match(html, /River Hawks.*team.*\$75\.00.*Casey R\..*participant.*\$50\.00/);
  assert.doesNotMatch(render([team]), /Casey/);
  assert.equal(render([]), "");
  assert.equal(render([{ ...person, name: "" }]), "");
});

test("fundraising report keeps the exact organization, campaign, team and cursor", () => {
  const filters = { org, campaign, team, after: fundraiser };
  const href = fundraisingReportHref(filters);
  const parsed = parseFundraisingReportFilters(new URL(href, "https://example.invalid").searchParams);
  assert.deepEqual(parsed, filters);
  assert.deepEqual(fundraisingReportQuery(parsed!), {
    organization_id: org, campaign_id: campaign, team_id: team, after: fundraiser,
  });
});

test("fundraising report rejects ambiguous, invalid and finance parameter overrides", () => {
  for (const input of [
    `org=${org}`,
    `org=${org}&campaign=${campaign}&team=${team}&team=${team}`,
    `org=${org}&campaign=${campaign}&team=wrong`,
    `org=${org}&campaign=${campaign}&financial=true`,
  ]) assert.equal(parseFundraisingReportFilters(new URLSearchParams(input)), null);
});

test("fundraising CSV quotes fields and neutralizes formula-leading display names", () => {
  const csv = fundraisingReportCsv(report);
  assert.equal(csv?.next, fundraiser);
  assert.match(csv!.body, /"Fall, ""Team"" drive"/);
  assert.match(csv!.body, /"' \t=2\+3"/);
  assert.match(csv!.body, /"2500","1","2500"/);
  assert.equal(csv!.body.split("\r\n").length, 4);
  assert.doesNotMatch(csv!.body, /hidden@example/);
});

test("fundraising CSV fails closed on malformed or unbounded projections", () => {
  assert.equal(fundraisingReportCsv({ ...report, next_cursor: "invalid" }), null);
  assert.equal(fundraisingReportCsv({ ...report, participants: Array(51).fill(report.participants[0]) }), null);
  assert.equal(fundraisingReportCsv({ ...report, summary: { ...report.summary, confirmed_gross_minor: "=2+3" } }), null);
});

const control = {
  campaign: { id: campaign, status: "active", can_manage: true },
  fundraiser: { id: fundraiser, name: "Synthetic participant", status: "pending" },
  family: false,
  busy: false,
  onEnd: async () => {},
};

test("staff terminate an eligible fundraiser through an explicit confirmation control", () => {
  const html = renderToStaticMarkup(createElement(EndFundraiser, control));
  assert.match(html, /<summary>End fundraiser for Synthetic participant<\/summary>/);
  assert.match(html, /Confirm end fundraiser/);
  assert.match(html, /revokes the participant/);
});

test("family, read-only staff and ended campaign or participant views omit termination", () => {
  for (const props of [
    { ...control, family: true },
    { ...control, campaign: { ...control.campaign, can_manage: false } },
    { ...control, campaign: { ...control.campaign, status: "archived" } },
    { ...control, fundraiser: { ...control.fundraiser, status: "ended" } },
  ]) assert.equal(renderToStaticMarkup(createElement(EndFundraiser, props)), "");
});

test("termination requires both exact identifiers and rejects additional input", () => {
  const command = { action: "fundraiser.end", request_id: team, input: { campaign_id: campaign, fundraiser_id: fundraiser } };
  assert.deepEqual(parseFundraisingCommand(command), command);
  assert.equal(parseFundraisingCommand({ ...command, input: { campaign_id: campaign } }), null);
  assert.equal(parseFundraisingCommand({ ...command, input: { ...command.input, organization_id: org } }), null);
});
