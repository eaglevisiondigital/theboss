import type { MemberDeal, Redemption } from "../../lib/member/deals";
import { RedemptionAsset } from "./asset";
import { Money, copy, Timestamp } from "./format";

// Resolve the TEST merchant's logo reference locally. Never embed an external merchant URL.
const marks = new Map([
  ["/merchant-images/pine.png", "M32 4 14 29h7L8 50h20v9h8v-9h20L43 29h7ZM32 17 39 28H25Z"],
  ["/merchant-images/lake.png", "M5 36 23 10h13L18 36Zm17 0 15-22h13L35 36Zm17 0 11-16h12L51 36ZM3 45q7-6 15 0t15 0 15 0 13 0v8q-7-6-13 0t-15 0-15 0-15 0Z"],
  ["/merchant-images/brook.png", "M9 23h34v2h5a11 11 0 1 1 0 22h-8q-6 6-14 6Q9 53 9 36Zm34 8v10h5a5 5 0 0 0 0-10ZM6 55h46v4H6ZM20 20C8 12 27 9 20 3c13 8-5 10 0 17Zm13 0c-12-8 7-11 0-17 13 8-5 10 0 17Z"],
  ["/merchant-images/ridge.png", "M1 53 25 8l12 21 7-11 19 35Zm24-32-8 15 8-5 6 4 2-2Zm19 9-7 12 8-4 6 3Z"],
]);

function Brand({ deal }: { deal: MemberDeal }) {
  const path = marks.get(deal.logo);
  return <div className="bucks-brand">
    <div className="bucks-mark" aria-hidden="true">{path ?
      <svg viewBox="0 0 64 64" width="42" height="42"><path d={path} fill="currentColor" fillRule="evenodd" /></svg> :
      deal.merchant.slice(0, 1)}</div>
    <strong>{copy(deal.merchant)}</strong>
  </div>;
}

function unavailable(deal: Pick<MemberDeal, "dailyRemaining" | "remaining">) {
  if (deal.remaining === 0) return "No uses left";
  if (deal.dailyRemaining === 0) return "No uses left today";
  return null;
}

export function DealGrid({ deals }: { deals: MemberDeal[] }) {
  const groups = Map.groupBy(deals, row => row.dealId.split(":")[0]);
  if (!groups.size) return <p className="muted">No member deals right now.</p>;
  return <div className="bucks-grid">
    {Array.from(groups, ([revision, rows]) => {
      const deal = rows[0];
      return <a key={revision} href={"/wallet/deal/" + revision} className="bucks-card">
        <Brand deal={deal} />
        <h3>{copy(deal.title)}</h3>
        <span>{unavailable(deal) ?? (rows.length === 1 ? copy(deal.city) : rows.length + " locations")} <b aria-hidden="true">›</b></span>
      </a>;
    })}
  </div>;
}

function Uses({ dailyLimit, dailyRemaining, limit, remaining }: Pick<MemberDeal, "dailyLimit" | "dailyRemaining" | "limit" | "remaining">) {
  return <div className="bucks-uses">
    <div><strong>Today</strong> <span>{dailyRemaining} of {dailyLimit} left</span></div>
    <div><strong>Total</strong> <span>{remaining === null ? "Unlimited" : remaining + " of " + limit + " left"}</span></div>
    {limit && limit <= 24 && remaining !== null ?
      <span className="bucks-dots" aria-hidden="true">
        {Array.from({ length: limit }, (_, i) => <i key={i} className={i < limit - remaining ? "used" : undefined} />)}
      </span> : null}
  </div>;
}

function Terms({ deal }: { deal: MemberDeal }) {
  const { terms } = deal;
  return <section className="bucks-terms">
    <h2>Offer terms</h2>
    <Uses {...deal} />
    <p>Valid from <Timestamp value={deal.startsAt} /> to <Timestamp value={deal.endsAt} />.</p>
    {terms.qualification === "minimum_amount" && terms.minimum_minor !== undefined &&
      <p>Minimum purchase {terms.currency === "USD" ? <Money cents={terms.minimum_minor} /> :
        copy(new Intl.NumberFormat("en-US", { style: "currency", currency: terms.currency })
          .format(terms.minimum_minor / 100))}</p>}
    {terms.qualification === "item" && terms.qualifying_description && <p>Requires {copy(terms.qualifying_description)}</p>}
    {terms.exclusions && <p>{copy(terms.exclusions)}</p>}
    <p>{terms.stacking === "none" ? "Cannot be combined with other offers." :
      terms.stacking === "merchant_promotions" ? "Can be combined with store promotions." :
        copy(terms.stacking_policy ?? "")}</p>
  </section>;
}

