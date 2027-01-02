import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BooksView } from "../src/components/back-office/books";
import { familyBooks, initialBooks, settlementBooks, teamBooks, updateBooks } from "../src/lib/back-office/books";
import type { Campaign, Context } from "../src/lib/back-office/model";
import { portalAccess } from "../src/lib/portal/access";
import { payFromBucks, postedAllocations, type BucksLedger } from "../src/lib/portal/bucks";
import { portalFixtures, portalPreviewTime } from "../src/lib/portal/fixtures";

function actor(id: string) {
  const access = portalAccess(portalFixtures, id, new Date(portalPreviewTime));
  assert.ok(access);
  return access;
}

function context(role: Context["role"]): Context {
  const access = actor(role);
  const campaigns = ["fall", "winter", "spring"].map((id): Campaign => {
    const teams = portalFixtures.teams.filter(t => (t.id === "bears") === (id === "spring"));
    return {
      id, name: id, organizationId: "district", teamIds: teams.map(t => t.id),
      start: "2026-12-01", end: "2026-12-31", status: "active",
      participants: teams.flatMap(team => team.roster.map(({ kidId }) => ({
        id: team.id + kidId, teamId: team.id, kidId, name: portalFixtures.kids.find(k => k.id === kidId)!.name,
      }))),
      challenges: [], sales: [], agreement: null, payout: null,
    };
  });
  return {
    actor: access, role, teams: access.teams, teamId: "owls", campaign: campaigns[0],
    page: role === "parent" ? "family" : role === "org-admin" ? "settlement" : "books",
    origin: "https://preview.invalid", csrf: "test", state: { campaigns, books: initialBooks(), revision: 0 },
  };
}

function form(action: string, feeId: string, method = "", note = "") {
  const fields = new FormData();
  for (const [key, value] of Object.entries({ action, feeId, method, note })) fields.set(key, value);
  return fields;
}

const render = (ctx: Context) => renderToStaticMarkup(createElement(BooksView, { ctx }));

test("one cent short fails even when the family has other kids, teams, campaigns and pending credits", () => {
  const ctx = context("parent");
  const parent = ctx.actor;
  parent.kids.find(k => k.id === "leo")!.teamIds.push("owls");
  const { ledger } = ctx.state.books;
  const fee = { id: "session", kidId: "mia", teamId: "owls", fundraiserId: "fall", status: "unpaid", amountCents: 9501 };
  const original = structuredClone(ledger);
  for (const change of [
    { kidId: "leo" }, { teamId: "hawks" }, { fundraiserId: "winter" }, { status: "pending" as const },
    { householdId: "other" }, { organizationId: "other" },
  ]) {
    const extra = { ...ledger.allocations[0], id: "extra", ...change };
    assert.equal(payFromBucks(parent, { ...ledger, allocations: [...ledger.allocations, extra] }, fee), null);
  }
  assert.deepEqual(ledger, original);
  assert.ok(payFromBucks(parent, ledger, { ...fee, amountCents: 9500 }));
});

test("a fundraiser exception is limited to its authorized source, household, destination and fee on write and replay", () => {
  const parent = actor("parent");
  const { ledger } = initialBooks();
  const fee = { id: "session", kidId: "mia", teamId: "hawks", fundraiserId: "fall", status: "unpaid", amountCents: 3000 };
  assert.equal(payFromBucks(parent, ledger, fee), null);
  const rule = { kidId: fee.kidId, teamId: fee.teamId, feeId: fee.id };
  const permitted: BucksLedger = {
    ...ledger, allocations: ledger.allocations.map(a => a.id === "fall-mia" ? { ...a, transferTo: rule } : a),
  };
  const next = payFromBucks(parent, permitted, fee);
  assert.ok(next && postedAllocations(next));
  assert.equal(postedAllocations({ ...next, allocations: ledger.allocations }), null);
  assert.equal(payFromBucks(parent, permitted, { ...fee, id: "other" }), null);
  assert.equal(payFromBucks(parent, permitted, { ...fee, fundraiserId: "winter", amountCents: 8501 }), null);
  const foreign = { ...ledger.allocations[1], transferTo: rule };
  assert.equal(payFromBucks(parent, { ...ledger, allocations: [foreign], transfers: [] }, fee), null);
});

