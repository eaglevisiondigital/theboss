import Link from "next/link";
import { PreviewAmounts } from "./preview-amounts";
import { sharePath, type Board, type Campaign, type FundraisingData, type Tile } from "@/lib/fundraising/contracts";
import { money } from "./display-money";

const tileLabels: Record<Tile["state"], string> = {
  available: "Available",
  reserved: "Reserved",
  payment_pending: "Payment pending",
  claimed: "Claimed",
};

function BoardSummary({ board, currency }: { board: Board; currency: string }) {
  const confirmed = board.progress_v2?.net_raised_minor ?? board.raised_minor;
  return <>
    <p>{board.status} · {board.claimed_count} of {board.tile_count} amounts claimed</p>
    <p><strong>{money(confirmed, currency)}</strong> confirmed toward {money(board.goal_minor, currency)}</p>
    <progress aria-label={`${board.title} confirmed progress`} max={board.goal_minor} value={Math.max(0, Math.min(confirmed, board.goal_minor))} />
  </>;
}

function campaignBoards(campaign: Campaign, family: boolean) {
  const participantBoards = campaign.fundraisers.flatMap(fundraiser => fundraiser.board ? [{
    board: fundraiser.board,
    path: fundraiser.can_share ? fundraiser.path : null,
  }] : []);
  if (family) return participantBoards;
  return [...campaign.boards.map(board => ({ board, path: board.public_path })), ...participantBoards];
}

export function MoneyBoardWorkspace({ data, selectedBoard, href, amountOffset }: {
  data: FundraisingData;
  selectedBoard?: string;
  href: (board?: string, offset?: number) => string;
  amountOffset?: number;
}) {
  if (data.restricted) return <p role="status">This fundraising scope is restricted.</p>;
  if (data.unavailable) return <p role="status">Money Boards are temporarily unavailable.</p>;

  const family = data.mode === "family";
  if (!family && data.can_view_money_boards !== true) {
    return <p role="status">Choose an authorized organization, team or program with Money Board access.</p>;
  }

  const campaigns = data.campaigns.map(campaign => ({ campaign, boards: campaignBoards(campaign, family) }));
  const visibleCampaigns = campaigns.filter(({ boards }) => boards.length > 0);
  if (selectedBoard) {
    for (const { campaign, boards } of visibleCampaigns) {
      const match = boards.find(({ board }) => board.id === selectedBoard);
      if (!match) continue;
      const { board, path } = match;
      const pending = board.progress_v2?.pending_checkout_minor ?? 0;
      return <article className="fundraising-panel">
        <Link href={href()}>Back to Money Boards</Link>
        <h2>{board.title}</h2>
        <p>{campaign.name}</p>
        <BoardSummary board={board} currency={campaign.currency} />
        {(pending > 0 || (amountOffset !== undefined && board.progress_v2)) && <p>{money(pending, campaign.currency)} pending checkout. Pending amounts do not count toward confirmed progress.</p>}
        {amountOffset !== undefined ? <PreviewAmounts signed count={board.generated_count}
          offset={amountOffset} currency={campaign.currency} start={board.start_minor} increment={board.increment_minor}
          tiles={board.tiles} href={offset => href(selectedBoard, offset)} /> : board.tiles.length > 0 ? <>
          <h3>Amount preview</h3>
          {board.tiles.length < board.generated_count && <p>Showing the first {board.tiles.length} generated amounts.</p>}
          <ul className="money-board-tiles money-board-preview">
            {board.tiles.map(tile => <li key={tile.ordinal} className={`money-tile tile-${tile.state}`}>
              <strong>{money(tile.amount_minor, campaign.currency)}</strong><span>{tileLabels[tile.state]}</span>
            </li>)}
          </ul>
        </> : <p>No amounts have been generated.</p>}
        {board.status === "published" && board.visibility === "public" && sharePath(path) &&
          <Link className="button button-outline" href={`/fundraise/${path}`}>Open published fundraising board</Link>}
      </article>;
    }
    return <><p role="status">That Money Board is unavailable in this fundraising scope.</p><Link href={href()}>Back to Money Boards</Link></>;
  }

  if (visibleCampaigns.length === 0) return <p role="status">No Money Boards are available in this fundraising scope.</p>;
  return visibleCampaigns.map(({ campaign, boards }) => <section key={campaign.id} className="fundraising-panel">
    <h2>{campaign.name}</h2>
    <ul>
      {boards.map(({ board }) => <li key={board.id}>
        <h3>{board.id ? <Link href={href(board.id)}>{board.title}</Link> : board.title}</h3>
        <BoardSummary board={board} currency={campaign.currency} />
      </li>)}
    </ul>
  </section>);
}
