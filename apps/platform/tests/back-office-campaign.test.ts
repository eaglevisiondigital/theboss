import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CampaignView } from "../src/components/back-office/campaign";
import { campaignTotals, earningsRows, rosterRows, updateCampaign } from "../src/lib/back-office/campaign";
import { sampleAgreement } from "../src/lib/back-office/agreements";
import { initialBooks } from "../src/lib/back-office/books";
import type { Context, Campaign, Page } from "../src/lib/back-office/model";
import { portalAccess } from "../src/lib/portal/access";
import { portalFixtures, portalPreviewTime } from "../src/lib/portal/fixtures";
import { qrSvg } from "../src/lib/fundraising/qr-svg";

function preview(page: Page = "overview"): Context {
  const actor = portalAccess(portalFixtures, "coach", new Date(portalPreviewTime))!;
  const campaign: Campaign = {
    id: "drive", name: "Winter drive", start: "2026-12-01", end: "2026-12-31", status: "active",
    organizationId: "district", teamIds: ["owls", "hawks"], challenges: [], agreement: sampleAgreement(), payout: null,
    participants: [
      { id: "a", kidId: "avery", name: "Avery King", teamId: "owls" },
      { id: "m", kidId: "mia", name: "Mia Lane", teamId: "hawks" },
    ],
    sales: [
      { id: "s1", productId: "card", grossCents: 5000, refundCents: 2500, quantity: 2,
        participantId: "a", teamId: "owls", day: "2026-12-11" },
      { id: "s2", productId: "board", grossCents: 6000, refundCents: 0, quantity: 1,
        participantId: "m", teamId: "hawks", day: "2026-12-12" },
      { id: "s3", productId: "direct", grossCents: 500, refundCents: 0, quantity: 1,
        participantId: "a", teamId: "owls", day: "2026-12-12" },
    ],
  };
  return { actor, role: "coach", campaign, teams: actor.teams, teamId: "owls", page,
    csrf: "test", origin: "https://portal.test", state: { revision: 0, campaigns: [campaign], books: initialBooks() } };
}

function submit(ctx: Context, action: string, data: Record<string, string | File> = {}) {
  const form = new FormData();
  form.set("action", action);
  for (const [key, value] of Object.entries(data)) form.set(key, value);
  return updateCampaign(ctx, form);
}

test("dates preserve prior sales, extensions move forward and ended campaigns stay closed", async () => {
  const ctx = preview();
  const c = ctx.campaign;
  await assert.rejects(submit(ctx, "dates", { start: "2026-12-12", end: c.end }));
  await assert.rejects(submit(ctx, "dates", { start: "2026-11-31", end: c.end }));
  await assert.rejects(submit(ctx, "extend", { end: c.end }));
  await submit(ctx, "dates", { start: "2026-12-10", end: "2027-01-01" });
  await submit(ctx, "extend", { end: "2027-01-20" });
  assert.deepEqual([c.start, c.end], ["2026-12-10", "2027-01-20"]);
  await submit(ctx, "pause");
  assert.equal(c.status, "paused");
  await assert.rejects(submit(ctx, "pause"));
  await submit(ctx, "resume");
  assert.equal(c.status, "active");
  await submit(ctx, "end");
  assert.equal(c.status, "ended");
  await assert.rejects(submit(ctx, "resume"));
  await assert.rejects(submit(ctx, "extend", { end: "2027-02-01" }));
  await assert.rejects(submit({ ...ctx, page: "roster" }, "add", { name: "Sam", team: "Hawks Soccer" }));
});

test("duplicate reuses dates and roster with independent IDs and no money, outcomes or payout authorization", async () => {
  const ctx = preview();
  await submit({ ...ctx, page: "challenges" }, "create", { title: "Sprint", prize: "Cap" });
  await submit(ctx, "duplicate", { name: "Spring drive" });
  const [original, copy] = ctx.state.campaigns;
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.status, "paused");
  assert.equal(copy.start, original.start);
  assert.notEqual(copy.participants[0].id, original.participants[0].id);
  assert.deepEqual(copy.teamIds, original.teamIds);
  assert.deepEqual([copy.challenges, copy.payout, copy.sales, copy.agreement], [[], null, [], null]);
  await assert.rejects(submit(ctx, "duplicate", { name: "Spring drive" }));
});

test("participant, team, product and daily summaries reconcile to gross and refunds independently", () => {
  const ctx = preview();
  const c = ctx.campaign;
  const data = campaignTotals(c);
  for (const groups of [data.teams, data.participants, data.products, data.days]) {
    assert.equal(groups.reduce((sum, item) => sum + item.raisedCents, 0), 11500);
    assert.equal(groups.reduce((sum, item) => sum + item.refundCents, 0), 2500);
  }
  assert.equal(data.days[0].raisedCents, 6500);
  assert.equal(data.teams[0].id, "hawks");
  assert.equal(data.participants[0].id, "m");
  assert.deepEqual(earningsRows(ctx)[1], [c.name, "2026-12-11", "Discount cards", "Avery King", "Owls Basketball", 2, 5000, 2500]);
  c.sales[2].grossCents = 5000;
  assert.equal(campaignTotals(c).participants[0].id, "a");
  assert.equal(campaignTotals(c).teams[0].id, "owls");
  assert.equal(earningsRows(ctx)[3][6], 5000);
  assert.throws(() => campaignTotals({ ...c, sales: [...c.sales, c.sales[0]] }));
  c.sales[0].teamId = "hawks";
  assert.throws(() => campaignTotals(c));
});

