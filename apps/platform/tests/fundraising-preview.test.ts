import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime.js";
import { renderToStaticMarkup } from "react-dom/server";
import { PreviewAmounts } from "../src/components/fundraising/preview-amounts";
import { SupporterPreview } from "../src/components/fundraising/supporter-preview";
import { PreviewReport } from "../src/components/fundraising/preview-report";
import { emptyFundraising, exactMoney, type Board, type Campaign, type FundraisingData, type PublicFundraising } from "../src/lib/fundraising/contracts";
import { previewFundraisingPage, previewTileOffset } from "../src/lib/fundraising/preview";
import { fundraisingReportHref, reportContinuation } from "../src/lib/fundraising/report";
import type { MoneyBoard } from "../src/lib/money-board/contracts";

const uuid = (n: number) => "70000000-0000-4000-8000-" + String(n).padStart(12, "0");
const path = "a".repeat(48);
const now = Date.parse("2026-12-17T12:00:00Z");
const board: Board = {
  id: uuid(3), title: "Sample board", goal_minor: 600, start_minor: 100, increment_minor: 100,
  tile_count: 3, largest_minor: 300, all_claimed_minor: 600, reservation_seconds: 600,
  claimed_count: 1, generated_count: 3, raised_minor: 250, status: "published", version: 1,
  visibility: "public", public_path: path, tiles: [1, 2, 3].map(ordinal => ({ ordinal, amount_minor: ordinal * 100, state: "available" })),
  progress_v2: { verified_gross_minor: 250, confirmed_corrections_minor: 25, net_raised_minor: 225, pending_checkout_minor: 300 },
};
const campaign: Campaign = {
  id: uuid(2), organization_id: uuid(1), organization_name: "Club", name: "Campaign", description: "",
  status: "active", version: 1, currency: "USD", goal_minor: 600, raised_minor: 250,
  starts_at: "2026-12-17T00:00:00Z", ends_at: "2026-12-18T00:00:00Z",
  public_path: path, can_manage: false, can_publish: false, can_manage_boards: true,
  fundraisers: [4, 5].map(n => ({
    id: uuid(n + 10), participant_id: uuid(n + 20), person_id: uuid(n), name: "Family " + n,
    team_name: null, status: "active", goal_minor: 600, raised_minor: 250, can_share: true,
    can_accept: n === 4, leaderboard_opt_in: false, supporters: [], path, board: { ...board, id: uuid(n + 30) },
  })),
  boards: [board], contribution_count: 1, targets: [], leaderboard: [],
  report: { participant_count: 2, settled_supporter_count: 1, anonymous_count: 0, recurring_count: 0 },
};
const data: FundraisingData = { ...emptyFundraising, campaigns: [campaign], money_board_available: true, can_view_money_boards: true };
const query = { mode: "organization", organization_id: uuid(1) };

test("staff need scoped board access independently of managing a campaign", () => {
  const allowed = previewFundraisingPage(data, query, now).data.campaigns[0];
  assert.equal(allowed.can_manage_boards, true);
  assert.equal(allowed.can_manage, false);
  assert.equal(allowed.boards[0].raised_minor, 225);
  assert.equal(allowed.boards[0].progress_v2?.pending_checkout_minor, 300);
  for (const deny of [{ money_board_available: false }, { can_view_money_boards: false }]) {
    const result = previewFundraisingPage({ ...data, ...deny, campaigns: [{ ...campaign, can_manage: true }] }, query, now);
    assert.equal(result.data.campaigns[0].can_manage, true);
    assert.equal(result.data.campaigns[0].can_manage_boards, false);
    assert.deepEqual(result.data.campaigns[0].boards, []);
    assert.equal(result.data.campaigns[0].fundraisers[0].board, null);
  }
  for (const wrong of [{ organization_id: uuid(8) }, { campaign_id: uuid(7) }, { mode: "family" }]) {
    assert.equal(previewFundraisingPage(data, { ...query, ...wrong }, now).data.restricted, true);
  }
});

