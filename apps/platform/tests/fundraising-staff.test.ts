import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { openPortal } from "../scripts/back-office/accounts";
import { initializeFundraising, readFundraising, saveFundraising } from "../scripts/back-office/fundraising-store";
import { schema } from "../scripts/back-office/schema";
import { AgreementsView } from "../src/components/back-office/agreements";
import { CampaignView } from "../src/components/back-office/campaign";
import { resolveOffice } from "../src/lib/back-office/access";
import { currentPayout, payoutRows, sampleAgreement, updateAgreement } from "../src/lib/back-office/agreements";
import { campaignTotals, earningsRows, rosterRows, updateCampaign } from "../src/lib/back-office/campaign";
import { directory, initialState } from "../src/lib/back-office/fixtures";
import { recordTestSale } from "../src/lib/back-office/fundraising-receipts";
import { updateGroups, withGroups } from "../src/lib/back-office/groups";
import type { Context, State } from "../src/lib/back-office/model";

function context(state: State = initialState(), id = "winter", role = "coordinator") {
  const url = new URL("https://portal.invalid/?page=overview&campaign=" + id);
  return resolveOffice(withGroups(directory, state), role, state, url, "csrf")!.office!.ctx;
}
function form(action: string, data: Record<string, string> = {}) {
  const fields = new FormData();
  fields.set("action", action);
  for (const [key, value] of Object.entries(data)) fields.set(key, value);
  return fields;
}
function sale(ctx: Context, changes: Record<string, string> = {}) {
  return form("record-test-sale", {
    receipt: "TEST-Direct-01", participantId: ctx.campaign.participants[0].id, productId: "direct",
    quantity: "1", amount: "80.45", refund: "5", day: "2026-12-22", ...changes,
  });
}
const payouts = (ctx: Context): Context => ({ ...ctx, page: "payouts" });
const campaignHTML = async (ctx: Context) => renderToStaticMarkup(await CampaignView({ ctx }));
const payoutHTML = (ctx: Context) => renderToStaticMarkup(createElement(AgreementsView, { ctx: payouts(ctx) }));

function rates() {
  const terms = sampleAgreement();
  const result = form("agreement.save", {
    reference: "TEST-agreement-new", rep: String(terms.card.repCents / 100),
    manager: String(terms.card.managerCents / 100), method: terms.card.method,
  });
  terms.card.tiers.forEach((tier, i) => {
    result.set("from." + i, String(tier.from));
    result.set("tier." + i, String(tier.teamCents / 100));
  });
  for (const product of ["direct", "board"] as const) {
    for (const [key, split] of Object.entries(terms[product])) {
      result.set(product + "." + key + ".kind", split.kind);
      result.set(product + "." + key + ".amount", String(split.value / 100));
    }
  }
  result.set("direct.team.amount", "71.25");
  result.set("direct.rep.amount", "1.25");
  return result;
}

