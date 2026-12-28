import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgreementsView } from "../src/components/back-office/agreements";
import {
  allocate, currentPayout, payoutRows, sampleAgreement, updateAgreement,
} from "../src/lib/back-office/agreements";
import type { Campaign, Context, Sale } from "../src/lib/back-office/model";
import { initialBooks } from "../src/lib/back-office/books";
import { portalAccess } from "../src/lib/portal/access";
import { portalFixtures, portalPreviewTime } from "../src/lib/portal/fixtures";

const direct: Sale = {
  id: "gift", day: "2026-12-17", productId: "direct", teamId: "owls", participantId: "p1",
  quantity: 1, grossCents: 10005, refundCents: 500, settled: true, reconciled: true,
};
const card: Sale = { ...direct, id: "card", productId: "card", quantity: 11, grossCents: 27500, refundCents: 2500 };

function setup(): Context {
  const directory = { ...portalFixtures, teams: portalFixtures.teams.map(team => team.id !== "hawks" ? team : {
    ...team, staff: [...team.staff, { personId: "team-admin", role: "team-admin" as const, actions: [] }],
  }) };
  const actor = portalAccess(directory, "team-admin", new Date(portalPreviewTime))!;
  const teams = actor.teams;
  const campaign: Campaign = {
    id: "winter", name: "Winter", start: "2026-12-01", end: "2026-12-31", status: "active",
    organizationId: "district", teamIds: ["owls", "hawks"], sales: [{ ...direct }, { ...card }],
    participants: [
      { id: "p1", kidId: "mia", name: "Mia", teamId: "owls" },
      { id: "p2", kidId: "mia", name: "Mia", teamId: "hawks" },
    ],
    challenges: [], agreement: sampleAgreement(), payout: null,
  };
  return {
    actor, teams, campaign, teamId: "owls", role: "coordinator", page: "payouts", csrf: "test", origin: "http://localhost",
    state: { campaigns: [campaign], revision: 0, books: initialBooks() },
  };
}

function command(action: string) {
  const form = new FormData();
  form.set("action", "agreement." + action);
  return form;
}

function termsForm() {
  const form = command("save");
  const { card } = sampleAgreement();
  card.tiers.forEach(({ from, teamCents }, i) => {
    form.set("from." + i, String(from));
    form.set("tier." + i, String(teamCents / 100));
  });
  form.set("method", "retroactive");
  form.set("reference", "TEST-2");
  form.set("rep", "0.65");
  form.set("manager", "0.15");
  for (const product of ["direct", "board"]) {
    for (const [payee, kind, value] of [
      ["team", "percent", "52.25"], ["rep", "dollars", "1.25"], ["manager", "percent", "1"],
    ]) {
      form.set(product + "." + payee + ".kind", kind);
      form.set(product + "." + payee + ".amount", value);
    }
  }
  return form;
}

const html = (ctx: Context) => renderToStaticMarkup(createElement(AgreementsView, { ctx }));

test("mixed agreement applies integer percent and dollars to the correct product, retaining separate balances", () => {
  const ctx = setup();
  ctx.campaign.sales.push({ ...direct, id: "board", productId: "board", quantity: 2 });
  const form = termsForm();
  form.set("board.team.kind", "dollars");
  form.set("board.team.amount", "3.14");
  updateAgreement(ctx, form);
  const { lines } = allocate(ctx.campaign);
  assert.deepEqual(lines[0], {
    productId: "direct", teamId: "owls", teamCents: 4966, repCents: 125, managerCents: 95,
    platformCents: 4319, refundsCents: 500, recognitionIssued: false, walletIssuedCents: 0,
  });
  assert.equal(lines[2].teamCents, 628);
  assert.equal(lines[2].repCents, 250);
  assert.equal(lines[1].repCents, 650);
  assert.equal(lines[1].managerCents, 150);
});

test("card tiers use each team's net volume, the campaign method, rates and commissions", () => {
  const { campaign } = setup();
  campaign.sales.push({ ...card, id: "second", teamId: "hawks", participantId: "p2", quantity: 9, grossCents: 22500, refundCents: 0 });
  const { lines } = allocate(campaign);
  assert.equal(lines[1].teamCents, 10200);
  assert.equal(lines[1].repCents, 1000);
  assert.equal(lines[1].managerCents, 500);
  assert.equal(lines[1].platformCents, 13300);
  assert.equal(lines[1].refundsCents, 2500);
  assert.equal(lines[2].teamCents, 9000);
  campaign.agreement!.card.method = "retroactive";
  assert.equal(allocate(campaign).lines[1].teamCents, 12000);
  campaign.agreement!.card.tiers[1].teamCents = 1215;
  assert.equal(allocate(campaign).lines[1].teamCents, 12150);
  assert.equal(allocate(campaign).lines[2].teamCents, 9000);
});

test("all five configured tiers follow the progressive and retroactive card economics examples", () => {
  const { campaign } = setup();
  const terms = campaign.agreement!.card;
  terms.tiers.forEach((tier, index) => { tier.from = index + 1; });
  campaign.sales = [{ ...card, grossCents: 12500, quantity: 5, refundCents: 0 }];
  assert.equal(allocate(campaign).lines[0].teamCents, 7000);
  terms.method = "retroactive";
  assert.equal(allocate(campaign).lines[0].teamCents, 9000);
});

