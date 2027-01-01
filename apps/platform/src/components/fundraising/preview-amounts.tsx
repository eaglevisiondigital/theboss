import Link from "next/link";
import { raisedDollar } from "./display-money";
import { exactMoney, type Tile } from "@/lib/fundraising/contracts";
import { previewTileLimit } from "@/lib/fundraising/preview";

type Props = {
  count: number;
  currency: string;
  offset: number;
  start: number;
  increment: number;
  tiles: Tile[];
  href: (offset: number) => string;
  signed?: boolean;
};

export function PreviewAmounts({ count, currency, offset, start, increment, tiles, href, signed }: Props) {
  const end = Math.min(count, offset + previewTileLimit);
  const last = Math.floor((count - 1) / previewTileLimit) * previewTileLimit;
  if (!Number.isSafeInteger(count) || count <= 0) return <p>No amounts have been generated.</p>;
  if (offset >= count) return <Link href={href(0)}>Return to the first amount</Link>;

  const format = signed ? (amount: number) => raisedDollar(exactMoney(amount, currency))
    : (amount: number) => exactMoney(amount, currency);
  const byOrdinal = new Map(tiles.map(tile => [tile.ordinal, tile]));
  const amounts = Array.from({ length: end - offset }, (_, index) => {
    const ordinal = offset + index + 1;
    const tile = byOrdinal.get(ordinal);
    const amount = start + increment * (ordinal - 1);
    // The signed RPC returns the first 100 tile states only. Never infer live availability.
    if (!Number.isSafeInteger(amount) || amount <= 0 || (tile ? tile.amount_minor !== amount : !signed || ordinal <= 100)) return null;
    return { ordinal, amount, state: tile?.state };
  });
  if (amounts.includes(null)) return <p role="status">The amount range could not be verified.</p>;
  return <>
    <p>Amounts {offset + 1} to {end} of {count}</p>
    <nav className="fundraising-share" aria-label="Amount pages">
      {offset > previewTileLimit && <Link href={href(0)}>First amounts</Link>}
      {offset > 0 && <Link href={href(offset - previewTileLimit)}>Previous amounts</Link>}
      {end < count && <Link href={href(end)}>Next amounts</Link>}
      {end < last && <Link href={href(last)}>Last amounts</Link>}
    </nav>
    <ul className="money-board-tiles money-board-preview">
      {amounts.map(item => item && <li key={item.ordinal} className={`money-tile tile-${item.state ?? "unknown"}`}>
        <strong>{format(item.amount)}</strong>
        <span>{item.state ? item.state.replaceAll("_", " ") : "Calculated amount only. Status unavailable."}</span>
      </li>)}
    </ul>
  </>;
}
