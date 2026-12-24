import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { FundraisingConsole } from "../src/components/fundraising/console";
import { SupporterBoard } from "../src/components/fundraising/supporter";
import { GroupedMoneyBoard } from "../src/components/money-board/portal";
import { campaignSharePath, currentCampaignLinks, emptyFundraising, type Board, type Campaign, type PublicFundraising } from "../src/lib/fundraising/contracts";
import type { MoneyBoard } from "../src/lib/money-board/contracts";

const router: AppRouterInstance = {
  back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {}, bfcacheId: "fundraising-share",
};
const render = (element: ReactElement) => renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, element));
const campaignPath = "a".repeat(48);
const participantPath = "b".repeat(48);
const campaign: Campaign = {
  id: "campaign", organization_id: "organization", organization_name: "Sample Club", name: "Bus fund",
  description: "Spring trip", status: "active", version: 1, currency: "USD", goal_minor: 80000, raised_minor: 0,
  starts_at: "2026-01-01T00:00:00Z", ends_at: "2099-01-01T00:00:00Z", public_path: campaignPath,
  can_manage: false, can_publish: false, can_manage_boards: false, contribution_count: 0,
  boards: [], targets: [], leaderboard: [],
  report: { participant_count: 1, settled_supporter_count: 0, anonymous_count: 0, recurring_count: 0 },
  fundraisers: [{
    id: "fundraiser", person_id: "person", participant_id: "participant", name: "Lee", team_name: null,
    status: "active", goal_minor: 5000, raised_minor: 0, can_share: true, can_accept: false,
    leaderboard_opt_in: false, supporters: [], path: participantPath, board: null,
  }],
};

test("campaign QR links use the same inclusive start and exclusive end as the public read", () => {
  const start = Date.parse(campaign.starts_at), end = Date.parse(campaign.ends_at);
  const scheduled = { ...campaign, status: "scheduled" };
  assert.equal(campaignSharePath(scheduled, start - 1), null);
  assert.equal(campaignSharePath(scheduled, start), campaignPath);
  assert.equal(campaignSharePath(campaign, end - 1), campaignPath);
  assert.equal(campaignSharePath(campaign, end), null);
  assert.equal(campaignSharePath({ ...campaign, status: "paused" }, start), null);
  assert.equal(campaignSharePath({ ...campaign, public_path: null }, start), null);
});

test("the organization console offers distinct campaign and approved participant QR downloads", () => {
  const html = render(createElement(FundraisingConsole, { data: { ...emptyFundraising, campaigns: [campaign] } }));
  assert.ok(html.includes('aria-label="Download QR code for Bus fund"'));
  assert.ok(html.includes('aria-label="Download QR code for Lee"'));
  for (const path of [campaignPath, participantPath]) {
    assert.ok(html.includes(`href="/fundraise/${path}"`));
    assert.ok(html.includes(`src="/fundraise/${path}/qr"`));
    assert.ok(html.includes(`href="/fundraise/${path}/qr" download=`));
  }
});

test("family, restricted and unapproved views omit unavailable shares and QR paths", () => {
  const hidden = { ...campaign, fundraisers: [{ ...campaign.fundraisers[0], can_share: false }] };
  for (const data of [
    { ...emptyFundraising, campaigns: [hidden], mode: "family" as const },
    { ...emptyFundraising, campaigns: [campaign], restricted: true },
    { ...emptyFundraising, campaigns: [{ ...hidden, public_path: "invalid" }] },
    { ...emptyFundraising, campaigns: [{ ...hidden, public_path: null }] },
    { ...emptyFundraising, campaigns: [{ ...hidden, public_path: null,
      fundraisers: [{ ...campaign.fundraisers[0], status: "ended" }],
    }] },
  ]) {
    const html = render(createElement(FundraisingConsole, { data, family: data.mode === "family" }));
    assert.doesNotMatch(html, /\/fundraise\/|Download QR/);
  }
});

const projection: PublicFundraising = {
  campaign: {
    name: campaign.name, description: campaign.description, organization_name: campaign.organization_name,
    currency: campaign.currency, goal_minor: campaign.goal_minor, raised_minor: 0, starts_at: campaign.starts_at,
    ends_at: campaign.ends_at, indexable: false, allow_anonymous: true, allow_recurring: false, allow_fee_cover: false,
    direct_support: false, reward_policy: {}, branding: {},
  },
  fundraiser: null, board: null, leaderboard: [], supporters: [], payment_available: false,
};
const initial: MoneyBoard = {
  version: 2, board_id: "board", generation_id: "generation", title: "Trip", goal_minor: 80000,
  start_minor: 100, increment_minor: 100, tile_count: 101, currency: "USD", reservation_seconds: 600,
  max_tiles: 50, tiles: [], payment_available: false,
  progress: {
    scope: "money_board", verified_gross_minor: 0, confirmed_corrections_minor: 0, net_raised_minor: 0,
    claimed_count: 0, reserved_count: 0, available_count: 101, pending_checkout_minor: 0,
  },
};

test("grouped campaign and participant pages show only the ranked public names and totals", () => {
  const leaderboard = [
    { kind: "team" as const, name: "Falcons", raised_minor: 4123, contact: "hidden@example.invalid" },
    { kind: "participant" as const, name: "Kai", raised_minor: 2701, person_id: "hidden-id" },
  ];
  for (const fundraiser of [null, { display_name: "Lee", team_name: "Falcons", goal_minor: 5000, raised_minor: 0 }]) {
    const path = fundraiser ? participantPath : campaignPath;
    const data = { ...projection, fundraiser, leaderboard };
    const html = render(createElement(GroupedMoneyBoard, { initial, data, path }));
    assert.ok(html.includes("Sample Club"));
    assert.ok(html.includes("Bus fund"));
    if (fundraiser) assert.ok(html.includes("Lee"));
    assert.match(html, /leaderboard.*Falcons.*\$41\.23.*Kai.*\$27\.01/is);
    assert.doesNotMatch(html, /hidden@example|hidden-id/);
    const empty = render(createElement(GroupedMoneyBoard, { initial, data: { ...data, leaderboard: [] }, path }));
    assert.doesNotMatch(empty, /leaderboard|Kai/i);
  }
});

