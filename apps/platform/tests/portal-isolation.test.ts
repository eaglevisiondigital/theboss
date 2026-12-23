import assert from "node:assert/strict";
import test from "node:test";
import { portalAccess } from "../src/lib/portal/access";
import { familyFunds, payFromBucks, previewLedger, teamFunds } from "../src/lib/portal/bucks";
import { portalFixtures as directory, portalPreviewTime } from "../src/lib/portal/fixtures";
import { changeRegistration, initialBook } from "../src/lib/portal/registrations";

const parent = portalAccess(directory, "parent", new Date(portalPreviewTime))!;
const coach = portalAccess(directory, "coach", new Date(portalPreviewTime))!;

for (const [kidId, offeringId, teamId, amount, source, expected] of [
  ["leo", "clinic", "bears", 1800, "a3", [9500, 8500, 6200]],
  ["mia", "soccer", "hawks", 6000, "a2", [9500, 2500, 8000]],
] as const) {
  test("signed " + offeringId + " debits only " + kidId + " on " + teamId, () => {
    const book = initialBook();
    const post = (action: string) => {
      const data = new FormData();
      for (const [k, v] of Object.entries({ action, offeringId, kidId, signature: parent.name, agree0: offeringId,
        teamId: "owls", amountCents: "1", allocationId: "a1" })) data.set(k, v);
      return changeRegistration(directory, parent, book, data);
    };
    const balances = () => familyFunds(parent, book.ledger)?.funds.map(row => row.balanceCents);
    assert.deepEqual(balances(), [9500, 8500, 8000]);
    assert.equal(post("sign"), true);
    assert.equal(post("bucks"), true);
    assert.equal(post("bucks"), false);
    assert.deepEqual(balances(), expected);
    const entry = book.ledger.transfers.at(-1)!;
    assert.equal(entry.teamId, teamId);
    assert.equal(entry.kidId, kidId);
    assert.equal(entry.teamCreditCents, amount);
    assert.deepEqual(entry.debits, [{ allocationId: source, amountCents: amount }]);
  });
}

test("a sibling on the very same team cannot cover a one-cent shortage, even with pending credits", () => {
  const actor = { ...parent, kids: parent.kids.map(k => k.id === "mia" ? { ...k, teamIds: [...k.teamIds, "bears"] } : k) };
  const ledger = { ...previewLedger, allocations: [{ ...previewLedger.allocations[2], id: "sibling", kidId: "mia" }, ...previewLedger.allocations] };
  const fee = { id: "clinic", kidId: "leo", teamId: "bears", status: "unpaid", amountCents: 8001 };
  assert.equal(payFromBucks(actor, ledger, fee), null);
  const next = payFromBucks(actor, ledger, { ...fee, amountCents: 8000 });
  assert.deepEqual(next?.transfers.at(-1)?.debits, [{ allocationId: "a3", amountCents: 8000 }]);
  assert.equal(ledger.transfers.length, 1);
});

test("projections reject cross-team and cross-child history even when totals balance", () => {
  for (const patch of [{ kidId: "leo" }, { teamId: "hawks" }]) {
    const ledger = { ...previewLedger, transfers: [{ ...previewLedger.transfers[0], ...patch }] };
    assert.equal(familyFunds(parent, ledger), null);
    assert.equal(teamFunds(coach, ledger, "owls"), null);
  }
});
