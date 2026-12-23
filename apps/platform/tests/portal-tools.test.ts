import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Staff, Team } from "../src/components/portal/team";
import { portalAccess, recordRsvp, teamDashboard } from "../src/lib/portal/access";
import { previewLedger } from "../src/lib/portal/bucks";
import { ownDealSamples, vendorOffers, visibleVendorOffers } from "../src/lib/portal/catalog";
import { portalPreviewTime } from "../src/lib/portal/fixtures";
import {
  changeTeamTools, familyDrives, getStatsCsv, initialTools, kidStats, scorebook, teamDirectory, type TeamTools,
} from "../src/lib/portal/team-tools";

const now = new Date(portalPreviewTime);
function actor(id: string, tools: TeamTools) {
  const access = portalAccess(teamDirectory(tools), id, now);
  assert.ok(access);
  return access;
}

function write(id: string, tools: TeamTools, action: string, fields: Record<string, string>) {
  const form = new FormData();
  for (const [name, data] of Object.entries(fields)) form.set(name, data);
  form.set("action", "tool-" + action);
  return changeTeamTools(actor(id, tools), tools, form);
}

function staff(id: string, tools: TeamTools) {
  return renderToStaticMarkup(createElement(Staff, { access: actor(id, tools), tools, query: new URLSearchParams() }));
}

function team(id: string, tools: TeamTools, name: string, tab: string) {
  return renderToStaticMarkup(createElement(Team, { access: actor(id, tools), tools, directory: teamDirectory(tools),
    ledger: previewLedger, query: new URLSearchParams({ team: name, tab }), responses: [] }));
}

test("team rosters show people by role and strip all contacts without the team's contact grant", () => {
  const tools = initialTools();
  const roster = team("parent", tools, "owls", "Roster");
  assert.match(roster, /Players.*Mia Lane.*Parents.*Jordan Lane.*Coaches.*Robin West/);
  assert.doesNotMatch(roster, /@/);
  assert.match(team("coach", tools, "owls", "Roster"), /king@example.invalid.*parent@example.invalid.*coach@example.invalid/);
  assert.doesNotMatch(team("coach", tools, "hawks", "Roster"), /@/);
  assert.equal(team("kid", tools, "hawks", "Roster"), "");
});

test("new events reach the guardian calendar and RSVP with Central time and school-year daylight changes", () => {
  const tools = initialTools();
  const event = { teamId: "owls", title: "Extra practice", starts: "2026-12-23T09:00", location: "Court 1" };
  for (const id of ["parent", "kid", "team-admin", "school-admin", "org-admin", "platform-admin"]) {
    assert.equal(write(id, tools, "event", event), false);
  }
  for (const invalid of [{ starts: "2027-02-30T08:30" }, { starts: "2027-03-14T02:30" }, { teamId: "bears" }]) {
    assert.equal(write("coach", tools, "event", { ...event, ...invalid }), false);
  }
  assert.equal(write("coach", tools, "event", event), true);
  assert.equal(write("coach", tools, "event", { ...event, starts: "2027-07-01T09:00" }), true);
  assert.deepEqual(tools.events.map(e => e.starts), ["2026-12-23T15:00:00.000Z", "2027-07-01T14:00:00.000Z"]);
  const data = teamDirectory(tools);
  const next = teamDashboard(data, "parent", "owls", now)?.nextEvent;
  assert.ok(next && next.title === "Extra practice");
  assert.ok(recordRsvp(data, "parent", { teamId: "owls", eventId: next.id, subjectId: "mia", status: "attending" }, now));
  assert.doesNotMatch(team("parent", tools, "bears", "Schedule"), /Extra practice/);
});

