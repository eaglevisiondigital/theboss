import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveOffice } from "../src/lib/back-office/access";
import { allocate, updateAgreement } from "../src/lib/back-office/agreements";
import { updateCampaign } from "../src/lib/back-office/campaign";
import { directory, initialState } from "../src/lib/back-office/fixtures";
import { pageSettings, teamSettings, updateGroups, withGroups } from "../src/lib/back-office/groups";
import type { Context, State } from "../src/lib/back-office/model";
import { portalAccess } from "../src/lib/portal/access";
import { portalPreviewTime } from "../src/lib/portal/fixtures";

const page = { story: "Uniforms for the new season.\r\nHelp the team travel.", goal: "2500.05",
  deals: "10% off team gear\r\nFree drink with lunch" };
const expected = { story: "Uniforms for the new season.\nHelp the team travel.", goalCents: 250005,
  deals: ["10% off team gear", "Free drink with lunch"] };
const create = { name: "Away games", teamId: "owls,hawks", start: "2026-12-22", end: "2027-01-31", ...page };

function context(state: State = initialState(), person = "coordinator"): Context {
  const actor = portalAccess(withGroups(directory, state), person, new Date(portalPreviewTime))!;
  const teams = actor.teams.filter(t => t.actions.includes("funds"));
  return { role: person === "coach" ? "coach" : "coordinator", actor, teams, teamId: teams[0]?.id ?? "",
    origin: "https://portal.invalid", page: "groups", campaign: state.campaigns[0], csrf: "test", state };
}
function form(action: string, data: Record<string, string> = {}) {
  const body = new FormData();
  body.set("action", action);
  for (const [key, value] of Object.entries(data)) body.set(key, value);
  return body;
}

test("[1] new teams start with an independent supporter page and only the active owner's team grant", () => {
  const ctx = context();
  const books = structuredClone(ctx.state.books);
  const route = updateGroups(ctx, form("team-create", { name: "Robotics", ...page }));
  const team = ctx.state.groups![0];
  assert.equal(route, "/?page=groups&team=" + team.id);
  assert.deepEqual(team, { name: "Robotics", id: team.id, ownerId: "coordinator", organizationId: "district", settings: expected });
  const next = context(ctx.state);
  const grant = next.actor.teams.find(t => t.id === team.id)!;
  assert.equal(grant.role, "team-admin");
  assert.deepEqual(grant.actions, ["funds", "offline"]);
  assert.deepEqual(teamSettings(ctx.state, grant), expected);
  for (const person of ["coach", "team-admin", "parent", "kid", "merchant", "org-admin", "school-admin"]) {
    assert.equal(context(ctx.state, person).actor.teams.some(t => t.id === team.id), false);
  }
  const disabled = { ...directory, people: directory.people.map(person =>
    person.id === "coordinator" ? { ...person, active: false } : person) };
  assert.ok(!withGroups(disabled, ctx.state).teams.some(t => t.id === team.id));
  assert.ok(!directory.teams.some(t => t.id === team.id));
  assert.deepEqual(ctx.state.books, books);
});

test("[1] copying a team transfers public page settings and deals without its private directory or staff", () => {
  const ctx = context();
  const original = ctx.teams.find(t => t.id === "owls")!;
  updateGroups(ctx, form("team-edit", { teamId: original.id, ...page }));
  updateGroups(ctx, form("team-duplicate", { name: "Travel team", teamId: original.id }));
  const copy = ctx.state.groups![0];
  assert.notEqual(copy.id, original.id);
  assert.deepEqual(copy.settings, expected);
  const official = withGroups(directory, ctx.state).teams.find(t => t.id === copy.id)!;
  assert.deepEqual(official.staff, [{ personId: "coordinator", role: "team-admin", actions: ["offline"] }]);
  assert.deepEqual([official.roster, official.feed, official.announcements, official.schedule], [[], [], [], []]);
  assert.ok(!official.schoolId && !official.activeDrives?.length);
  assert.deepEqual(withGroups(directory, ctx.state).grants, directory.grants);
  updateGroups(context(ctx.state), form("team-edit", { teamId: copy.id, ...page, story: "New trip", deals: "" }));
  assert.equal(copy.settings.story, "New trip");
  assert.deepEqual(copy.settings.deals, []);
  assert.deepEqual(teamSettings(ctx.state, original), expected);
  const snapshot = pageSettings(original);
  snapshot.deals.length = 0;
  assert.ok(pageSettings(original).deals.length);
});