test("[3] a new fundraiser accepts scoped TEST receipts and reconciles earnings, rankings and CSV", async () => {
  const state = initialState();
  const before = structuredClone(state.books);
  updateGroups({ ...context(state), page: "groups" }, form("fundraiser-create", {
    name: "New travel fund", start: "2026-12-21", end: "2026-12-27", teamId: "owls,hawks",
    goal: "600", story: "Cover practice uniforms", deals: "",
  }));
  const ctx = context(state, state.campaigns.at(-1)!.id);
  const { campaign } = ctx;
  assert.throws(() => recordTestSale(ctx, sale(ctx)));
  const paused = await campaignHTML(ctx);
  assert.ok(paused.includes("/?page=preview&amp;campaign=" + campaign.id));
  assert.doesNotMatch(paused, /record-test-sale|href="\/share\//);
  await updateCampaign(ctx, form("resume"));
  const active = await campaignHTML(ctx);
  for (const label of ["record-test-sale", "TEST receipt reference", "Create or copy a fundraiser",
    "/team/owls", "/team/hawks", "#leaderboard", "#qr", "/share/" + campaign.id,
    "/app/messages?campaign=" + campaign.id]) assert.ok(active.includes(label), label);
  assert.doesNotMatch(active, /option value="board"/);
  recordTestSale(ctx, sale(ctx));
  const hawks = campaign.participants.find(p => p.teamId === "hawks")!;
  recordTestSale(ctx, sale(ctx, {
    participantId: hawks.id, productId: "card", quantity: "4", amount: "100.00", refund: "25",
    receipt: "TEST-Cards", day: "2026-12-21",
  }));
  assert.equal(campaign.sales.every(s => s.settled && s.reconciled), true);
  const data = campaignTotals(campaign);
  assert.deepEqual([data.raisedCents, data.refundCents, data.participants[0].id, data.teams[0].id],
    [18045, 3000, hawks.id, "hawks"]);
  assert.deepEqual(earningsRows(ctx)[2], [campaign.name, "2026-12-21", "Discount cards",
    hawks.name, "Hawks Soccer", 4, 10000, 2500]);
  assert.match(await campaignHTML(ctx), /TEST-Cards.*Settled and reconciled/);
  assert.throws(() => updateAgreement(payouts(ctx), form("agreement.calculate")));
  assert.deepEqual(state.books, before);
});

test("[3] a scheduled or expired fundraiser cannot record a receipt dated inside its window", async () => {
  for (const [start, end] of [["2026-12-23", "2027-01-20"], ["2026-12-01", "2026-12-21"]]) {
    const ctx = context();
    await updateCampaign(ctx, form("dates", { start, end }));
    const before = structuredClone(ctx.state);
    assert.doesNotMatch(await campaignHTML(ctx), /record-test-sale/);
    assert.throws(() => recordTestSale(ctx, sale(ctx, { day: start })));
    assert.deepEqual(ctx.state, before);
  }
});

test("[3] sales include the first and last campaign days and can resume after extension", async () => {
  const ctx = context();
  const today = "2026-12-22";
  await updateCampaign(ctx, form("dates", { start: "2026-12-21", end: "2026-12-21" }));
  await updateCampaign(ctx, form("extend", { end: today }));
  assert.match(await campaignHTML(ctx), /record-test-sale/);
  recordTestSale(ctx, sale(ctx, { day: ctx.campaign.start }));
  recordTestSale(ctx, sale(ctx, { day: ctx.campaign.end, receipt: "TEST-Last" }));
  assert.deepEqual(ctx.campaign.sales.map(s => s.day), ["2026-12-21", today]);
  const oneDay = context();
  await updateCampaign(oneDay, form("dates", { start: today, end: today }));
  recordTestSale(oneDay, sale(oneDay));
  assert.equal(oneDay.campaign.sales.length, 1);
});

test("[3] a future receipt inside an active campaign cannot change a pending calculation", async () => {
  const ctx = context();
  recordTestSale(ctx, sale(ctx));
  updateAgreement(payouts(ctx), form("agreement.calculate"));
  const before = structuredClone(ctx.state);
  const day = (await campaignHTML(ctx)).match(/<input[^>]*name="day"[^>]*>/)?.[0];
  assert.ok(day?.includes('max="2026-12-22"'));
  assert.throws(() => recordTestSale(ctx, sale(ctx, { day: "2026-12-23", receipt: "TEST-Tomorrow" })));
  assert.deepEqual(ctx.state, before);
});

test("[3] offline TEST evidence rejects invalid scope, dates, duplicate receipts and client settlement flags atomically", () => {
  const ctx = context();
  recordTestSale(ctx, sale(ctx));
  updateAgreement(payouts(ctx), form("agreement.calculate"));
  const before = structuredClone(ctx.state);
  for (const [key, value] of [
    ["receipt", "TEST-direct-01"], ["receipt", "Not a TEST receipt"], ["receipt", "TEST-"],
    ["participantId", ctx.state.campaigns[0].participants[0].id], ["teamId", "owls"], ["campaignId", "winter"],
    ["day", "2026-11-31"], ["day", "2026-12-22T00:00Z"], ["day", "2027-01-01"], ["quantity", "1.2"],
    ["quantity", "0"], ["amount", "0.010"], ["amount", "0"], ["amount", "2e4"], ["refund", "-1"],
    ["refund", "80.46"], ["refund", "80.000"], ["settled", "true"], ["reconciled", "true"],
    ["productId", "board"], ["productId", "card"], ["productId", "other"], ["action", "agreement.calculate"],
  ]) {
    const invalid = sale(ctx, { receipt: "TEST-other", [key]: value });
    assert.throws(() => recordTestSale(ctx, invalid), key);
  }
  const repeated = sale(ctx, { receipt: "TEST-other" });
  repeated.append("amount", "90");
  assert.throws(() => recordTestSale(ctx, repeated));
  assert.throws(() => recordTestSale(ctx, sale(ctx, { receipt: "TEST-other", productId: "card", amount: "25" })));
  for (const denied of [
    payouts(ctx), { ...ctx, teams: ctx.teams.slice(0, 1) }, { ...ctx, actor: { ...ctx.actor, minor: true } },
    { ...ctx, campaign: structuredClone(ctx.campaign) },
  ]) assert.throws(() => recordTestSale(denied, sale(ctx, { receipt: "TEST-other" })));
  assert.deepEqual(ctx.state, before);
});

test("[3] offline authority must cover the chosen participant even for a coordinator", async () => {
  const ctx = context();
  const owls = ctx.actor.teams.find(t => t.id === "owls")!;
  owls.actions = ["funds"];
  const hawks = ctx.campaign.participants.find(p => p.teamId === "hawks")!;
  const html = await campaignHTML(ctx);
  assert.ok(!html.includes('option value="' + ctx.campaign.participants[0].id + '"'));
  assert.ok(html.includes('option value="' + hawks.id + '"'));
  assert.throws(() => recordTestSale(ctx, sale(ctx)));
  recordTestSale(ctx, sale(ctx, { participantId: hawks.id }));
  assert.equal(ctx.campaign.sales[0].teamId, "hawks");
  await updateCampaign(ctx, form("end"));
  assert.throws(() => recordTestSale(ctx, sale(ctx, { participantId: hawks.id, receipt: "TEST-late" })));
});

test("[3] copied rates need a new agreement before sales, calculation or approval", async () => {
  const state = initialState();
  updateGroups({ ...context(state), page: "groups" }, form("fundraiser-duplicate", {
    name: "Away trip copy", campaignId: "winter", teamId: "hawks",
  }));
  const ctx = context(state, state.campaigns.at(-1)!.id);
  await updateCampaign(ctx, form("resume"));
  const html = await campaignHTML(ctx);
  assert.match(html, /Review the copied rates/);
  assert.doesNotMatch(html, /record-test-sale/);
  assert.throws(() => recordTestSale(ctx, sale(ctx)));
  assert.match(payoutHTML(ctx), /Proposed rates/);
  assert.doesNotMatch(payoutHTML(ctx), /agreement\.calculate|agreement\.approve/);
  updateAgreement(payouts(ctx), rates());
  recordTestSale(ctx, sale(ctx));
  assert.equal(ctx.campaign.sales.length, 1);
});

test("[3] coach manages roster, prizes and campaign lifecycle but may only read financial records", async () => {
  const state = initialState();
  const coordinator = context(state);
  recordTestSale(coordinator, sale(coordinator));
  updateAgreement(payouts(coordinator), form("agreement.calculate"));
  const coach = context(state, "winter", "coach");
  assert.doesNotMatch(await campaignHTML(coach), /record-test-sale/);
  assert.match(payoutHTML(coach), /Regional commission.*Export payouts CSV|Export payouts CSV.*Regional commission/);
  assert.doesNotMatch(payoutHTML(coach), /<form/);
  assert.throws(() => recordTestSale(coach, sale(coach, { receipt: "TEST-coach" })));
  for (const action of ["save", "calculate", "approve", "record"]) {
    assert.throws(() => updateAgreement(payouts(coach), form("agreement." + action, { receipt: "TEST-coach" })));
  }
  await updateCampaign({ ...coach, page: "roster" }, form("add", { name: "Unique Player", team: "Owls Basketball" }));
  assert.deepEqual(rosterRows(coach).at(-1), ["Unique Player", "Owls Basketball", ""]);
  const challenges: Context = { ...coach, page: "challenges" };
  await updateCampaign(challenges, form("create", { title: "Card sprint", prize: "Gear" }));
  const challengeId = coach.campaign.challenges[0].id;
  await updateCampaign(challenges, form("close", { challengeId }));
  await updateCampaign(challenges, form("outcome", { challengeId, participantId: coach.campaign.participants[0].id, outcome: "Delivered" }));
  assert.match(await campaignHTML(challenges), /Delivered/);
  await updateCampaign(coach, form("extend", { end: "2027-01-15" }));
  await updateCampaign(coach, form("pause"));
  assert.equal(coach.campaign.status, "paused");
  await updateCampaign(coach, form("end"));
  assert.equal(coach.campaign.status, "ended");
  assert.equal(currentPayout(coach.campaign)?.approved, null);
});

test("[3] PostgreSQL reloads preserve calculated, approved and recorded stages while new receipts invalidate stale work", async t => {
  const sql = schema();
  const db = await openPortal(sql);
  t.after(() => db.close());
  await initializeFundraising(db, sql.fundraising);
  let before = await readFundraising(db);
  const books = structuredClone(before.books);
  async function change(mutate: (ctx: Context) => void) {
    const next = structuredClone(before);
    mutate(context(next));
    next.revision++;
    assert.ok(await saveFundraising(db, before, next));
    before = await readFundraising(db);
    return context(before);
  }
  await change(ctx => updateAgreement(payouts(ctx), rates()));
  await change(ctx => recordTestSale(ctx, sale(ctx)));
  const calculate = (ctx: Context) => updateAgreement(payouts(ctx), form("agreement.calculate"));
  const approve = (ctx: Context) => updateAgreement(payouts(ctx), form("agreement.approve"));
  const calculated = await change(calculate);
  const line = currentPayout(calculated.campaign)!.calculation.lines[0];
  assert.deepEqual([line.teamCents, line.repCents, line.platformCents, line.refundsCents], [5375, 125, 2045, 500]);
  const changed = await change(ctx => recordTestSale(ctx, sale(ctx, { receipt: "TEST-extra", refund: "" })));
  assert.equal(changed.campaign.payout, null);
  assert.throws(() => approve(changed));
  const stale = structuredClone(calculated.state);
  approve(context(stale));
  stale.revision++;
  assert.equal(await saveFundraising(db, calculated.state, stale), false);
  await change(calculate);
  const approved = await change(approve);
  assert.equal(currentPayout(approved.campaign)?.approved?.personId, "coordinator");
  assert.throws(() => recordTestSale(approved, sale(approved, { receipt: "TEST-after" })));
  const paid = await change(ctx => updateAgreement(payouts(ctx), form("agreement.record", { receipt: "TEST-paid" })));
  assert.equal(currentPayout(paid.campaign)?.paid?.reference, "TEST-paid");
  assert.deepEqual(payoutRows(payouts(paid)).slice(1).map(row => row[4]), ["calculated", "approved", "paid"]);
  assert.throws(() => recordTestSale(paid, sale(paid, { receipt: "TEST-later" })));
  assert.deepEqual(before.books, books);
});
