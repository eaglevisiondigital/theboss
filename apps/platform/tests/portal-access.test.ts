import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Staff, Team } from "../src/components/portal/team";
import {
  canManageKid, canManageTeam, portalAccess, recordRsvp, teamDashboard,
  type PortalDirectory, type PortalRsvp,
} from "../src/lib/portal/access";
import { previewLedger } from "../src/lib/portal/bucks";
import { portalFixtures as directory, portalPreviewTime } from "../src/lib/portal/fixtures";

const now = new Date(portalPreviewTime);
function actor(id: string, data: PortalDirectory = directory) {
  const access = portalAccess(data, id, now);
  assert.ok(access);
  return access;
}
function teamHtml(id: string, path: string, responses: PortalRsvp[] = []) {
  return renderToStaticMarkup(createElement(Team, {
    access: actor(id), directory, query: new URLSearchParams(path), responses, ledger: previewLedger,
  }));
}
function staffHtml(id: string, scope: string) {
  return renderToStaticMarkup(createElement(Staff, { access: actor(id), query: new URLSearchParams({ scope }) }));
}

test("one child profile follows both teams without granting another player's access", () => {
  const parent = actor("parent");
  assert.deepEqual(parent.sections, ["My BOSS", "Family Hub", "My Teams", "Kids", "Boss Bucks Discounts", "My Funds", "Fundraising"]);
  assert.deepEqual(parent.kids.map(k => [k.id, k.teamIds]), [["mia", ["owls", "hawks"]], ["leo", ["bears"]]]);
  assert.equal(canManageKid(parent, "mia", "owls"), true);
  assert.equal(canManageKid(parent, "leo", "owls"), false);
  assert.equal(canManageKid(parent, "avery", "owls"), false);
  assert.equal(canManageKid(actor("coach"), "mia", "owls"), false);
  assert.equal(canManageKid(null, "mia", "owls"), false);
});

test("Family Hub needs a household link and a serving spouse grants no child authority", () => {
  assert.deepEqual(actor("parent-empty").sections, ["My BOSS"]);
  assert.deepEqual(actor("spouse").sections, ["My BOSS", "Family Hub"]);
  assert.deepEqual(actor("spouse").kids, []);
  const noSpouse = { ...directory, people: directory.people.filter(p => p.id !== "serving") };
  assert.deepEqual(actor("spouse", noSpouse).sections, ["My BOSS"]);
  assert.deepEqual(actor("parent", { ...directory, households: [] }).sections, ["My BOSS", "Boss Bucks Discounts"]);
});

test("Discounts require the viewer's own active Bucks grant", () => {
  assert.deepEqual(actor("supporter").sections, ["My BOSS"]);
  assert.deepEqual(actor("supporter-bucks").sections, ["My BOSS", "Boss Bucks Discounts"]);
  for (const date of ["2026-11-30T23:59:59Z", "2027-12-01T00:00:00Z"]) {
    assert.deepEqual(portalAccess(directory, "supporter-bucks", new Date(date))?.sections, ["My BOSS"]);
  }
});

test("unknown, inactive and ambiguous subjects and scopes fail closed", () => {
  assert.equal(portalAccess(directory, "outsider", now), null);
  assert.equal(portalAccess(directory, "parent", new Date(NaN)), null);
  const parent = directory.people[0];
  assert.equal(portalAccess({ ...directory, people: [{ ...parent, active: false }] }, "parent", now), null);
  assert.equal(portalAccess({ ...directory, people: [...directory.people, parent] }, "parent", now), null);
  assert.equal(teamDashboard({ ...directory, teams: [...directory.teams, directory.teams[0]] }, "coach", "owls", now), null);
  assert.equal(teamDashboard(directory, "coach", "bears", now), null);
  assert.equal(teamDashboard(directory, "org-admin", "owls", now), null);
});

test("Engage stays available with Stats enabled on a team, on a school or on neither", () => {
  const parent = actor("parent");
  assert.deepEqual(parent.teams.map(team => [team.id, team.tabs.includes("Boss Stats"), team.tabs.includes("Boss Engage")]),
    [["owls", true, true], ["hawks", false, true], ["bears", true, true]]);
  assert.deepEqual(actor("coach").teams.map(team => team.id), ["owls", "hawks"]);
  const home = teamHtml("coach", "team=owls");
  assert.match(home, /Switch teams/);
  assert.match(home, /Next event/);
  assert.match(home, /Announcements/);
  assert.match(home, /Boss Engage/);
  assert.match(home, /Basketball practice/);
  assert.match(home, /RSVP for Robin West/);
  assert.match(teamHtml("coach", "team=hawks&tab=Boss+Engage"), /winter practice schedule/);
  assert.doesNotMatch(teamHtml("coach", "team=hawks"), /Boss Stats/);
  assert.match(teamHtml("parent", "team=bears&tab=Boss+Stats"), /No game results/);
  assert.equal(teamHtml("coach", "team=hawks&tab=Boss+Stats"), "");
  assert.equal(teamHtml("coach", "team=bears"), "");
  assert.equal(teamHtml("coach", "team=owls&team=hawks"), "");
  assert.equal(teamHtml("coach", "team=owls&tab=Schedule&tab=Roster"), "");
});

test("roster contacts come from the selected team's explicit role set", () => {
  assert.match(teamHtml("coach", "team=owls&tab=Roster"), /king@example.invalid/);
  assert.doesNotMatch(teamHtml("coach", "team=hawks&tab=Roster"), /example.invalid/);
  const projected = teamDashboard(directory, "parent", "owls", now);
  assert.ok(projected?.roster?.length);
  assert.ok(projected.roster.every(row => !("contact" in row)));
  assert.doesNotMatch(JSON.stringify(projected), /example.invalid|contactRoles|personId|admins/);
});