test("family preview strips staff and sibling details and respects the active sharing window", () => {
  const source = { ...data, mode: "family" as const };
  const family = { mode: "family", child_id: uuid(4) };
  const result = previewFundraisingPage(source, family, now).data.campaigns[0];
  assert.deepEqual(result.boards, []);
  assert.equal(result.can_manage_boards, false);
  assert.equal(result.public_path, null);
  assert.equal(result.fundraisers.length, 1);
  assert.equal(result.fundraisers[0].path, path);
  assert.equal(result.fundraisers[0].board?.public_path, undefined);
  assert.equal(previewFundraisingPage(source, { ...family, child_id: uuid(5) }, now).data.campaigns.length, 0);
  for (const when of [Date.parse(campaign.starts_at) - 1, Date.parse(campaign.ends_at)]) {
    assert.equal(previewFundraisingPage(source, family, when).data.campaigns[0].fundraisers[0].path, null);
  }
});

test("a published scheduled campaign opens links at its start without republishing", () => {
  const start = Date.parse(campaign.starts_at);
  const end = Date.parse(campaign.ends_at);
  const source = { ...data, campaigns: [{ ...campaign, status: "scheduled" }] };
  for (const [at, open] of [[start - 1, false], [start, true], [end - 1, true], [end, false]] as const) {
    const staff = previewFundraisingPage(source, query, at).data.campaigns[0];
    assert.equal(staff.public_path, open ? path : null);
    assert.equal(staff.boards[0].public_path, open ? path : undefined);
    const family = previewFundraisingPage(
      { ...source, mode: "family" }, { mode: "family", child_id: uuid(4) }, at,
    ).data.campaigns[0];
    assert.equal(family.fundraisers[0].can_share, open);
    assert.equal(family.fundraisers[0].path, open ? path : null);
    assert.equal(family.public_path, null);
    assert.equal(family.fundraisers[0].board?.public_path, undefined);
    assert.equal(family.fundraisers.length, 1);
  }
});

test("dates alone do not open links for inactive campaigns or private boards", () => {
  for (const status of ["draft", "paused", "completed", "canceled", "archived"]) {
    const source = { ...data, campaigns: [{ ...campaign, status }] };
    const result = previewFundraisingPage(source, query, now).data.campaigns[0];
    assert.equal(result.public_path, null);
    assert.equal(result.boards[0].public_path, undefined);
    assert.equal(result.fundraisers[0].path, null);
  }
  const source = {
    ...data, campaigns: [{ ...campaign, status: "scheduled", public_path: null,
      boards: [{ ...board, visibility: "private" }] }],
  };
  const result = previewFundraisingPage(source, query, now).data.campaigns[0];
  assert.equal(result.public_path, null);
  assert.equal(result.boards[0].public_path, undefined);
});

test("only a real extra campaign produces the next cursor", () => {
  const campaigns = Array.from({ length: 31 }, (_, n) => ({ ...campaign, id: uuid(n + 1) }));
  const first = previewFundraisingPage({ ...data, campaigns }, query, now);
  assert.equal(first.data.campaigns.length, 30);
  assert.equal(first.next, uuid(30));
  assert.equal(previewFundraisingPage(first.data, query, now).next, undefined);
});

test("campaign report preserves exact scope and only advances a validated cursor", () => {
  const filters = { org: uuid(1), campaign: uuid(2), team: uuid(3), unit: uuid(4) };
  const start = fundraisingReportHref(filters);
  const next = fundraisingReportHref({ ...filters, after: uuid(5) });
  const link = (url: string) => `<${url}>; rel="next"`;
  assert.equal(reportContinuation(start, link(next)), next);
  assert.equal(reportContinuation(next, null), null);
  for (const invalid of [start, next.replace(uuid(3), uuid(6)), "https://invalid.test" + next, next + "&after=" + uuid(8)]) {
    assert.throws(() => reportContinuation(start, link(invalid)));
  }
  assert.throws(() => reportContinuation(next, link(next)));
  assert.match(renderToStaticMarkup(createElement(PreviewReport, { href: start })), /up to 50 participants/);
});

test("money formatting preserves the last cent at the safe integer limit and currency precision", () => {
  assert.equal(exactMoney(Number.MAX_SAFE_INTEGER), "$90,071,992,547,409.91");
  assert.equal(exactMoney(1), "$0.01");
  assert.equal(exactMoney(120), "$1.20");
  assert.equal(exactMoney(5, "JPY"), "¥5");
  assert.match(exactMoney(1234, "KWD"), /1\.234$/);
  assert.equal(exactMoney(Number.MAX_SAFE_INTEGER + 1), "Amount unavailable");
});