function Offer({ deal }: { deal: MemberDeal }) {
  return <div className="bucks-offer">
    <Brand deal={deal} />
    <h1>{copy(deal.title)}</h1>
    <p>{copy(deal.description)}</p>
  </div>;
}

function Address({ deal }: { deal: MemberDeal }) {
  return <address>{copy(deal.address)}<br />{copy(deal.city)}, {deal.state} {deal.zip}</address>;
}

function Location({ deal }: { deal: MemberDeal }) {
  const destination = encodeURIComponent(deal.latitude + "," + deal.longitude);
  const phone = deal.phone.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
  return <article data-lat={deal.latitude} data-lon={deal.longitude} className="bucks-place">
    <div><h3>{copy(deal.location)}</h3><span data-distance="" /></div>
    <Address deal={deal} />
    <div className="bucks-actions">
      <details>
        <summary>Directions</summary>
        <a href={"https://maps.apple.com/?daddr=" + destination + "&dirflg=d"} rel="noreferrer">Apple Maps</a>
        <a href={"https://www.google.com/maps/dir/?api=1&destination=" + destination + "&travelmode=driving"} rel="noreferrer">Google Maps</a>
      </details>
      <a href={"tel:" + deal.phone}>Call {phone}</a>
    </div>
    <a className="btn" href={"/wallet/coupon/" + deal.dealId}>View Coupon</a>
  </article>;
}

export function DealDetail({ locations }: { locations: MemberDeal[] }) {
  const deal = locations[0];
  return <>
    <a className="bucks-back" href="/wallet#deals">‹ Member deals</a>
    <div className="bucks-columns">
      <div className="bucks-ticket">
        <Offer deal={deal} />
        <Terms deal={deal} />
        <section className="bucks-about">
          <h2>About {copy(deal.merchant)}</h2>
          <p>{copy(deal.merchantDescription)}</p>
        </section>
      </div>
      <section className="bucks-locations">
        <h2>Locations</h2>
        <button type="button" className="btn secondary" id="locate" hidden>Use my location</button>
        <p id="distance-status" role="status">Allow location to sort by distance. Your position stays on this device.</p>
        <div id="places">{locations.map(row => <Location deal={row} key={row.dealId} />)}</div>
      </section>
    </div>
    <script src="/assets/location.js" defer />
  </>;
}

export function Coupon({ deal, premium, csrf, requestId }: { deal: MemberDeal; premium: boolean; csrf: string; requestId: string }) {
  const blocked = !premium ? "Premium membership required" : unavailable(deal) ?? (!deal.canRedeem ? "Deal unavailable" : null);
  return <div className="bucks-center">
    <a className="bucks-back" href={"/wallet/deal/" + deal.dealId.split(":")[0]}>‹ All locations</a>
    <div className="bucks-ticket">
      <Offer deal={deal} />
      <section className="bucks-variant">
        <p className="eyebrow">TEST coupon · {copy(deal.location)}</p>
        <h2>{copy(deal.variant)}</h2>
        <Address deal={deal} />
      </section>
      <Terms deal={deal} />
      <div className="bucks-confirm">
        {blocked ? <strong role="status">{blocked}</strong> :
          <form action="/" method="post">
            <input type="hidden" name="action" value="member-redeem" />
            <input type="hidden" name="csrf" value={csrf} />
            <input type="hidden" name="dealId" value={deal.dealId} />
            <input type="hidden" name="requestId" value={requestId} />
            <p>Tap Redeem at the counter to use one TEST coupon. Your Boss Bucks balance stays the same.</p>
            <button className="btn">Redeem</button>
          </form>}
      </div>
    </div>
  </div>;
}

export function Receipt({ receipt }: { receipt: Redemption }) {
  return <section id="receipt" className="bucks-center bucks-ticket">
    <div className="bucks-offer" role="status">
      <p>TEST receipt · No charge</p>
      <h1>{receipt.replayed ? "Already redeemed" : "Deal redeemed"}</h1>
      <strong>{copy(receipt.merchant)} · {copy(receipt.location)}</strong>
      <p>{copy(receipt.title)} · {copy(receipt.variant)}</p>
    </div>
    <RedemptionAsset receipt={receipt} />
    <div className="bucks-confirm">
      <p><Timestamp value={receipt.redeemedAt} /></p>
      <small>Confirmation {receipt.id}</small>
      <Uses {...receipt} />
      {unavailable(receipt) && <strong className="bucks-limit">{unavailable(receipt)}</strong>}
      <a className="btn" href="/wallet">Back to wallet</a>
    </div>
  </section>;
}
