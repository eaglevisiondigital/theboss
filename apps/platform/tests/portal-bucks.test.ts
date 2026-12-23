import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Funds } from "../src/components/portal/funds";
import { portalAccess } from "../src/lib/portal/access";
import {
  activeDiscount, discountGrant, familyFunds, merchantDesign, payFromBucks, previewLedger, teamFunds, setFamilyGoal,
  type BucksLedger, type RegistrationFee,
} from "../src/lib/portal/bucks";
import { portalFixtures, portalPreviewTime } from "../src/lib/portal/fixtures";

function actor(id: string) {
  const access = portalAccess(portalFixtures, id, new Date(portalPreviewTime));
  assert.ok(access);
  return access;
}

const fee: RegistrationFee = { id: "mia-hawks-winter", kidId: "mia", teamId: "hawks", amountCents: 11000, status: "unpaid" };
const parent = actor("parent");
const coach = actor("coach");

test("one posted family allocation set supports three independent views without pending or duplicate value", () => {
  const result = familyFunds(parent, previewLedger);
  assert.ok(result);
  assert.deepEqual(result.total, { raisedCents: 28500, spentCents: 2500, balanceCents: 26000 });
  assert.deepEqual(result.byKid.map(row => [row.id, row.balanceCents]), [["mia", 18000], ["leo", 8000]]);
  assert.deepEqual(result.byTeam.map(row => [row.id, row.balanceCents]), [["owls", 9500], ["hawks", 8500], ["bears", 8000]]);
  assert.deepEqual(result.byFundraiser.map(row => [row.id, row.balanceCents]), [["Fall drive", 9500], ["Winter drive", 16500]]);
  for (const rows of [result.byKid, result.byTeam, result.byFundraiser, result.funds]) {
    for (const column of ["raisedCents", "spentCents", "balanceCents"] as const) {
      assert.equal(rows.reduce((sum, row) => sum + row[column], 0), result.total[column]);
    }
  }
  assert.deepEqual(result.funds.map(row => [row.kidId, row.teamId, row.fundraiserId]),
    [["mia", "owls", "Fall drive"], ["mia", "hawks", "Winter drive"], ["leo", "bears", "Winter drive"]]);
  assert.deepEqual(result.targets, [{ kidId: "mia", goalCents: 30000 }, { kidId: "leo", goalCents: 15000 }]);
});

test("one fee appends one balanced internal transfer, leaving the old snapshot and unrelated teams unchanged", () => {
  assert.equal(payFromBucks(parent, previewLedger, fee), null);
  const ledger = { ...previewLedger, allocations: [...previewLedger.allocations,
    { ...previewLedger.allocations[1], id: "a5", fundraiserId: "Spring drive", amountCents: 2500 }] };
  const next = payFromBucks(parent, ledger, fee);
  assert.ok(next);
  assert.equal(previewLedger.transfers.length, 1);
  assert.equal(next.transfers.length, 2);
  assert.deepEqual(next.transfers[1].debits, [
    { allocationId: "a2", amountCents: 8500 }, { allocationId: "a5", amountCents: 2500 },
  ]);
  assert.deepEqual(familyFunds(parent, next)?.total, { raisedCents: 31000, spentCents: 13500, balanceCents: 17500 });
  assert.deepEqual(familyFunds(parent, next)?.payments.at(-1), { kidId: "mia", teamId: "hawks", amountCents: 11000 });
  assert.deepEqual(teamFunds(coach, next, "hawks"), { balanceCents: 11000, transferCount: 1 });
  assert.deepEqual(teamFunds(actor("team-admin"), next, "owls"), { balanceCents: 2500, transferCount: 1 });
  assert.equal(payFromBucks(parent, next, fee), null);
  assert.equal(payFromBucks(parent, next, { ...fee, id: "another", amountCents: 15001 }), null);
});

test("family and team balances require their own current access, even for adult staff", () => {
  for (const id of ["kid", "parent-empty", "spouse", "coach", "team-admin", "school-admin",
    "org-admin", "platform-admin", "supporter", "supporter-bucks"]) {
    assert.equal(familyFunds(actor(id), previewLedger), null);
    assert.equal(payFromBucks(actor(id), previewLedger, fee), null);
    if (!["coach", "team-admin"].includes(id)) assert.equal(teamFunds(actor(id), previewLedger, "owls"), null);
  }
  assert.equal(teamFunds(parent, previewLedger, "owls"), null);
  assert.equal(teamFunds(coach, previewLedger, "bears"), null);
  assert.equal(teamFunds(actor("team-admin"), previewLedger, "hawks"), null);
  assert.equal(payFromBucks({ ...parent, minor: true }, previewLedger, fee), null);
  assert.equal(teamFunds({ ...coach, minor: true }, previewLedger, "owls"), null);
  assert.equal(payFromBucks(null, previewLedger, fee), null);
});

test("a fee cannot consume a different household or organization's credits regardless of aggregate balance", () => {
  for (const change of [{ householdId: "other" }, { organizationId: "other" }]) {
    const isolated = {
      ...previewLedger,
      allocations: previewLedger.allocations.map(row => row.id === "a2" ? row : { ...row, ...change }),
      transfers: previewLedger.transfers.map(row => ({ ...row, ...change })),
    };
    assert.equal(familyFunds(parent, isolated)?.total.balanceCents, 8500);
    assert.deepEqual(familyFunds(parent, isolated)?.payments, []);
    assert.equal(payFromBucks(parent, isolated, fee), null);
  }
  for (const change of [{ status: "paid" }, { kidId: "leo" }, { kidId: "avery" }, { teamId: "missing" },
    { id: "" }, { amountCents: -1 }, { amountCents: 0 }, { amountCents: 4.2 }, { amountCents: 26001 }]) {
    assert.equal(payFromBucks(parent, previewLedger, { ...fee, ...change }), null);
  }
});