test("Engage posts by team members stay within their teams. Only authorized staff can announce", () => {
  const tools = initialTools();
  const post = { teamId: "hawks", message: "Bring water", author: "Not the author" };
  assert.equal(write("kid", tools, "message", post), true);
  assert.equal(write("kid", tools, "message", { ...post, teamId: "bears" }), false);
  assert.equal(write("team-admin", tools, "message", post), false);
  assert.equal(write("parent", tools, "message", { ...post, message: "<script>test</script>" }), true);
  for (const id of ["kid", "parent", "team-admin", "school-admin", "org-admin", "platform-admin"]) {
    assert.equal(write(id, tools, "announce", post), false);
  }
  assert.equal(write("coach", tools, "announce", { ...post, message: "Wear white" }), true);
  const feed = team("parent", tools, "hawks", "Boss Engage");
  assert.match(feed, /Mia Lane · Bring water/);
  assert.match(feed, /Robin West · Wear white/);
  assert.match(feed, /&lt;script&gt;/);
  assert.doesNotMatch(feed, /Not the author|tool-announce|Boss Stats/);
  assert.doesNotMatch(team("kid", tools, "owls", "Team home"), /Bring water|Wear white/);
});

test("scorebook, child stats and sanitized CSV reflect the same per-team game entries", () => {
  const tools = initialTools();
  const data = { teamId: "owls", opponent: '=HYPERLINK("x")', played: "2026-12-21", against: "11",
    "score-mia": "10", "second-mia": "1", "third-mia": "7",
    "score-avery": "8", "second-avery": "5", "third-avery": "6" };
  for (const id of ["parent", "kid", "team-admin", "school-admin", "org-admin", "platform-admin"]) {
    assert.equal(write(id, tools, "score", data), false);
  }
  assert.equal(write("coach", tools, "score", { ...data, teamId: "hawks" }), false);
  assert.equal(write("coach", tools, "score", { ...data, "score-mia": "-4" }), false);
  assert.equal(write("coach", tools, "score", data), true);
  assert.equal(write("coach", tools, "score", data), false);
  const parent = actor("parent", tools);
  const stats = scorebook(parent, tools, "owls");
  assert.ok(stats);
  assert.deepEqual([stats.wins, stats.losses, stats.scored, stats.against], [2, 1, 61, 53]);
  assert.equal(kidStats(parent, tools, "mia").length, 1);
  assert.match(kidStats(parent, tools, "mia")[0].summary, /3 games · 36 points · 12 assists · 15 rebounds/);
  assert.deepEqual(kidStats(parent, tools, "avery"), []);
  assert.deepEqual(kidStats(actor("kid", tools), tools, "mia"), []);
  const csv = getStatsCsv(parent, tools, "owls");
  assert.ok(csv);
  assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
  assert.match(csv, /"Mia Lane","3","36","12","15"/);
  for (const id of ["kid", "school-admin", "platform-admin", "supporter", "parent-empty"]) {
    assert.equal(getStatsCsv(actor(id, tools), tools, "owls"), null);
  }
  assert.equal(getStatsCsv(parent, tools, "hawks"), null);
  assert.equal(getStatsCsv(actor("coach", tools), tools, "bears"), null);
});

test("coach manages active team tags, progress, share links and child-specific supporters", () => {
  const tools = initialTools();
  const post = { teamId: "owls", name: "Travel fund", goal: "1500.25" };
  const parent = () => actor("parent", tools);
  for (const id of ["parent", "kid", "team-admin", "org-admin", "school-admin", "platform-admin"]) {
    assert.equal(write(id, tools, "drive", post), false);
  }
  assert.equal(write("coach", tools, "drive", { ...post, teamId: "bears" }), false);
  assert.equal(write("coach", tools, "drive", post), true);
  const drive = familyDrives(parent(), tools).find(d => d.name === post.name);
  assert.ok(drive && drive.kidId === "mia" && drive.goalCents === 150025 && drive.raisedCents === 0);
  assert.equal(drive.share, "/?view=board&drive=" + drive.id + "&kid=mia");
  assert.deepEqual(drive.donors, []);
  assert.deepEqual(familyDrives(actor("kid", tools), tools), []);
  assert.deepEqual(familyDrives(actor("coach", tools), tools), []);
  assert.match(team("coach", tools, "owls", "Team funds"), /Fundraising total.*\$8,425.00.*Boss Bucks balance.*\$25.00/);
  const status = { teamId: "owls", drive: drive.id, next: "pause" };
  assert.equal(write("coach", tools, "drive-status", { ...status, teamId: "hawks" }), false);
  assert.equal(write("coach", tools, "drive-status", status), true);
  assert.ok(!familyDrives(parent(), tools).some(d => d.id === drive.id));
  assert.equal(write("coach", tools, "drive-status", { ...status, next: "start" }), true);
  assert.ok(familyDrives(parent(), tools).some(d => d.id === drive.id));
  tools.drives.forEach(d => d.active = false);
  assert.ok(!parent().sections.includes("Fundraising"));
});

