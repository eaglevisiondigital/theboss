import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { raisedDollar } from "../src/components/fundraising/display-money";
import { MoneyBoardWorkspace } from "../src/components/fundraising/money-board-workspace";
import { emptyFundraising, type Board, type Campaign, type FundraisingData } from "../src/lib/fundraising/contracts";

const organizationBoard: Board = {
  id: "70000000-0000-4000-8000-000000000001",
  public_path: "a".repeat(48),
  title: "Organization board",
  goal_minor: 3000,
  start_minor: 100,
  increment_minor: 100,
  tile_count: 10,
  largest_minor: 1000,
  all_claimed_minor: 5500,
  reservation_seconds: 600,
  claimed_count: 1,
  generated_count: 10,
  raised_minor: 2500,
  status: "published",
  version: 3,
  visibility: "public",
  tiles: [{ ordinal: 1, amount_minor: 100, state: "claimed" }, { ordinal: 2, amount_minor: 200, state: "payment_pending" }],
  progress_v2: { verified_gross_minor: 2500, confirmed_corrections_minor: 300, net_raised_minor: 2200, pending_checkout_minor: 700 },
};
const familyBoard = { ...organizationBoard, id: "70000000-0000-4000-8000-000000000002", title: "Family board", public_path: undefined };
const participantPath = "b".repeat(48);
const fundraiser: Campaign["fundraisers"][number] = {
  id: "fundraiser-id", participant_id: "participant-id", person_id: "person-id", name: "Private participant",
  team_name: null, status: "active", goal_minor: null, raised_minor: 0, can_share: false,
  can_accept: true, leaderboard_opt_in: false, supporters: [{ display_name: "Private supporter", amount_minor: 100 }],
  path: participantPath, board: familyBoard,
};
const campaign: Campaign = {
  id: "campaign-id", organization_id: "organization-id", organization_name: "Owls", name: "Equipment", description: "",
  status: "active", version: 1, currency: "USD", goal_minor: 10000, raised_minor: 0, starts_at: "", ends_at: "",
  public_path: null, can_manage: false, can_publish: false, can_manage_boards: false, fundraisers: [fundraiser],
  boards: [organizationBoard], contribution_count: 0, targets: [], leaderboard: [],
  report: { participant_count: 1, settled_supporter_count: 0, anonymous_count: 0, recurring_count: 0 },
};
const data: FundraisingData = { ...emptyFundraising, money_board_available: true, can_view_money_boards: true, campaigns: [campaign] };
const render = (result: FundraisingData, selectedBoard?: string) => renderToStaticMarkup(createElement(MoneyBoardWorkspace, {
  data: result, selectedBoard,
  href: (board) => `/app/fundraising?surface=money-board${board ? `&board=${board}` : ""}`,
}));

test("raised dollar signs preserve currency, negative balances and exact decimal text", () => {
  for (const text of ["$90,071,992,547,409.91", "-$3.10", "CA$3.00", "¥100", "Amount unavailable"]) {
    const html = renderToStaticMarkup(raisedDollar(text));
    assert.equal(html.replace(/<[^>]+>/g, ""), text);
    if (text.includes("$")) assert.match(html, /<sup style="font-size:0.5em;line-height:0;vertical-align:0.72em">\$<\/sup>/);
    else assert.equal(html, text);
  }
});

test("organization Money Boards link to signed details without participant or supporter fields", () => {
  const html = render(data);
  assert.match(html, /Equipment/);
  assert.match(html, /Organization board/);
  assert.match(html, new RegExp(`board=${organizationBoard.id}`));
  assert.match(html, /Family board/);
  assert.doesNotMatch(html, /Private participant|Private supporter|person-id|participant-id|<button|<form/);
});

test("board detail separates pending checkout from net confirmed progress and renders read-only amounts", () => {
  const markup = render(data, organizationBoard.id);
  assert.equal(markup.match(/<sup[^>]*>\$<\/sup>/g)?.length, 5);
  const html = markup.replace(/<\/?sup[^>]*>/g, "");
  assert.match(html, /\$22\.00<\/strong> confirmed toward \$30\.00/);
  assert.match(html, /<progress[^>]*value="2200"/);
  assert.match(html, /\$7\.00 pending checkout/);
  assert.match(html, /Showing the first 2 generated amounts/);
  assert.match(html, /Payment pending/);
  assert.match(html, /Open published fundraising board/);
  assert.doesNotMatch(html, /\$25\.00|<button|<form|fundraising\/mutate|payment\/|\/cart/);
});

test("family scope excludes organization boards and refuses their direct selection", () => {
  const familyData: FundraisingData = { ...data, mode: "family", money_board_available: false, can_view_money_boards: false };
  assert.match(render(familyData), /Family board/);
  assert.doesNotMatch(render(familyData), /Organization board/);
  assert.match(render(familyData, organizationBoard.id), /unavailable in this fundraising scope/);
  assert.doesNotMatch(render(familyData, familyBoard.id), new RegExp(participantPath));
});

test("published participant share is available only with its existing explicit share permission", () => {
  const withShare = { ...data, campaigns: [{ ...campaign, fundraisers: [{ ...fundraiser, can_share: true }] }] };
  assert.match(render(withShare, familyBoard.id), new RegExp(`/fundraise/${participantPath}`));
  const privateBoard = { ...data, campaigns: [{ ...campaign, boards: [{ ...organizationBoard, visibility: "private" }] }] };
  assert.doesNotMatch(render(privateBoard, organizationBoard.id), /Open published fundraising board/);
});

test("scope restriction, missing independent Money Board permission and backend unavailability fail closed", () => {
  for (const [result, message] of [
    [{ ...data, restricted: true }, /scope is restricted/],
    [{ ...data, can_view_money_boards: false }, /Choose an authorized organization/],
    [{ ...data, can_view_money_boards: undefined }, /Choose an authorized organization/],
    [{ ...data, unavailable: true }, /temporarily unavailable/],
  ] as const) {
    const html = render(result, organizationBoard.id);
    assert.match(html, message);
    assert.doesNotMatch(html, /Organization board|Family board|\$/);
  }
});