test("duplicate, overdrawn, mismatched and incomplete journal entries cannot produce balances or new transfers", () => {
  const { allocations, transfers } = previewLedger;
  const bad: BucksLedger[] = [
    { ...previewLedger, allocations: [...allocations, allocations[0]] },
    { ...previewLedger, allocations: [...allocations, { ...allocations[0], id: "new", fundraiserId: "" }] },
    { ...previewLedger, transfers: [...transfers, transfers[0]] },
    { ...previewLedger, transfers: [{ ...transfers[0], teamCreditCents: 2501 }] },
    { ...previewLedger, transfers: [{ ...transfers[0], householdId: "other" }] },
    { ...previewLedger, transfers: [{ ...transfers[0], debits: [{ allocationId: "a4", amountCents: 2500 }] }] },
    { ...previewLedger, transfers: [{ ...transfers[0], teamCreditCents: 12001,
      debits: [{ allocationId: "a1", amountCents: 12001 }] }] },
  ];
  for (const ledger of bad) {
    assert.equal(familyFunds(parent, ledger), null);
    assert.equal(teamFunds(coach, ledger, "owls"), null);
    assert.equal(payFromBucks(parent, ledger, fee), null);
  }
});

test("a purchase or at least $25 in support grants one calendar year to that person only", () => {
  const start = "2026-12-22T12:00:00.000Z";
  const gift = discountGrant("a", "support", 2500, start);
  const purchase = discountGrant("b", "purchase", 1800, start);
  assert.ok(gift && purchase);
  assert.equal(gift.expiry, "2027-12-22T12:00:00.000Z");
  assert.equal(activeDiscount("a", [gift, purchase], start), gift);
  assert.equal(activeDiscount("b", [gift, purchase], "2027-12-22T11:59:59.999Z"), purchase);
  assert.equal(activeDiscount("c", [gift, purchase], start), null);
  assert.equal(activeDiscount("a", [gift], gift.expiry), null);
  assert.equal(activeDiscount("a", [gift], "2026-12-22T11:59:59Z"), null);
  assert.equal(activeDiscount("a", [{ ...gift, expiry: "2030-01-01T00:00:00Z" }], start), null);
  assert.equal(discountGrant("a", "support", 2499, start), null);
  assert.equal(discountGrant("a", "support", 2500.1, start), null);
  assert.ok(discountGrant("a", "support", 2501, start));
  assert.equal(discountGrant("a", "purchase", 0, start), null);
  assert.equal(discountGrant("a", "purchase", 500, "2025-02-29T00:00:00Z"), null);
  assert.equal(discountGrant("a", "purchase", 500, "2028-02-29T00:00:00Z")?.expiry, "2029-02-28T00:00:00.000Z");
});

test("merchant design keeps Eagle Vision as NMI partner and settlement with each unconnected organization", () => {
  for (const id of ["district", "club"]) {
    assert.deepEqual(merchantDesign(id), { partner: "Eagle Vision", gateway: "NMI", merchantOrganizationId: id,
      settlementOrganizationId: id, connected: false, paymentsEnabled: false });
  }
  assert.equal(merchantDesign(""), null);
});

test("Funds and Fundraising render current balances, links and child progress only for the parent", () => {
  const page = (id: string, search: string) => renderToStaticMarkup(createElement(Funds, {
    access: actor(id), ledger: previewLedger, query: new URLSearchParams(search),
  }));
  for (const group of ["kid", "team", "fundraiser"]) {
    const html = page("parent", "view=funds&by=" + group);
    assert.match(html, /Boss Bucks Balance/);
    assert.match(html, /\$260\.00/);
    assert.match(html, /view=registrations&amp;team=owls/);
    assert.doesNotMatch(html, /prior-season|personId|householdId|allocationId/);
    assert.ok(html.includes('aria-current="page" href="/?view=funds&amp;by=' + group + '"'));
  }
  const fundraising = page("parent", "view=fundraising");
  assert.match(fundraising, /Mia Lane/);
  assert.match(fundraising, /Leo Lane/);
  assert.match(fundraising, /Winter drive/);
  assert.match(fundraising, /<progress/);
  assert.equal(page("parent", "view=funds&by=team&by=kid"), "");
  for (const id of ["kid", "parent-empty", "spouse", "coach", "team-admin", "supporter-bucks"]) {
    assert.equal(page(id, "view=funds"), "");
    assert.equal(page(id, "view=fundraising"), "");
  }
});

test("only a linked guardian can change a child's family target and the change leaves the ledger intact", () => {
  const edited = setFamilyGoal(parent, previewLedger, "mia", "400.50");
  assert.ok(edited);
  assert.equal(edited.targets.find(t => t.kidId === "mia")?.goalCents, 40050);
  assert.equal(edited.allocations, previewLedger.allocations);
  assert.equal(edited.transfers, previewLedger.transfers);
  for (const id of ["kid", "coach", "parent-empty", "platform-admin"]) {
    assert.equal(setFamilyGoal(actor(id), previewLedger, "mia", "100"), null);
  }
  assert.equal(setFamilyGoal(parent, previewLedger, "avery", "200"), null);
  assert.equal(setFamilyGoal(parent, previewLedger, "mia", "-10"), null);
});