test("family rollups partition the same ledger, with no pending amounts or another family's funds", () => {
  const ctx = context("parent");
  const family = familyBooks(ctx);
  assert.ok(family);
  const { account } = family;
  assert.deepEqual(account.total, { raisedCents: 32500, spentCents: 2500, balanceCents: 30000 });
  for (const rows of [account.funds, account.byKid, account.byTeam, account.byFundraiser]) {
    for (const column of ["raisedCents", "spentCents", "balanceCents"] as const) {
      assert.equal(rows.reduce((sum, row) => sum + row[column], 0), account.total[column]);
    }
  }
  assert.deepEqual(family.entries.map(e => [e.kidId, e.teamId, e.fundraiserId]), [
    ["mia", "owls", "fall"], ["mia", "hawks", "fall"], ["mia", "owls", "winter"],
    ["mia", "hawks", "winter"], ["leo", "bears", "spring"],
  ]);
  const html = render(ctx);
  for (const label of ["By kid", "By team", "By fundraiser", "Mia Lane", "Leo Lane", "Pay with Boss Bucks"]) {
    assert.ok(html.includes(label));
  }
  assert.doesNotMatch(html, /Avery|Shooting camp|Mark as paid|householdId|\u2014/);
  assert.throws(() => updateBooks(ctx, form("bucks", "camp")));
  assert.throws(() => updateBooks(ctx, form("bucks", "baseball")));
});

test("Boss Bucks debits and credits once, without a processor, and reports end-of-campaign state separately", t => {
  const fetch = t.mock.method(globalThis, "fetch", () => { throw new Error("Unexpected network request"); });
  const parent = context("parent");
  const coach = context("coach");
  coach.state = parent.state;
  const before = teamBooks(coach);
  assert.ok(before);
  assert.equal(before.account.balanceCents, 2500);
  const fields = form("bucks", "basketball");
  fields.set("amountCents", "1");
  fields.set("teamId", "hawks");
  fields.set("fundraiserId", "winter");
  updateBooks(parent, fields);
  const { transfers } = parent.state.books.ledger;
  assert.equal(transfers.length, 2);
  assert.deepEqual(transfers[1], {
    personId: "parent", feeId: "basketball", teamId: "owls", kidId: "mia", fundraiserId: "fall",
    organizationId: "district", householdId: "family", teamCreditCents: 4500,
    debits: [{ allocationId: "fall-mia", amountCents: 4500 }],
  });
  assert.equal(familyBooks(parent)?.account.total.balanceCents, 25500);
  const team = teamBooks(coach);
  assert.ok(team);
  assert.equal(team.account.balanceCents, 7000);
  const drive = team.drives.find(d => d.id === "fall")!;
  assert.deepEqual([drive.raisedCents, drive.spentCents, drive.balanceCents], [15500, 7000, 8500]);
  assert.equal(drive.availableCents, 7000);
  assert.equal(drive.transferState, "Awaiting fundraiser end");
  assert.equal(team.fees.find(f => f.id === "basketball")?.method, "Boss Bucks");
  coach.state.campaigns.find(c => c.id === "fall")!.status = "ended";
  assert.equal(teamBooks(coach)?.drives.find(d => d.id === "fall")?.transferState, "Pending transfer · processing off");
  assert.throws(() => updateBooks(parent, fields));
  assert.throws(() => updateBooks(coach, form("withdraw", "basketball")));
  assert.equal(fetch.mock.callCount(), 0);
});

test("offline methods preserve the admin note and identity without a wallet movement or second payment", () => {
  for (const method of ["Check", "Cash", "Cash App", "Venmo", "Other"]) {
    const admin = context("team-admin");
    const before = structuredClone(admin.state.books.ledger);
    const fields = form("offline", "basketball", method, "  Receipt 415  ");
    updateBooks(admin, fields);
    const record = admin.state.books.registrations.find(f => f.id === "basketball")!;
    assert.equal(record.offline?.recordedBy, admin.actor.personId);
    assert.equal(record.offline?.note, "Receipt 415");
    assert.equal(record.offline?.method, method);
    const row = teamBooks(admin)!.fees.find(f => f.id === "basketball")!;
    assert.deepEqual([row.owedCents, row.paidCents, row.method], [0, 4500, method]);
    assert.match(render(admin), /Receipt 415/);
    assert.throws(() => updateBooks(admin, fields));
    const parent = context("parent");
    parent.state = admin.state;
    assert.doesNotMatch(render(parent), /Receipt 415/);
    assert.throws(() => updateBooks(parent, form("bucks", "basketball")));
    assert.deepEqual(admin.state.books.ledger, before);
  }
});