test("next event and RSVP bind the current guardian, subject, team and event", () => {
  const reply = { teamId: "owls", eventId: "owls-practice", subjectId: "mia", status: "attending" } as const;
  const responses = recordRsvp(directory, "parent", reply, now);
  assert.deepEqual(responses, [reply]);
  const changed = recordRsvp(directory, "parent", { ...reply, status: "maybe" }, now, responses);
  assert.deepEqual(changed, [{ ...reply, status: "maybe" }]);
  assert.match(teamHtml("parent", "team=owls", changed), /You chose Maybe/);
  assert.doesNotMatch(teamHtml("coach", "team=owls", changed), /You chose Maybe/);
  for (const id of ["parent-empty", "coach", "kid", "team-admin", "supporter"]) {
    assert.equal(recordRsvp(directory, id, reply, now), null);
  }
  assert.equal(recordRsvp(directory, "parent", { ...reply, teamId: "hawks" }, now), null);
  assert.equal(recordRsvp(directory, "parent", { ...reply, subjectId: "avery" }, now), null);
  assert.equal(recordRsvp(directory, "parent", { ...reply, status: "unknown" } as unknown as PortalRsvp, now), null);
  assert.equal(recordRsvp({ ...directory, households: [] }, "parent", reply, now), null);
  const afterPractice = new Date("2026-12-24T00:00:00Z");
  assert.equal(teamDashboard(directory, "parent", "owls", afterPractice)?.nextEvent?.id, "owls-game");
  assert.equal(recordRsvp(directory, "parent", reply, afterPractice), null);
});

test("team money, documents, release and offline actions remain scoped separately", () => {
  const coach = actor("coach");
  assert.equal(canManageTeam(coach, "owls", "registration"), true);
  assert.equal(canManageTeam(coach, "owls", "release"), true);
  assert.equal(canManageTeam(coach, "owls", "documents"), false);
  assert.equal(canManageTeam(coach, "owls", "offline"), false);
  assert.equal(canManageTeam(actor("team-admin"), "owls", "offline"), true);
  assert.equal(canManageTeam(actor("team-admin"), "hawks", "offline"), false);
  for (const id of ["coach", "team-admin"]) assert.match(teamHtml(id, "team=owls&tab=Team+funds"), /\$25.00/);
  for (const id of ["parent", "school-admin", "org-admin", "platform-admin", "kid"]) {
    assert.equal(canManageTeam(actor(id), "owls", "funds"), false);
    assert.equal(teamHtml(id, "team=owls&tab=Team+funds"), "");
  }
});

test("staff summaries stay in scope and both Eagle Vision and platform tags are required", () => {
  assert.deepEqual(actor("school-admin").staff[0].teams.map(team => team.id), ["owls"]);
  assert.deepEqual(actor("org-admin").staff[0].teams.map(team => team.id), ["owls", "hawks", "bears"]);
  const coach = staffHtml("coach", "coach");
  assert.match(coach, /Owls Basketball/);
  assert.match(coach, /Hawks Soccer/);
  assert.doesNotMatch(coach, /Bears Baseball/);
  assert.match(staffHtml("org-admin", "org-admin"), /No gateway is connected/);
  for (const role of ["coach", "school-admin", "org-admin"]) {
    assert.doesNotMatch(staffHtml(role, role), /Vendor configuration|Discount catalog/);
    assert.equal(staffHtml(role, "platform-admin"), "");
  }
  assert.match(staffHtml("platform-admin", "platform-admin"), /Vendor configuration.*Discount catalog/);
  for (const tag of ["platform-admin", "eagle-vision"] as const) {
    const people: PortalDirectory["people"] = [{ id: "standalone", minor: false, active: true, name: "Sam", tags: [tag] }];
    assert.deepEqual(actor("standalone", { ...directory, people }).staff, []);
  }
});

test("minor access overrides every adult grant, including stale staff and household links", () => {
  const data: PortalDirectory = {
    ...directory,
    people: directory.people.map(p => p.id === "kid" ? { ...p, tags: ["parent", "eagle-vision", "platform-admin"] } : p),
    grants: [{ ...directory.grants[0], personId: "kid" }],
    organizations: directory.organizations.map(org => ({ ...org, admins: ["kid"] })),
    households: [{ id: "fake", guardians: [{ personId: "kid", kidId: "leo" }], servingSpouses: [] }],
    teams: directory.teams.map(team => ({ ...team, staff: [{ personId: "kid", role: "team-admin", actions: ["offline"] }] })),
  };
  const kid = actor("kid", data);
  assert.deepEqual(kid.sections, ["My Teams"]);
  assert.deepEqual(kid.staff, []);
  assert.deepEqual(kid.kids, []);
  assert.deepEqual(kid.teams.map(team => team.id), ["owls", "hawks"]);
  for (const team of kid.teams) {
    assert.deepEqual(team.tabs, ["Team home", "Schedule", "Boss Engage"]);
    assert.deepEqual(team.actions, []);
  }
  const home = teamHtml("kid", "team=owls");
  assert.match(home, /Boss Engage/);
  assert.doesNotMatch(home, /funds|bucks|roster|stats|registration|rsvp|documents|@/i);
  assert.match(teamHtml("kid", "team=owls&tab=Schedule"), /Owls vs. Tigers/);
  for (const tab of ["Roster", "Boss Stats", "Team funds"]) assert.equal(teamHtml("kid", "team=owls&tab=" + tab), "");
  assert.equal(staffHtml("kid", "coach"), "");
});
