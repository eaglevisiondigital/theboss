import type { ReactNode } from "react";
import type { Cart, MoneyBoard } from "../../lib/money-board/contracts";
import { Money } from "./common";

type Props = { csrf: string; id: string; data: MoneyBoard; selection: Cart };
type Form = Pick<Props, "id" | "csrf"> & { action: string; tile?: string; children: ReactNode };

function Request({ id, csrf, action, tile, children }: Form) {
  return <form method="post" action="/">
    <input type="hidden" name="csrf" value={csrf}/>
    <input type="hidden" name="action" value={"mission-" + action}/>
    <input type="hidden" name="campaignId" value={id}/>
    {tile && <input type="hidden" name="tileId" value={tile}/>}
    {children}
  </form>;
}

function Checkout({ id, csrf, data, selection }: Props) {
  const { items, state, subtotal_minor: total, reservation_expires_at: until } = selection;
  const minutes = data.reservation_seconds / 60;
  const finished = state === "confirmed";
  const active = state === "reserved" || state === "awaiting_payment" || state === "payment_pending";
  const stale = items.some(item => !item.available);
  const text = {
    confirmed: "TEST payment verified. Your tiles are claimed.",
    reserved: "Your tiles are on hold. Prepare checkout before the timer ends.",
    awaiting_payment: "Waiting for a verified TEST payment. Your tiles are still on hold.",
    payment_pending: "Waiting for the TEST result.",
    selection: "Select one or more available tiles. Each amount counts toward the trip.",
    failed: "Checkout failed. The hold has been released.",
    canceled: "Checkout canceled. You can try again.",
    expired: "The hold expired. Check availability before trying again.",
  };
  return <aside className="board-cart stack" data-cart={state}>
    <div>
      <p className="eyebrow">{finished ? "Verified total" : "Your selection"}</p>
      <h3 className={total >= 100_000_000 ? "large-amount" : undefined}><Money cents={total}/></h3>
      <p>{items.length} {items.length === 1 ? "tile" : "tiles"}</p>
    </div>
    <p role="status">{text[state]}</p>
    {active && until && <div className="board-hold">
      <strong data-expiry={until} data-now={Date.now()}>Hold ends</strong>
      <span>Until <time dateTime={until}>{new Date(until).toISOString().slice(11, 19)} UTC</time></span>
      <script src="/board-clock.js" defer/>
    </div>}
    {state === "reserved" &&
      <Request csrf={csrf} id={id} action="prepare"><button className="btn">Prepare TEST checkout</button></Request>}
    {active && state !== "payment_pending" &&
      <Request csrf={csrf} id={id} action="cancel"><button className="btn secondary">Release hold</button></Request>}
    {!active && !finished && items.length > 0 && (stale ?
      <p>Remove unavailable tiles to continue.</p> :
      <Request csrf={csrf} id={id} action="reserve">
        <button className="btn">Hold for {minutes} minutes</button>
      </Request>)}
    <a href={"/give/" + id + "#mission-board"}>Refresh board</a>
    <p className="muted">TEST only. No charge or transfer.</p>
  </aside>;
}

export function SupportBoard(props: Props) {
  const { id, csrf, data, selection } = props;
  const { progress } = data;
  const editable = ["selection", "expired", "failed", "canceled"].includes(selection.state);
  return <section className="panel stack support-board" data-claimed={progress.claimed_count}>
    <div className="board-progress">
      <div><p className="eyebrow">Support this trip</p><h2>Money Board</h2></div>
      <div><strong><Money cents={progress.net_raised_minor}/> raised</strong>
        <p>{progress.claimed_count} claimed · {progress.reserved_count} held · {progress.available_count} available</p>
      </div>
    </div>
    <div className="board-body">
      <div className={data.tiles.some(t => t.amount_minor >= 100_000) ? "board-tiles large-amounts" : "board-tiles"}>
        {data.tiles.map(tile => {
          const selected = selection.items.some(item => item.tile_id === tile.id);
          const available = tile.state === "available";
          const enabled = editable && (available || selected);
          const label = tile.state === "claimed" ? "Claimed" : available ? "Available" : "On hold";
          const button = <button type="submit" data-tile={tile.ordinal} data-state={tile.state}
            aria-pressed={editable && selected} disabled={!enabled}>
            <strong><Money cents={tile.amount_minor}/></strong>
            <span>{selected && editable ? available ? "Selected" : "Remove" : label}</span>
          </button>;
          return enabled ? <Request id={id} csrf={csrf} key={tile.id} tile={tile.id}
            action={selected ? "remove" : "add"}>{button}</Request> : <div key={tile.id}>{button}</div>;
        })}
      </div>
      <Checkout {...props}/>
    </div>
  </section>;
}