test("[2] a multi-team fundraiser starts paused and includes only the destination's official roster fields", () => {
  const ctx = context();
  const route = updateGroups(ctx, form("fundraiser-create", create));
  const campaign = ctx.state.campaigns.at(-1)!;
  assert.equal(route, "/?page=overview&campaign=" + campaign.id + "&team=owls");
  assert.equal(campaign.status, "paused");
  assert.deepEqual(campaign.settings, expected);
  assert.deepEqual(campaign.teamIds, ["owls", "hawks"]);
  assert.deepEqual(campaign.participants.map(({ id, ...row }) => {
    assert.ok(!ctx.campaign.participants.some(original => original.id === id));
    return row;
  }), [
    { teamId: "owls", name: "Mia Lane", kidId: "mia", jersey: "11" },
    { teamId: "owls", name: "Avery King", kidId: "avery", jersey: "24" },
    { teamId: "hawks", name: "Mia Lane", kidId: "mia", jersey: "7" },
  ]);
  assert.equal(new Set(campaign.participants.map(p => p.id)).size, 3);
  assert.deepEqual([campaign.challenges, campaign.sales, campaign.payout, campaign.agreement], [[], [], null, null]);
  updateGroups(ctx, form("fundraiser-edit", { campaignId: campaign.id, ...page, goal: "500" }));
  assert.equal(pageSettings(campaign).goalCents, 50000);
});

test("[1] copying a paid campaign into a new group carries proposed terms, dates and content without money or kids", () => {
  const ctx = context();
  const source = ctx.campaign;
  const payouts = { ...ctx, page: "payouts" as const };
  updateAgreement(payouts, form("agreement.calculate"));
  updateAgreement(payouts, form("agreement.approve"));
  updateAgreement(payouts, form("agreement.record", { receipt: "TEST-HISTORY-1" }));
  source.challenges.push({ id: "old", title: "Winners", prize: "Book", status: "closed", outcome: "Given" });
  updateGroups(ctx, form("fundraiser-edit", { campaignId: source.id, ...page }));
  updateGroups(ctx, form("team-duplicate", { name: "New team", teamId: "owls" }));
  const teamId = ctx.state.groups![0].id;
  updateGroups(context(ctx.state), form("fundraiser-duplicate", { campaignId: source.id, teamId, name: "New fundraiser" }));
  const copy = ctx.state.campaigns.at(-1)!;
  assert.notEqual(copy.id, source.id);
  assert.deepEqual([copy.status, copy.start, copy.end], ["paused", source.start, source.end]);
  assert.deepEqual(copy.teamIds, [teamId]);
  assert.deepEqual(copy.settings, expected);
  assert.deepEqual([copy.participants, copy.sales, copy.challenges, copy.payout], [[], [], [], null]);
  assert.deepEqual(copy.agreement, { ...source.agreement, reference: "" });
  assert.doesNotMatch(JSON.stringify(copy), /TEST-FALL-01|TEST-HISTORY-1|Mia Lane|Avery King/);
  assert.throws(() => allocate(copy), /reference/);
  copy.agreement!.card.tiers[0].teamCents++;
  copy.settings!.deals.pop();
  assert.notDeepEqual(source.agreement!.card.tiers, copy.agreement!.card.tiers);
  assert.deepEqual(source.settings, expected);
  assert.equal(source.payout!.paid!.reference, "TEST-HISTORY-1");
});

test("[1] a coach can copy and create only within official teams, with fresh participant links on the destination", () => {
  const ctx = context(initialState(), "coach");
  updateGroups(ctx, form("fundraiser-create", { ...create, teamId: "owls" }));
  const source = ctx.state.campaigns.at(-1)!;
  source.participants.push({ id: "manual", kidId: "unlinked", teamId: "owls", name: "Manual entry" });
  updateGroups(ctx, form("fundraiser-duplicate", { campaignId: source.id, teamId: "hawks", name: "Hawks travel" }));
  const copy = ctx.state.campaigns.at(-1)!;
  assert.equal(copy.participants.length, 1);
  assert.deepEqual(copy.participants[0], {
    id: copy.participants[0].id, teamId: "hawks", name: "Mia Lane", kidId: "mia", jersey: "7",
  });
  assert.ok(source.participants.every(p => p.id !== copy.participants[0].id));
  assert.throws(() => updateGroups(ctx, form("team-create", { name: "New team", ...page })));
  assert.throws(() => updateGroups(ctx, form("team-duplicate", { name: "New team", teamId: "owls" })));
  assert.throws(() => updateGroups(ctx, form("team-edit", { teamId: "owls", ...page })));
});