test("school and organization cases stay inside their scope. Editing season assignments cannot grant roles", () => {
  const tools = initialTools();
  const edit = { teamId: "hawks", assistant: "Casey Park", season: "Spring", compliance: "Reviewed" };
  for (const id of ["coach", "kid", "school-admin", "platform-admin", "team-admin", "parent"]) {
    assert.equal(write(id, tools, "review", edit), false);
  }
  assert.equal(write("org-admin", tools, "review", edit), true);
  const school = staff("school-admin", tools);
  assert.match(school, /North High.*Owls Basketball.*Manage registrations/);
  assert.doesNotMatch(school, /Hawks|Bears|Casey Park|Chargebacks/);
  assert.match(staff("org-admin", tools), /Hawks Soccer.*Spring.*Casey Park.*Reviewed.*Chargebacks/);
  assert.equal(write("school-admin", tools, "review", { ...edit, teamId: "owls" }), true);
  assert.deepEqual(actor("parent-empty", tools).teams, []);
  assert.match(staff("school-admin", tools), /1 of 1 reviewed/);
  const coach = staff("coach", tools);
  assert.match(coach, /Schedule an event.*Post to Engage.*Record stats.*Registrations/);
  assert.equal(coach.match(/Record stats/g)?.length, 1);
});

test("platform pilots, vendor plans and the internal discount catalog use separate scoped commands", () => {
  const tools = initialTools();
  const org = { name: "Example Sports" };
  const update = { category: "Travel", source: "Partner sample" };
  const deal = { name: "Bakery", category: "Local deals", saving: "$1 off cake", city: "Manhattan, KS" };
  for (const id of ["coach", "kid", "school-admin", "team-admin", "parent", "org-admin"]) {
    assert.equal(write(id, tools, "org", org), false);
    assert.equal(write(id, tools, "vendor", update), false);
    assert.equal(write(id, tools, "offer", deal), false);
  }
  assert.equal(write("platform-admin", tools, "org", org), true);
  assert.equal(write("platform-admin", tools, "org", org), false);
  const orgId = tools.organizations.at(-1)!.id;
  assert.equal(write("platform-admin", tools, "pilot", { orgId, pilot: "In review" }), true);
  assert.equal(write("platform-admin", tools, "vendor", { ...update, category: "Local deals" }), false);
  assert.equal(write("platform-admin", tools, "vendor", update), true);
  const before = structuredClone(tools.vendors);
  assert.equal(write("platform-admin", tools, "offer", deal), true);
  assert.deepEqual(tools.vendors, before);
  assert.equal(tools.ownDeals[0].online, false);
  const admin = staff("platform-admin", tools);
  assert.match(admin, /Example Sports · In review/);
  assert.match(admin, /Travel · Partner sample/);
  assert.match(admin, /Bakery/);
  for (const id of ["coach", "school-admin", "org-admin"]) assert.doesNotMatch(staff(id, tools), /Partner sample|Bakery/);
  assert.deepEqual(JSON.parse(JSON.stringify(tools)), tools);
});