test("challenge changes and prize evidence are campaign scoped and closed outcomes cannot be overwritten", async () => {
  const ctx = preview("challenges");
  await submit(ctx, "create", { title: "Top team", prize: "Cap" });
  const item = ctx.campaign.challenges[0];
  const challengeId = item.id;
  const edit = { challengeId, title: "Most cards", prize: "Shirt" };
  const outcome = { challengeId, participantId: "m", outcome: "Presented" };
  await submit(ctx, "edit", edit);
  assert.equal(item.title, edit.title);
  assert.equal(item.prize, edit.prize);
  await assert.rejects(submit(ctx, "outcome", outcome));
  await assert.rejects(submit(ctx, "close", { challengeId: "other" }));
  await submit(ctx, "close", { challengeId });
  await assert.rejects(submit(ctx, "edit", edit));
  await assert.rejects(submit(ctx, "outcome", { ...outcome, participantId: "other" }));
  await submit(ctx, "outcome", outcome);
  assert.equal(item.outcome, outcome.outcome);
  assert.equal(item.participantId, outcome.participantId);
  await assert.rejects(submit(ctx, "outcome", outcome));
});

const upload = (ctx: Context, csv: string) => submit(ctx, "import", { file: new File([csv], "test.csv") });

test("CSV and manual roster entries allow only official team names with optional jersey numbers", async () => {
  const ctx = preview("roster");
  await submit(ctx, "add", { name: "Rowan", team: "Owls Basketball" });
  await upload(ctx, '\ufeffname,team,jersey\r\n"Ander, Lee",Hawks Soccer,09\r\nAlex,Owls Basketball,');
  await upload(ctx, "team,name\nHawks Soccer,Jay");
  assert.deepEqual(rosterRows(ctx).slice(-4), [
    ["Rowan", "Owls Basketball", ""], ["Ander, Lee", "Hawks Soccer", "09"],
    ["Alex", "Owls Basketball", ""], ["Jay", "Hawks Soccer", ""],
  ]);
  assert.equal(ctx.campaign.participants.at(-1)?.teamId, "hawks");
});

test("invalid CSV rows, duplicate submissions and extra contact columns fail atomically", async () => {
  const ctx = preview("roster");
  for (const csv of [
    "name,team\nAnne,Owls Basketball\nBo,Bears Baseball",
    "name,team,jersey\nAnne,Owls Basketball,ABC",
    "name,team\nAnne,Owls Basketball\nAnne,Owls Basketball",
    "name,team,guardian\nAnne,Owls Basketball,Robert",
    "name,team\nAnne\u2014Test,Owls Basketball",
    "name,team\n" + "A".repeat(48_001),
  ]) await assert.rejects(upload(ctx, csv));
  await assert.rejects(submit(ctx, "add", { name: "MIA lane", team: "Hawks Soccer" }));
  assert.equal(ctx.campaign.participants.length, 2);
});

test("campaign writes, exports and pages require staff access to all teams in the organization", async () => {
  const ctx = preview();
  for (const data of [{ actor: { ...ctx.actor, minor: true } }, { role: "parent" as const },
    { actor: portalAccess(portalFixtures, "parent", new Date(portalPreviewTime))! },
    { teams: ctx.teams.slice(0, 1) }, { teams: ctx.teams.map(t => ({ ...t, organizationId: "other" })) }]) {
    const denied = { ...ctx, ...data };
    await assert.rejects(submit(denied, "end"));
    assert.throws(() => earningsRows(denied));
    assert.throws(() => rosterRows(denied));
    await assert.rejects(CampaignView({ ctx: denied }));
  }
  await assert.rejects(submit({ ...ctx, page: "roster" }, "end"));
  assert.equal(ctx.campaign.status, "active");
});

test("share tools encode exactly the campaign and individual links locally and hand off to Boss Engage", async () => {
  const ctx = preview("share");
  const html = renderToStaticMarkup(await CampaignView({ ctx }));
  for (const path of ["drive", "drive/m", "drive/a"]) {
    const link = ctx.origin + "/share/" + path;
    assert.ok(html.includes('href="' + link + '"'));
    assert.ok(html.includes(Buffer.from(await qrSvg(link)).toString("base64")));
  }
  assert.ok(html.includes('href="/app/messages?campaign=drive"'));
  assert.doesNotMatch(html, /\u2014|example\.invalid/);
});

test("staff pages provide campaign controls, independent CSV links, markup-safe outcomes and no controls after closure", async () => {
  const ctx = preview();
  const page = async (page: Page) => renderToStaticMarkup(await CampaignView({ ctx: { ...ctx, page } }));
  const dashboard = await page("overview");
  for (const label of ["Campaign controls", "Save dates", "Extend", "Duplicate", "Pause", "End fundraiser",
    "By product", "By day", "By participant", "By team", "export=earnings", "<sup>$</sup>115.00"]) {
    assert.ok(dashboard.includes(label), label);
  }
  assert.doesNotMatch(dashboard, /export=roster|\u2014/);
  assert.match(await page("roster"), /multipart\/form-data.*export=roster/);
  const challenges = { ...ctx, page: "challenges" as const };
  await submit(challenges, "create", { title: "Top <player>", prize: "Team shirt" });
  const challengeId = ctx.campaign.challenges[0].id;
  assert.match(await page("challenges"), /Top &lt;player&gt;.*Save changes.*Close challenge/);
  await submit(challenges, "close", { challengeId });
  await submit(ctx, "end");
  assert.doesNotMatch(await page("roster"), /Import CSV|Add participant/);
  assert.doesNotMatch(await page("overview"), /Save dates|End fundraiser|Resume/);
  assert.match(await page("challenges"), /Record outcome/);
  await submit(challenges, "outcome", { challengeId, participantId: "a", outcome: "Presented at camp" });
  assert.match(await page("challenges"), /Avery King.*Presented at camp/);
});