test("full refunds cannot create an approved payout or retain a commission", () => {
  const ctx = setup();
  for (const sale of ctx.campaign.sales) sale.refundCents = sale.grossCents;
  updateAgreement(ctx, command("calculate"));
  const payout = currentPayout(ctx.campaign)!;
  for (const line of payout.calculation.lines) {
    assert.deepEqual([line.teamCents, line.repCents, line.managerCents, line.platformCents], [0, 0, 0, 0]);
  }
  assert.throws(() => updateAgreement(ctx, command("approve")));
  assert.doesNotMatch(html(ctx), /Approve calculation/);
});

test("a bad agreement, excessive fixed split or duplicate threshold leaves the calculation intact", () => {
  const ctx = setup();
  updateAgreement(ctx, command("calculate"));
  const before = structuredClone(ctx.campaign);
  for (const [key, value] of [
    ["direct.team.amount", "99.01"], ["direct.rep.amount", "90.00"], ["board.team.amount", "0.009"],
    ["manager", "-1"], ["from.0", "2"], ["from.1", "1"], ["tier.4", "25"], ["method", "invalid"],
    ["rep", ""], ["reference", "=FORMULA()"],
  ]) {
    const form = termsForm();
    form.set(key, value);
    assert.throws(() => updateAgreement(ctx, form));
    assert.deepEqual(ctx.campaign, before);
  }
  updateAgreement(ctx, termsForm());
  assert.equal(ctx.campaign.payout, null);
});

test("agreement, sale identity, scope and reconciliation guard the calculation", () => {
  const ctx = setup();
  for (const invalid of [
    { ...card, id: direct.id }, { ...card, teamId: "hawks" }, { ...card, settled: false },
    { ...card, reconciled: undefined }, { ...card, refundCents: 1 }, { ...card, quantity: 2.1 },
    { ...card, day: "2027-01-01" }, { ...card, grossCents: 10 },
  ]) {
    ctx.campaign.sales[1] = invalid;
    assert.throws(() => updateAgreement(ctx, command("calculate")));
    assert.equal(ctx.campaign.payout, null);
  }
  ctx.campaign.sales[1] = card;
  ctx.campaign.agreement = null;
  for (const action of ["calculate", "approve", "record"]) {
    const form = command(action);
    form.set("receipt", "TEST-3");
    assert.throws(() => updateAgreement(ctx, form));
    assert.equal(ctx.campaign.payout, null);
  }
});

test("test history follows calculation and approval exactly once, with no fee or wallet writes", () => {
  const ctx = setup();
  const before = structuredClone(ctx.state.books);
  const receipt = command("record");
  receipt.set("receipt", "TEST-5");
  receipt.set("amount", "1");
  assert.throws(() => updateAgreement(ctx, command("approve")));
  assert.throws(() => updateAgreement(ctx, receipt));
  updateAgreement(ctx, command("calculate"));
  assert.throws(() => updateAgreement(ctx, receipt));
  updateAgreement(ctx, command("approve"));
  for (const action of ["calculate", "approve", "record"]) assert.throws(() => updateAgreement(ctx, command(action)));
  assert.throws(() => updateAgreement(ctx, termsForm()));
  updateAgreement(ctx, receipt);
  assert.throws(() => updateAgreement(ctx, receipt));
  assert.equal(currentPayout(ctx.campaign)?.paid?.reference, "TEST-5");
  const rows = payoutRows(ctx);
  assert.equal(rows.length, 7);
  assert.deepEqual(rows.slice(4).map(row => [row[4], row[8]]), [["calculated", 10200], ["approved", 10200], ["paid", 10200]]);
  assert.deepEqual(ctx.state.books, before);
  assert.match(html(ctx), /TEST-5/);
  assert.doesNotMatch(html(ctx), /\u2014/);
});

test("corrected, mismatched and orphaned payout records cannot be shown, exported or approved", () => {
  const ctx = setup();
  updateAgreement(ctx, command("calculate"));
  for (const edit of [
    (c: Campaign) => { c.sales[0].id = "replacement"; },
    (c: Campaign) => { c.payout!.calculation.lines[0].teamCents++; },
    (c: Campaign) => { c.id = "other"; },
    (c: Campaign) => { c.agreement = null; },
  ]) {
    const copy = structuredClone(ctx);
    edit(copy.campaign);
    assert.equal(currentPayout(copy.campaign), null);
    assert.equal(payoutRows(copy).length, 1);
    assert.doesNotMatch(html(copy), /Approve calculation/);
    assert.throws(() => updateAgreement(copy, command("approve")));
  }
});

test("coach has read-only payout access and a partial roster, parent, or minor has none", () => {
  const ctx = setup();
  updateAgreement(ctx, command("calculate"));
  ctx.actor = portalAccess(portalFixtures, "coach", new Date(portalPreviewTime))!;
  assert.throws(() => updateAgreement(ctx, command("approve")));
  ctx.role = "coach";
  assert.doesNotMatch(html(ctx), /<form/);
  assert.match(html(ctx), /Regional commission/);
  assert.throws(() => updateAgreement(ctx, command("approve")));
  for (const denied of [
    { ...ctx, teams: ctx.teams.slice(1) }, { ...ctx, role: "parent" as const },
    { ...ctx, actor: { ...ctx.actor, minor: true } },
  ]) {
    assert.throws(() => payoutRows(denied));
    assert.throws(() => html(denied));
  }
});
