import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup as render } from "react-dom/server";
import { previewFundraiser, sharedFundraiser } from "../src/components/back-office/fundraiser-pages";
import { screen } from "../src/components/back-office/shell";
import { resolveOffice } from "../src/lib/back-office/access";
import { updateCampaign } from "../src/lib/back-office/campaign";
import { directory, initialState } from "../src/lib/back-office/fixtures";
import { fundraiserPage } from "../src/lib/back-office/fundraiser-pages";
import { updateGroups } from "../src/lib/back-office/groups";
import type { Context } from "../src/lib/back-office/model";
import { organizationSponsors, recognition, sponsorTiers, updateSponsors } from "../src/lib/back-office/sponsors";

const origin = "https://portal.invalid";
const manage = "/?page=sponsors&campaign=fall";
function office(state = initialState(), person = "coordinator", path = manage) {
  const result = resolveOffice(directory, person, state, new URL(path, origin), "test");
  assert.ok(result?.office);
  return result.office;
}

function form(action: string, values: Record<string, string> = {}) {
  const data = new FormData();
  data.set("action", action);
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

function add(ctx: Context, name = "Valley Books", tier = "gold") {
  updateSponsors(ctx, form("sponsor-add", { name, tier }));
}

test("the four sponsor tiers have one display order and allow multiple sponsors per tier", async () => {
  const staff = office();
  const { ctx } = staff;
  const options = render(await screen(staff));
  assert.deepEqual(sponsorTiers.map(t => t.label), ["Platinum", "Gold", "Silver", "Bronze"]);
  for (const { id, label } of sponsorTiers) {
    assert.ok(options.includes('<option value="' + id + '">' + label + '</option>'));
  }
  assert.doesNotMatch(render(previewFundraiser(ctx)), /Thank you to our sponsors/);
  add(ctx, "River Market", "silver");
  add(ctx, "West Books", "gold");
  add(ctx, "Elm Street Bakery", "bronze");
  add(ctx, "Beacon Bikes", "gold");
  add(ctx, "Lake Theater", "platinum");
  assert.deepEqual(recognition(ctx.campaign), [
    { name: "Lake Theater", tier: "Platinum" }, { name: "Beacon Bikes", tier: "Gold" },
    { name: "West Books", tier: "Gold" }, { name: "River Market", tier: "Silver" },
    { name: "Elm Street Bakery", tier: "Bronze" },
  ]);
});

test("a fully assigned coach can change a tier or correct a name without adding another sponsor", () => {
  const { ctx } = office();
  add(ctx);
  const id = ctx.campaign.sponsors![0].id;
  const coach = office(ctx.state, "coach");
  updateSponsors(coach.ctx, form("sponsor-update", { sponsorId: id, name: "Valley Books & Gifts", tier: "silver" }));
  assert.deepEqual(ctx.campaign.sponsors, [{ id, name: "Valley Books & Gifts", tier: "silver" }]);
  updateSponsors(ctx, form("sponsor-remove", { sponsorId: id }));
  assert.deepEqual(recognition(ctx.campaign), []);
  assert.doesNotMatch(render(previewFundraiser(ctx)), /Valley Books|Thank you to our sponsors/);
});

test("sponsor names, tiers and edits reject invalid or duplicate input before changing the campaign", () => {
  const { ctx } = office();
  add(ctx, "  Valley   Books ");
  const sponsorId = ctx.campaign.sponsors![0].id;
  assert.equal(ctx.campaign.sponsors![0].name, "Valley Books");
  add(ctx, "East Market");
  const before = structuredClone(ctx.state);
  for (const name of ["", "!", "valley books", "VALLEY    BOOKS", "Valley\u2014Books", "A".repeat(91),
    "A\nB", "hello@example.invalid", "https://example.invalid", "512-555-0119", "<h2>Hidden</h2>"]) {
    assert.throws(() => add(ctx, name));
  }
  for (const tier of ["", "silver ", "Gold", "none", "diamond", "constructor", "2500"]) {
    assert.throws(() => add(ctx, "Local Books", tier));
  }
  const values = { name: "Local Books", tier: "gold" };
  const repeated = form("sponsor-add", values);
  repeated.append("tier", "silver");
  for (const bad of [repeated, form("sponsor-add", { ...values, sponsorId }), form("sponsor-add", { ...values, amount: "500" }),
    form("sponsor-add", { ...values, organizationId: "district" }), form("sponsor-add", { ...values, campaignId: "winter" }),
    form("sponsor-update", { ...values, sponsorId, name: "east market" }), form("sponsor-remove", { sponsorId, ...values }),
    form("sponsor-update", values), form("sponsor-remove"), form("sponsor-create", values)]) {
    assert.throws(() => updateSponsors(ctx, bad));
  }
  assert.deepEqual(ctx.state, before);
});

test("assignment stays on its fundraiser, even when another fundraiser recognizes the same sponsor", () => {
  const { ctx } = office();
  add(ctx);
  const winter = office(ctx.state, "coach", "/?page=sponsors&campaign=winter");
  add(winter.ctx, "Valley Books", "bronze");
  const sponsorId = ctx.campaign.sponsors![0].id;
  assert.throws(() => updateSponsors(winter.ctx, form("sponsor-remove", { sponsorId })));
  assert.throws(() => updateSponsors(winter.ctx, form("sponsor-update", { sponsorId, name: "Market", tier: "gold" })));
  assert.deepEqual(recognition(ctx.campaign), [{ name: "Valley Books", tier: "Gold" }]);
  assert.deepEqual(recognition(winter.ctx.campaign), [{ name: "Valley Books", tier: "Bronze" }]);
});

test("sponsor management requires the current campaign and a grant for every team", () => {
  const { ctx } = office();
  for (const person of ["org-admin", "parent", "team-admin", "school-admin", "kid", "merchant", "platform-admin"]) {
    assert.equal(resolveOffice(directory, person, ctx.state, new URL(manage, origin), "test"), null);
  }
  assert.equal(resolveOffice(directory, "coach", ctx.state, new URL("/?page=sponsors&campaign=spring", origin), "test"), null);
  assert.throws(() => add({ ...ctx, page: "overview" }));
  assert.throws(() => add({ ...ctx, actor: { ...ctx.actor, minor: true } }));
  assert.throws(() => add({ ...ctx, actor: { ...ctx.actor, teams: ctx.actor.teams.slice(0, 1) } }));
  assert.throws(() => add({ ...ctx, campaign: structuredClone(ctx.campaign) }));
  assert.throws(() => add({ ...ctx, role: "coach" }));
  ctx.state.campaigns.push(structuredClone(ctx.campaign));
  assert.throws(() => add(ctx));
  assert.equal(ctx.campaign.sponsors, undefined);
});

test("organization dashboard groups by fundraiser and shows only the administrator's own organization", async () => {
  const { ctx } = office();
  add(ctx);
  const admin = office(ctx.state, "org-admin", "/?page=organization");
  const winter = office(ctx.state, "coach", "/?page=sponsors&campaign=winter");
  add(winter.ctx, "North Mill", "silver");
  const org = () => organizationSponsors(admin.ctx, "district");
  assert.deepEqual(org().map(row => row.name), ["Fall drive", "Winter drive"]);
  winter.ctx.campaign.organizationId = "other";
  assert.deepEqual(org(), [{ name: "Fall drive", status: "Active", sponsors: [{ name: "Valley Books", tier: "Gold" }] }]);
  assert.deepEqual(organizationSponsors(admin.ctx, "other"), []);
  assert.deepEqual(organizationSponsors(ctx, "district"), []);
  const html = render(await screen(admin));
  assert.match(html, /Lake District.*Fall drive.*Gold.*Valley Books/);
  assert.doesNotMatch(html, /North Mill|Winter drive|Mia Lane|sponsorId|sponsor-update|receipt-/);
  assert.ok(!html.includes(ctx.campaign.sponsors![0].id));
  ctx.campaign.teamIds.push("outside");
  assert.deepEqual(org(), []);
});

test("preview, fundraiser and linked participant expose only the sponsor name and label", () => {
  const staff = office();
  const { ctx } = staff;
  add(ctx, "$5 Books & Gifts", "platinum");
  const parent = office(ctx.state, "parent", "/");
  const own = "/share/fall/fall-owls-mia";
  const page = fundraiserPage(parent, own);
  assert.equal(page?.kind, "participant");
  assert.deepEqual(page.sponsors, [{ name: "$5 Books & Gifts", tier: "Platinum" }]);
  for (const output of [previewFundraiser(ctx), sharedFundraiser(staff, "/share/fall"), sharedFundraiser(parent, own)]) {
    const html = render(output);
    assert.match(html, /Thank you to our sponsors.*Platinum.*<sup[^>]*>\$<\/sup>5 Books &amp; Gifts/);
    assert.doesNotMatch(html, /sponsorId|sponsor-update|sponsor-remove|\u2014/);
    assert.ok(!html.includes(ctx.campaign.sponsors![0].id));
  }
  assert.equal(fundraiserPage(parent, "/share/fall/fall-owls-avery"), null);
  assert.equal(fundraiserPage(parent, "/share/fall"), null);
  assert.doesNotMatch(render(sharedFundraiser(staff, "/share/winter")), /Books &amp; Gifts/);
  ctx.campaign.status = "paused";
  assert.equal(fundraiserPage(parent, own), null);
  assert.equal(fundraiserPage(staff, "/share/fall"), null);
  assert.match(render(previewFundraiser(ctx)), /Platinum/);
});

test("a paused campaign can prepare recognition, an ended one keeps a read-only record", async () => {
  const staff = office();
  const { ctx } = staff;
  ctx.campaign.status = "paused";
  add(ctx);
  ctx.campaign.status = "ended";
  assert.throws(() => add(ctx, "Other sponsor"));
  assert.throws(() => updateSponsors(ctx, form("sponsor-remove", { sponsorId: ctx.campaign.sponsors![0].id })));
  const html = render(await screen(staff));
  assert.match(html, /Valley Books/);
  assert.doesNotMatch(html, /value="sponsor-(?:add|update|remove)"/);
  ctx.campaign.status = "active";
  ctx.campaign.end = "2026-12-21";
  assert.throws(() => add(ctx, "After the deadline"));
  assert.doesNotMatch(render(await screen(staff)), /value="sponsor-(?:add|update|remove)"/);
});

test("neither duplication path transfers a sponsor to a new fundraiser", async () => {
  const { ctx } = office();
  add(ctx);
  await updateCampaign({ ...ctx, page: "overview" }, form("duplicate", { name: "Copy for winter" }));
  updateGroups({ ...ctx, page: "groups" }, form("fundraiser-duplicate", {
    name: "Copy for Owls", campaignId: ctx.campaign.id, teamId: "owls",
  }));
  for (const campaign of ctx.state.campaigns.slice(-2)) assert.deepEqual(recognition(campaign), []);
  assert.equal(recognition(ctx.campaign).length, 1);
});
