import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { HouseholdCalendar } from "../src/components/family-hub/household-calendar";
import { BucksConsole } from "../src/components/boss-bucks/console";
import { emptyBucks, type Wallet } from "../src/lib/boss-bucks/contracts";
import { emptyFamilyHub, familyCalendarSelection, scopeFamilyWallet } from "../src/lib/family-hub/input";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const household = id(1), other = id(2), wallet = id(3), otherWallet = id(4), event = id(5);
const date = "2026-11-29";
const family = {
  ...emptyFamilyHub,
  households: [{ id: household, name: "River" }, { id: other, name: "River" }],
  household_id: household,
  wallet_ids: [wallet],
  occurrences: [{
    event_id: event,
    occurrence_key: "2026-11-26T15:00:00",
    title: "Synthetic practice",
    start_at: "2026-11-26T21:00:00Z",
    end_at: "2026-11-26T22:00:00Z",
    timezone: "America/Chicago",
    all_day: false,
    status: "canceled",
  }],
};
const router: AppRouterInstance = {
  back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {}, bfcacheId: "family-hub-test",
};

test("Household calendar renders same-name options separately and follows the selected household", () => {
  const html = renderToStaticMarkup(createElement(HouseholdCalendar, { data: family, date }));
  assert.match(html, /<h2[^>]*>River calendar<\/h2>/);
  assert.match(html, new RegExp(`value="${household}" selected="">River \\(1\\)`));
  assert.match(html, new RegExp(`value="${other}">River \\(2\\)`));
  assert.match(html, new RegExp(`/app/families\\?date=2026-11-22&amp;household=${household}`));
  assert.match(html, new RegExp(`/app/calendar\\?date=2026-11-26.*event=${event}.*occurrence=2026-11-26T15%3A00%3A00`));
  assert.match(html, /Synthetic practice/);
  assert.match(html, /Canceled/);
});

test("Household and calendar parameters are single values with UUID and date validation", () => {
  const now = new Date("2026-11-29T07:00:00Z");
  assert.deepEqual(familyCalendarSelection({ household, date }, now), {
    householdId: household,
    date,
    from: "2026-11-23T00:00:00.000Z",
    to: "2026-11-30T00:00:00.000Z",
    invalid: false,
  });
  assert.equal(familyCalendarSelection({ household: [household, other] }, now).invalid, true);
  assert.equal(familyCalendarSelection({ household: "River" }, now).invalid, true);
  assert.equal(familyCalendarSelection({ date: "2026-11-31" }, now).invalid, true);
});

test("Family Wallet renders scoped noncash value and keeps its selected household in activity filters", () => {
  const ledger = (id: string, available_minor: number): Wallet => ({
    id, household: "River", currency: "USD", available_minor,
    organizations: [], children: [], campaigns: [], activity: [],
  });
  const buckets = {
    ...emptyBucks,
    wallets: [ledger(wallet, 1250), ledger(otherWallet, 2700)],
    provision_choices: [
      { household_id: household, household: "River", child_id: id(6), child: "Quinn", organization_id: id(8), organization: "North" },
      { household_id: other, household: "River", child_id: id(7), child: "Alex", organization_id: id(8), organization: "North" },
    ],
  };
  const scoped = scopeFamilyWallet([buckets], family);
  assert.deepEqual(scoped.wallets.map(item => item.id), [wallet]);
  assert.deepEqual(scoped.provision_choices.map(choice => choice.household_id), [household]);
  const html = renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router },
    createElement(BucksConsole, { data: scoped, walletId: wallet, familyContext: { householdId: household, date } })));
  assert.match(html, /noncash credit for approved organization expenses/);
  assert.match(html, /Real-money organization settlements are tracked separately/);
  assert.match(html, /\$12\.50/);
  assert.doesNotMatch(html, /\$27\.00|Cash out/);
  assert.match(html, new RegExp(`name="household" value="${household}"`));
});
