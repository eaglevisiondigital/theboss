import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { HouseholdCalendar } from "../src/components/family-hub/household-calendar";
import { BucksConsole } from "../src/components/boss-bucks/console";
import { FundraisingConsole } from "../src/components/fundraising/console";
import { emptyBucks, type Wallet } from "../src/lib/boss-bucks/contracts";
import { emptyFamilyHub, familyCalendarSelection, scopeFamilyWallet } from "../src/lib/family-hub/input";
import { emptyFundraising, type Board, type Campaign } from "../src/lib/fundraising/contracts";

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

test("Family Hub keeps fundraising progress and sharing while the participant board stays in Fundraising", () => {
  const path = "a".repeat(48);
  const board: Board = {
    id: id(6), visibility: "public", title: "Synthetic participant board", status: "published", version: 1,
    goal_minor: 1000, raised_minor: 0, start_minor: 100, increment_minor: 100, largest_minor: 200,
    all_claimed_minor: 300, tile_count: 2, generated_count: 2, claimed_count: 0, reservation_seconds: 600, tiles: [],
  };
  const campaign: Campaign = {
    id: id(7), organization_id: id(8), organization_name: "Synthetic organization", name: "Synthetic campaign",
    description: "Synthetic campaign description", status: "active", version: 1, currency: "USD",
    goal_minor: 1000, raised_minor: 0, starts_at: "2026-11-01", ends_at: "2026-12-01", public_path: null,
    can_manage: false, can_publish: false, can_manage_boards: false, contribution_count: 0,
    boards: [], targets: [], leaderboard: [],
    report: { participant_count: 1, settled_supporter_count: 0, anonymous_count: 0, recurring_count: 0 },
    fundraisers: [{
      id: id(9), person_id: id(10), participant_id: id(11), name: "Synthetic participant", team_name: null,
      status: "active", goal_minor: 1000, raised_minor: 0, can_share: true, can_accept: false,
      leaderboard_opt_in: false, supporters: [], path, board,
    }],
  };
  const render = (showParticipantBoards?: boolean) => renderToStaticMarkup(createElement(
    AppRouterContext.Provider,
    { value: router },
    createElement(FundraisingConsole, {
      data: { ...emptyFundraising, mode: "family", campaigns: [campaign], money_board_available: true },
      family: true,
      showParticipantBoards,
    }),
  ));

  const familyHub = render(false);
  assert.match(familyHub, /Synthetic campaign/);
  assert.match(familyHub, /Confirmed fundraising progress/);
  assert.match(familyHub, /Open participant share/);
  assert.match(familyHub, /Download QR/);
  assert.doesNotMatch(familyHub, /Synthetic participant board|Open public board|unique amounts/);
  const engageFundraising = render();
  assert.match(engageFundraising, /Synthetic participant board/);
  assert.match(engageFundraising, /Open public board/);
});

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