test("[1] overview duplication keeps the original roster behavior and takes an independent page snapshot", async () => {
  const ctx = context();
  updateGroups(ctx, form("fundraiser-edit", { campaignId: ctx.campaign.id, ...page }));
  await updateCampaign({ ...ctx, page: "overview" }, form("duplicate", { name: "Next season" }));
  const copy = ctx.state.campaigns.at(-1)!;
  assert.deepEqual(copy.settings, expected);
  assert.deepEqual(copy.teamIds, ctx.campaign.teamIds);
  assert.equal(copy.participants.length, ctx.campaign.participants.length);
  assert.notEqual(copy.participants[0].id, ctx.campaign.participants[0].id);
  assert.equal(copy.agreement, null);
  copy.settings!.deals.push("Extra");
  assert.deepEqual(ctx.campaign.settings, expected);
});

test("[1] creating and editing groups rejects hidden authority, duplicate keys, bad dates and unsupported page fields atomically", () => {
  const ctx = context();
  const before = structuredClone(ctx.state);
  const duplicate = form("fundraiser-create", create);
  duplicate.append("teamId", "bears");
  const file = form("team-create", { ...page, name: "New team" });
  file.set("story", new Blob(["story"]), "story.txt");
  for (const invalid of [
    duplicate, file, form("toString"), form("team-create", { ...page, name: "owls basketball" }),
    form("team-create", { ...page, name: "New group", ownerId: "coach" }),
    form("team-create", { ...page, name: "New group", organizationId: "other" }),
    ...["0", "0.99", "1.999", "1e6", "10000000.01"].map(goal => form("team-edit", { ...page, teamId: "owls", goal })),
    ...["", "X".repeat(1201), "https://boss.invalid", "name@example.invalid", "<script>"].map(story =>
      form("team-edit", { ...page, teamId: "owls", story })),
    ...["A\na", "X".repeat(121), Array.from({ length: 13 }, (_, i) => String(i)).join("\n")].map(deals =>
      form("team-edit", { ...page, teamId: "owls", deals })),
    ...["", "owls,", "owls,owls", "owls,bears"].map(teamId => form("fundraiser-create", { ...create, teamId })),
    form("fundraiser-create", { ...create, start: "2027-02-29" }),
    form("fundraiser-create", { ...create, end: "2026-01-01" }),
    form("fundraiser-create", { ...create, name: "FALL DRIVE" }),
    form("fundraiser-create", { ...create, agreement: "copied" }),
    form("fundraiser-create", { ...create, participants: "child" }),
    form("fundraiser-edit", { ...page, campaignId: "spring" }),
  ]) {
    assert.throws(() => updateGroups(ctx, invalid));
    assert.deepEqual(ctx.state, before);
  }
});

test("[1] every source team and destination grant is required, including after a role or scope change", () => {
  const ctx = context();
  const before = structuredClone(ctx.state);
  const copy = { campaignId: "fall", teamId: "owls", name: "New campaign" };
  for (const overrides of [
    { page: "books" as const }, { role: "parent" as const },
    { actor: { ...ctx.actor, minor: true } },
    { actor: { ...ctx.actor, teams: ctx.actor.teams.filter(t => t.id !== "hawks") } },
    { teams: ctx.teams.filter(t => t.id !== "hawks") },
    ...["team-admin", "parent", "kid", "merchant", "org-admin", "school-admin"].map(person =>
      ({ actor: context(ctx.state, person).actor })),
  ]) assert.throws(() => updateGroups({ ...ctx, ...overrides }, form("fundraiser-duplicate", copy)));
  const invalidFields: Record<string, string>[] = [{ campaignId: "spring" }, { campaignId: "missing" }, { teamId: "bears" },
    { teamId: "owls,hawks" }, { teamId: "unknown" }, { organizationId: "district" }, { payout: "approved" }];
  for (const invalid of invalidFields) {
    assert.throws(() => updateGroups(ctx, form("fundraiser-duplicate", { ...copy, ...invalid })));
  }
  assert.deepEqual(ctx.state, before);
});

test("[1] switching campaign preserves the destination team when managing or copying the page", () => {
  const ctx = context();
  const url = updateGroups(ctx, form("fundraiser-create", { ...create, teamId: "hawks" }));
  const route = new URL(url, ctx.origin);
  route.searchParams.delete("team");
  const selected = resolveOffice(directory, "coordinator", ctx.state, route, ctx.csrf)!.office!.ctx;
  assert.equal(selected.teamId, "hawks");
  assert.equal(selected.campaign.name, create.name);
  const edit = updateGroups({ ...ctx, teamId: "hawks" }, form("fundraiser-edit", {
    campaignId: "fall", ...page,
  }));
  assert.equal(new URL(edit, ctx.origin).searchParams.get("team"), "hawks");
});