test("BOSS inventory can share a category with hidden vendor samples without crossing sources", () => {
  const tools = initialTools();
  const change = (action: string, fields: Record<string, string>) => write("platform-admin", tools, action, fields);
  const vendorSnapshot = structuredClone(vendorOffers);
  const fields = { name: "Team rooms", saving: "10% off", category: "Travel" };
  assert.equal(change("offer", fields), true);
  const deal = tools.ownDeals[0];
  assert.deepEqual(deal, { ...fields, id: deal.id, active: true, version: 1, online: true, city: "" });
  const ownSnapshot = structuredClone(tools.ownDeals);
  assert.equal(change("vendor", { category: "Travel", source: "Hidden" }), true);
  assert.deepEqual(tools.ownDeals, ownSnapshot);
  assert.ok(!visibleVendorOffers(tools.vendors).some(v => v.category === "Travel"));
  const settings = structuredClone(tools.vendors);
  const target = { dealId: deal.id, version: "1" };
  const edit = { ...target, ...fields, category: "Local deals", city: "Manhattan, KS", saving: "$20 off" };
  const pause = { ...target, next: "pause" };
  for (const id of ["coach", "kid", "school-admin", "team-admin", "parent", "org-admin", "supporter-bucks"]) {
    assert.equal(write(id, tools, "offer-edit", edit), false);
    assert.equal(write(id, tools, "offer-status", pause), false);
  }
  assert.equal(change("offer-status", pause), true);
  assert.equal(change("offer-status", pause), false);
  assert.equal(change("offer-edit", edit), false);
  assert.equal(change("offer-edit", { ...edit, version: "2" }), true);
  assert.deepEqual(tools.ownDeals[0], { ...fields, id: target.dealId, version: 3, active: false,
    online: false, city: edit.city, category: edit.category, saving: edit.saving });
  assert.equal(change("offer-status", { ...pause, version: "3" }), false);
  assert.equal(change("offer-status", { ...target, version: "3", next: "resume" }), true);
  assert.equal(tools.ownDeals[0].active, true);
  assert.equal(tools.ownDeals[0].version, 4);
  assert.deepEqual(tools.vendors, settings);
  assert.deepEqual(vendorOffers, vendorSnapshot);
});

test("deal and vendor forms reject invalid fields, reassignment and cross-source IDs without changing state", () => {
  const tools = initialTools();
  const before = structuredClone(tools);
  const change = (action: string, fields: Record<string, string>) => write("platform-admin", tools, action, fields);
  const deal = { name: "Bakery", category: "Local deals", saving: "$1 off cake", city: "Manhattan, KS" };
  const target = { dealId: "cox", version: "1" };
  const vendor = { category: "Travel", source: "Partner sample" };
  const invalidFields: Record<string, string>[] = [
    { name: " " }, { name: "a".repeat(61) }, { saving: "" }, { saving: "a".repeat(121) },
    { city: " " }, { city: "a".repeat(61) }, { category: "unknown" }, { active: "true" }, { source: "Partner sample" },
  ];
  for (const invalid of invalidFields) {
    assert.equal(change("offer", { ...deal, ...invalid }), false);
    assert.equal(change("offer-edit", { ...deal, ...target, ...invalid }), false);
  }
  assert.equal(change("offer", { ...deal, ...target }), false);
  assert.equal(change("offer-edit", { ...deal, ...target, dealId: "away" }), false);
  assert.equal(change("offer-status", { ...target, next: "pause", dealId: "away" }), false);
  assert.equal(change("offer-status", { ...target, next: "pause", source: "Hidden" }), false);
  assert.equal(change("offer-status", { ...target, next: "delete" }), false);
  assert.equal(change("vendor", { ...vendor, dealId: target.dealId }), false);
  assert.equal(change("vendor", { ...vendor, source: "BOSS catalog" }), false);
  const duplicate = new FormData();
  for (const [k, v] of Object.entries({ action: "tool-offer", ...deal, category: "Travel" })) duplicate.set(k, v);
  duplicate.append("city", "");
  assert.equal(changeTeamTools(actor("platform-admin", tools), tools, duplicate), false);
  assert.deepEqual(tools, before);
  assert.equal(change("offer-status", { ...target, next: "pause" }), true);
  assert.equal(tools.ownDeals[0].active, false);
  assert.equal(ownDealSamples[0].active, true);
  assert.deepEqual(initialTools(), before);
});
