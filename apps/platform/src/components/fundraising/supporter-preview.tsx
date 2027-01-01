import { TestCheckout } from "./test-checkout";
import { raisedDollar } from "./display-money";
import { exactMoney, type PublicFundraising } from "@/lib/fundraising/contracts";
import type { MoneyBoard } from "@/lib/money-board/contracts";
import { PreviewAmounts } from "./preview-amounts";

export function SupporterPreview({ board, data, path, offset, qr, testCheckout }: {
  board: MoneyBoard;
  data: PublicFundraising;
  path: string;
  offset: number;
  qr: boolean;
  testCheckout?: boolean;
}) {
  const { currency, progress, goal_minor: goal } = board;
  return <main id="main-content" className="container fundraising-public">
    <p className="eyebrow">{data.campaign.organization_name} · {data.campaign.name}</p>
    <h1>{board.title}</h1>
    {data.fundraiser && <h2>{data.fundraiser.display_name}</h2>}
    {testCheckout ? <TestCheckout path={path} tile={board.tiles.find(t => t.ordinal === 5)} />
      : <p>Digital Money Board preview. Reservations and payments are disabled.</p>}
    <div className="fundraising-progress">
      <strong>{raisedDollar(exactMoney(progress.net_raised_minor, currency))} confirmed</strong>
      <span>Goal {raisedDollar(exactMoney(goal, currency))}</span>
      <progress value={Math.min(progress.net_raised_minor, goal)} max={goal} aria-label="Confirmed board progress" />
      <span>{raisedDollar(exactMoney(progress.pending_checkout_minor, currency))} pending checkout, excluded from confirmed progress.</span>
    </div>
    <h2>Amount preview</h2>
    <PreviewAmounts count={board.tile_count} offset={offset} start={board.start_minor}
      increment={board.increment_minor} tiles={board.tiles} currency={currency}
      href={after => `/fundraise/${path}?after=${after}${qr ? "&source=qr" : ""}`} />
  </main>;
}