test("a stale, forged, unscoped or ambiguous registration cannot change the books", () => {
  const admin = context("team-admin");
  const duplicate = form("offline", "camp", "Cash", "Receipt");
  duplicate.append("feeId", "basketball");
  for (const fields of [duplicate, form("offline", "camp", "Card", "Receipt"), form("offline", "camp", "Cash", " "),
    form("offline", "camp", "Cash", "No\u2014dash"), form("offline", "soccer", "Venmo", "Receipt"),
    form("offline", "clinic", "Other", "Receipt"), form("bucks", "basketball")]) {
    assert.throws(() => updateBooks(admin, fields));
  }
  for (const role of ["coach", "parent"] as const) {
    assert.throws(() => updateBooks(context(role), form("offline", "basketball", "Cash", "Receipt")));
  }
  const prior = admin.state.books.registrations.find(f => f.id === "clinic")!;
  prior.amountCents += 1;
  assert.equal(teamBooks(admin), null);
  assert.throws(() => updateBooks(admin, form("offline", "camp", "Cash", "Receipt")));
});

test("team books and family records exclude other scopes, minors and non-family accounts", () => {
  const coach = context("coach");
  assert.match(render(coach), /Avery King/);
  assert.doesNotMatch(render(coach), /Leo Lane|Admin note|Mark as paid|Pay with Boss Bucks|householdId|\u2014/);
  assert.equal(teamBooks({ ...coach, teamId: "bears" }), null);
  const parent = context("parent");
  for (const id of ["kid", "supporter", "parent-empty", "school-admin", "org-admin", "platform-admin"]) {
    for (const ctx of [coach, parent]) {
      assert.equal(render({ ...ctx, actor: actor(id) }), "");
    }
  }
  assert.equal(render({ ...parent, actor: { ...parent.actor, minor: true } }), "");
  assert.equal(render({ ...coach, actor: { ...coach.actor, minor: true } }), "");
});

test("organization settlement and chargeback slots are empty, scoped and disconnected", () => {
  const org = context("org-admin");
  const slots = settlementBooks(org);
  assert.ok(slots);
  assert.equal(slots.length, 1);
  const [slot] = slots;
  assert.deepEqual(slot.design, {
    partner: "Eagle Vision", gateway: "NMI", merchantOrganizationId: "district", settlementOrganizationId: "district",
    connected: false, paymentsEnabled: false,
  });
  assert.deepEqual([slot.merchantRef, slot.bankRef, slot.settlements, slot.chargebacks], [null, null, [], []]);
  const html = render(org);
  assert.match(html, /No settlements./);
  assert.match(html, /No chargebacks./);
  assert.doesNotMatch(html, /<form|<button|Mia Lane/);
  assert.equal(render({ ...org, actor: actor("platform-admin") }), "");
  assert.throws(() => updateBooks(org, form("settle", "camp")));
});

test("TEST read-back displays only matched organization, merchant and sale", async () => {
  const { settlementProof } = await import("../scripts/back-office/settlement-proof");
  const { district, other } = await settlementProof();
  const org = context("org-admin");
  const testReport = {settlements:[...district.settlements,...other.settlements],
    chargebacks:[...district.chargebacks,{...district.chargebacks[0],transactionRef:"TEST-UNMATCHED"}]};
  const html = render({...org,testReport});
  assert.match(html,/TEST-merchant-district/);
  assert.match(html,/TEST-bank-district/);
  assert.match(html,/125.*settled.*TEST-T1.*2027-01-12.*25.*open/);
  assert.doesNotMatch(html,/TEST-UNMATCHED|TEST-bank-other|<form|<button/);
  assert.equal(render({...org,testReport,actor:actor("school-admin")}),"");
  assert.equal(render({...org,testReport,actor:{...org.actor,minor:true}}),"");
});