test("board amount pages are bounded, exact and never invent a remote tile status", () => {
  for (const invalid of ["-50", "51", ["50"], "2.1", "2147483650"]) assert.equal(previewTileOffset(invalid), null);
  assert.equal(previewTileOffset("50"), 50);
  const render = (offset: number, signed: boolean) => renderToStaticMarkup(createElement(PreviewAmounts, {
    count: 103, currency: "USD", start: 1, increment: 3, offset, signed, tiles: [], href: n => "?offset=" + n,
  }));
  const last = render(100, true);
  assert.match(last, /<sup[^>]*>\$<\/sup>3\.01/);
  assert.match(last, /<sup[^>]*>\$<\/sup>3\.07/);
  assert.equal((last.match(/Status unavailable/g) ?? []).length, 3);
  assert.match(last, /href="\?offset=50"/);
  assert.doesNotMatch(last, /Next amounts|tile-available/);
  assert.match(render(100, false), /could not be verified/);
  assert.match(render(0, true), /could not be verified/);
});

test("supporter preview shows 225 confirmed and 300 pending with no reservation or checkout controls", () => {
  const grouped: MoneyBoard = {
    ...board, version: 2, board_id: uuid(3), generation_id: uuid(77), currency: "USD", max_tiles: 3,
    payment_available: false, tiles: board.tiles.map(t => ({ ...t, id: uuid(t.ordinal), display_name: null })),
    progress: { scope: "money_board", ...board.progress_v2!, claimed_count: 1, reserved_count: 1, available_count: 1 },
  };
  const publicData: PublicFundraising = {
    campaign: { ...campaign, indexable: false, allow_anonymous: false, allow_recurring: false,
      allow_fee_cover: false, direct_support: false, reward_policy: {}, branding: {} },
    fundraiser: null, board, leaderboard: [], supporters: [], payment_available: false,
  };
  const html = renderToStaticMarkup(createElement(SupporterPreview, { board: grouped, data: publicData, path, offset: 0, qr: false }));
  assert.match(html, /<sup[^>]*>\$<\/sup>2\.25 confirmed/);
  assert.match(html, /<sup[^>]*>\$<\/sup>3\.00 pending checkout/);
  assert.equal(html.match(/<sup[^>]*>\$<\/sup>/g)?.length, 6);
  assert.match(html, /<progress[^>]*value="225"/);
  assert.equal((html.match(/class="money-tile/g) ?? []).length, 3);
  assert.doesNotMatch(html, /<form|<button|\/cart|\/support|\/mutate/);
});

test("supporter TEST checkout keeps its fixed price, labels and tile eligibility", () => {
  const router = { bfcacheId: "preview-test", back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
  const render = (state: MoneyBoard["tiles"][number]["state"], amount = 500, enabled = true) => {
    const tiles = Array.from({ length: 5 }, (_, index) => ({
      id: uuid(index + 1), ordinal: index + 1, amount_minor: index === 4 ? amount : 100 * (index + 1),
      state: index === 4 ? state : "available" as const, display_name: null,
    }));
    const grouped: MoneyBoard = {
      ...board, version: 2, board_id: uuid(3), generation_id: uuid(77), currency: "USD", max_tiles: 3,
      tile_count: 5, tiles, payment_available: false,
      progress: { scope: "money_board", ...board.progress_v2!, claimed_count: 1, reserved_count: 1, available_count: 3 },
    };
    const publicData: PublicFundraising = {
      campaign: { ...campaign, indexable: false, allow_anonymous: false, allow_recurring: false,
        allow_fee_cover: false, direct_support: false, reward_policy: {}, branding: {} },
      fundraiser: null, board, leaderboard: [], supporters: [], payment_available: false,
    };
    return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router },
      createElement(SupporterPreview, { board: grouped, data: publicData, path, offset: 0, qr: true, testCheckout: enabled })));
  };
  const before = render("available");
  assert.equal(before.match(/<sup[^>]*>\$<\/sup>/g)?.length, 10);
  const copy = before.replace(/<[^>]*>/g, "");
  assert.match(copy, /Tile 5 · \$5\.00 USD. This simulation uses no real money\./);
  assert.match(copy, /Confirm \$5\.00 TEST payment/);
  assert.match(render("claimed"), /View TEST receipt/);
  for (const html of [render("reserved"), render("payment_pending"), render("available", 600), render("available", 500, false)]) {
    assert.doesNotMatch(html, /<button|View TEST receipt|Confirm .*TEST payment/);
  }
});