test("paging the single-tile board preserves QR attribution only for a QR visit", () => {
  const tiles = Array.from({ length: 100 }, (_, index) => ({
    ordinal: index + 1, amount_minor: (index + 1) * 100, state: "available" as const,
  }));
  const data = { ...projection, board: {
    ...initial, status: "published", largest_minor: 10100, all_claimed_minor: 515100, raised_minor: 0,
    generated_count: 101, claimed_count: 0, tiles,
  } };
  const page = (source: string) => render(createElement(SupporterBoard, { data, source, path: participantPath }));
  assert.match(page("qr"), /href="\?after=100&amp;source=qr"/);
  assert.match(page("participant_share"), /href="\?after=100"/);
});

const board = {
  id: "board", public_path: "c".repeat(48), title: "Travel board", status: "published", visibility: "public",
  version: 1, start_minor: 100, increment_minor: 100, tile_count: 30, largest_minor: 3000,
  all_claimed_minor: 46500, generated_count: 30, claimed_count: 1, reservation_seconds: 600,
  goal_minor: 10000, raised_minor: 0, tiles: [],
  progress_v2: {
    verified_gross_minor: 3100, confirmed_corrections_minor: 100, net_raised_minor: 3000, pending_checkout_minor: 2000,
  },
};
const managedBoard = (value: Board) => render(createElement(FundraisingConsole, {
  data: { ...emptyFundraising, campaigns: [{ ...campaign, fundraisers: [], boards: [value] }] },
}));

test("campaign management displays net board progress after a grouped claim or correction", () => {
  const html = managedBoard(board);
  assert.ok(html.includes("$30.00 raised"));
  assert.ok(html.includes("30% · $70.00 remaining"));
  assert.match(html, /<progress max="10000" value="3000"/);
  const corrected = managedBoard({
    ...board, raised_minor: 3100,
    progress_v2: { ...board.progress_v2, confirmed_corrections_minor: 3100, net_raised_minor: 0 },
  });
  assert.match(corrected, /<progress max="10000" value="0"/);
  assert.doesNotMatch(corrected, /\$31\.00 raised/);
  assert.ok(managedBoard({ ...board, progress_v2: undefined, raised_minor: 750 }).includes("$7.50 raised"));
});

test("supporter progress uses the net grouped total and falls back only without a projection", () => {
  const page = (value: Board) => render(createElement(SupporterBoard, {
    data: { ...projection, board: value }, path: participantPath,
  }));
  const html = page(board);
  assert.ok(html.includes("$30.00 confirmed on this board"));
  assert.match(html, /<progress max="10000" value="3000"/);
  assert.ok(page({ ...board, progress_v2: undefined, raised_minor: 750 }).includes("$7.50 confirmed on this board"));
});

test("only a published public board with a valid path offers a public link", () => {
  assert.ok(managedBoard(board).includes(`href="/fundraise/${board.public_path}"`));
  for (const overrides of [
    { visibility: "private" }, { visibility: undefined }, { status: "draft" }, { public_path: "invalid" },
  ]) {
    const html = managedBoard({ ...board, ...overrides });
    assert.ok(!html.includes(board.public_path));
    assert.doesNotMatch(html, /Open public board/);
  }
});

test("a participant board uses only its authorized active fundraiser path", () => {
  const participant = { ...campaign.fundraisers[0], board };
  const renderParticipant = (changes: Partial<typeof participant>) => render(createElement(FundraisingConsole, {
    data: { ...emptyFundraising, campaigns: [{ ...campaign, fundraisers: [{ ...participant, ...changes }] }] },
  }));
  const html = renderParticipant({});
  assert.ok(html.includes(`href="/fundraise/${participantPath}">Open public board`));
  assert.ok(!html.includes(board.public_path));
  for (const changes of [
    { can_share: false }, { status: "ended" }, { path: null }, { board: { ...board, visibility: "private" } },
  ]) {
    assert.doesNotMatch(renderParticipant(changes), /Open public board/);
  }
});

test("an authorized family may reset a paused or upcoming share without promoting it", () => {
  const parent = { ...campaign.fundraisers[0], can_accept: true };
  for (const status of ["paused", "scheduled", "completed", "canceled", "archived"]) {
    const closed = currentCampaignLinks({ ...campaign, status, fundraisers: [parent] }, "family", Date.parse(campaign.starts_at) - 1);
    const html = render(createElement(FundraisingConsole, {
      family: true, data: { ...emptyFundraising, mode: "family", campaigns: [closed] },
    }));
    assert.doesNotMatch(html, /\/fundraise\/|Download QR/);
    assert.equal(html.includes("Reset share link"), ["paused", "scheduled"].includes(status));
  }
});

test("an active campaign hidden from the public offers no organization, participant or board link", () => {
  const hidden = currentCampaignLinks({
    ...campaign, public_path: null, boards: [board], fundraisers: [{ ...campaign.fundraisers[0], board }],
  }, "organization", Date.parse(campaign.starts_at));
  const html = render(createElement(FundraisingConsole, { data: { ...emptyFundraising, campaigns: [hidden] } }));
  assert.doesNotMatch(html, /\/fundraise\/|Download QR|Open public board|Reset share link/);
  assert.equal(hidden.boards[0].public_path, undefined);
  assert.equal(hidden.fundraisers[0].can_share, false);
});
