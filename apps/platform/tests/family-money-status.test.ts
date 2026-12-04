import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FamilyMoneyStatusView } from "../src/components/family-hub/money-status";
import { parseFamilyHouseholdId } from "../src/lib/family-hub/input";
import {
  decodeFamilyMoneyStatus,
  familyMoneyStatusHref,
  familyMoneyStatusPath,
  type FamilyMoneyStatus,
} from "../src/lib/family-hub/money-status";

const id = (n: number) => `12345678-aaaa-2345-3456-${String(n).padStart(12, "0")}`;
const status: FamilyMoneyStatus = {
  households: [{ id: id(1), name: "River" }, { id: id(2), name: "River" }],
  household_id: id(2),
  wallets: [{
    id: id(3), currency: "USD", available_minor: "9007199254740993",
    organizations: [{ id: id(4), name: "Synthetic League", available_minor: "9007199254740993" }],
  }, { id: id(5), currency: "CAD", available_minor: "750", organizations: [] }],
  discounts: [{ id: id(6), name: "Digital membership", subject_type: "person", state: "trial", tier: "local", ends_at: "2026-12-25T00:00:00Z" },
    { id: id(7), name: "Family membership", subject_type: "household", state: "expired", tier: null, ends_at: null }],
  fundraising: [{ id: id(8), participant: "Synthetic participant", campaign: "Synthetic fundraiser", currency: "USD", confirmed_minor: "2501" }],
};

test("family money status uses an exact single household UUID from Family Hub and its chooser", () => {
  assert.equal(familyMoneyStatusHref(id(2)), `${familyMoneyStatusPath}?household=${id(2)}`);
  assert.equal(familyMoneyStatusHref(null), familyMoneyStatusPath);
  assert.equal(parseFamilyHouseholdId(id(2).toUpperCase()), id(2));
  assert.equal(parseFamilyHouseholdId([id(2), id(1)]), null);
  assert.equal(parseFamilyHouseholdId("River"), null);
  assert.equal(parseFamilyHouseholdId(undefined), undefined);
});

test("family money status validates the scoped RPC, including precise currency amounts", () => {
  assert.deepEqual(decodeFamilyMoneyStatus(status), status);
  assert.equal(decodeFamilyMoneyStatus({ ...status, household_id: id(9) }), null);
  assert.equal(decodeFamilyMoneyStatus({ ...status, wallets: [{ ...status.wallets[0], available_minor: 123 }] }), null);
  assert.equal(decodeFamilyMoneyStatus({ ...status, fundraising: [{ ...status.fundraising[0], confirmed_minor: "25.01" }] }), null);
  assert.equal(decodeFamilyMoneyStatus({ ...status, discounts: [{ ...status.discounts[0], subject_type: "merchant" }] }), null);
});

test("family account keeps Wallet currencies, Discounts entitlements and confirmed fundraising distinct", () => {
  const html = renderToStaticMarkup(createElement(FamilyMoneyStatusView, { result: { state: "ready", data: status } }));
  assert.match(html, new RegExp(`value="${id(1)}">River \\(1\\)`));
  assert.match(html, new RegExp(`value="${id(2)}" selected="">River \\(2\\)`));
  assert.match(html, /USD · \$90,071,992,547,409\.93 available/);
  assert.match(html, /Synthetic League · \$90,071,992,547,409\.93/);
  assert.match(html, /CAD · CA\$7\.50 available/);
  assert.match(html, /Noncash credit for approved expenses with the originating organization/);
  assert.match(html, /Personal · trial · local coverage · Ends Dec 25, 2026/);
  assert.match(html, /Household · expired/);
  assert.match(html, /Confirmed fundraising progress/);
  assert.match(html, /USD · \$25\.01 confirmed/);
  assert.match(html, /href="\/app\/fundraising\?view=family"/);
  assert.doesNotMatch(html, /method="post"|Cash out|Pay now|Purchase|Travel/);
});

test("family money status renders restricted, unavailable and empty results explicitly", () => {
  const restricted = renderToStaticMarkup(createElement(FamilyMoneyStatusView, { result: { state: "restricted" } }));
  const unavailable = renderToStaticMarkup(createElement(FamilyMoneyStatusView, { result: { state: "unavailable" } }));
  const empty = renderToStaticMarkup(createElement(FamilyMoneyStatusView, {
    result: { state: "ready", data: { households: [], household_id: null, wallets: [], discounts: [], fundraising: [] } },
  }));
  assert.match(restricted, /role="status">This family money status is restricted/);
  assert.match(unavailable, /role="status">Family money status is temporarily unavailable/);
  assert.match(empty, /No authorized household Wallet is available/);
  assert.match(empty, /No Discounts memberships are available/);
  assert.match(empty, /No authorized fundraising progress is linked to this household/);
  assert.doesNotMatch(restricted, /<select|Synthetic|\$0\.00/);
  assert.doesNotMatch(unavailable, /<select|Synthetic|\$0\.00/);
});
