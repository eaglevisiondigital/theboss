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

// Mirror the TEST upload contract. Only bounded inline WebP files are eligible.
// Never turn a merchant field into a network request or allow an SVG data URL.
function webp(value: string | null | undefined, limit: number): value is string {
  if (!value || value.length > limit || !/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return false;
  const bytes = value.slice(23);
  if (bytes.length % 4 || bytes.length < 28 || (bytes.length === 28 && bytes.endsWith("=="))) return false;
  const header = atob(bytes.slice(0, 24));
  return header.startsWith("RIFF") && /^WEBPVP8[ LX]/.test(header.slice(8));
}

function Photo({ src }: { src?: string }) {
  if (!webp(src, 250000)) return null;
  return <svg viewBox="0 0 640 300" aria-hidden="true" className="bucks-photo">
    <image href={src} width="640" height="300" preserveAspectRatio="xMidYMid slice" />
  </svg>;
}

function Brand({ deal }: { deal: MemberDeal }) {
  const path = marks.get(deal.logo ?? "");
  return <div className="bucks-brand">
    <div className="bucks-mark" aria-hidden="true">
      {webp(deal.logo, 100000) ? <svg viewBox="0 0 64 64" className="bucks-logo">
        <image href={deal.logo} width="64" height="64" preserveAspectRatio="xMidYMid meet" />
      </svg> : path ?
        <svg viewBox="0 0 64 64" width="42" height="42"><path d={path} fill="currentColor" fillRule="evenodd" /></svg> :
        deal.merchant.slice(0, 1)}
    </div>
    <strong>{copy(deal.merchant)}</strong>
  </div>;
}

const dollars = (cents: number) => (cents / 100).toLocaleString("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0,
});

// The placement feed supplies structured terms and a description. An individual
// branch can replace the coupon wording without changing the monetary terms.
function headline(deal: MemberDeal, coupon = false) {
  switch (deal.offerType) {
    case "percentage_off":
      if (!deal.discountBps) return deal.title;
      return (deal.discountBps / 100) + "% off" + (deal.maximumMinor ? ", up to " + dollars(deal.maximumMinor) : "");
    case "fixed_amount_off":
      if (!deal.amountMinor) return deal.title;
      return dollars(deal.amountMinor) + " off" + (deal.minimumMinor ? " when you spend " + dollars(deal.minimumMinor) : "");
    case "buy_one": return "Buy one, get one free";
    case "buy_two": return "Buy two, get one free";
    case "free_item": return "Free item with purchase";
    case "other": return coupon ? "Member coupon" : deal.description;
    default: return deal.title;
  }
}

type Counts = Pick<MemberDeal, "dailyLimit" | "dailyRemaining" | "limit" | "remaining" | "globalLimit" | "globalRemaining">;
function unavailable({ globalRemaining, remaining, dailyRemaining }: Counts) {
  if (globalRemaining === 0) return "No uses left for any member";
  if (remaining === 0) return "No uses left";
  if (dailyRemaining === 0) return "No uses left today";
  return null;
}

export function DealGrid({ deals }: { deals: MemberDeal[] }) {
  const groups = Map.groupBy(deals, row => row.dealId.split(":")[0]);
  if (!groups.size) return <p className="muted">No member deals right now.</p>;
  return <div className="bucks-grid">
    {Array.from(groups, ([revision, rows]) => {
      const deal = rows[0];
      return <a key={revision} href={"/wallet/deal/" + revision} className="bucks-card">
        <Photo src={deal.photo} />
        <Brand deal={deal} />
        <h3>{copy(headline(deal))}</h3>
        <span>{unavailable(deal) ?? (rows.length === 1 ? copy(deal.city) : rows.length + " locations")} <b aria-hidden="true">›</b></span>
      </a>;
    })}
  </div>;
}

function allowance(limit: number | null, remaining?: number | null) {
  if (limit === null) return "Unlimited";
  if (remaining == null) return "Limit " + limit.toLocaleString("en-US");
  return remaining.toLocaleString("en-US") + " of " + limit.toLocaleString("en-US") + " left";
}

function Uses({ dailyLimit, dailyRemaining, limit, remaining, globalLimit, globalRemaining }: Counts) {
  return <div className="bucks-uses">
    <div><strong>Today</strong> <span>{allowance(dailyLimit, dailyRemaining)}</span></div>
    <div><strong>Your total</strong> <span>{allowance(limit, remaining)}</span></div>
    {limit && limit <= 24 && remaining !== null ?
      <span className="bucks-dots" aria-hidden="true">
        {Array.from({ length: limit }, (_, i) => <i key={i} className={i < limit - remaining ? "used" : undefined} />)}
      </span> : null}
    {globalLimit !== undefined &&
      <div><strong>All members</strong> <span>{allowance(globalLimit, globalRemaining)}</span></div>}
  </div>;
}

function Terms({ deal }: { deal: MemberDeal }) {
  const { terms } = deal;
  const exclusions = deal.exclusions ?? terms?.exclusions;
  return <section className="bucks-terms">
    <h2>Offer terms</h2>
    <Uses {...deal} />
    {deal.dailyLimit != null && deal.usageTimezone &&
      <p>Daily uses reset at midnight in {deal.usageTimezone.replaceAll("_", " ")}.</p>}
    <p>Valid from <Timestamp value={deal.startsAt} /> to <Timestamp value={deal.endsAt} />.</p>
    {terms?.qualification === "minimum_amount" && terms.minimum_minor !== undefined &&
      <p>Minimum purchase {terms.currency === "USD" ? <Money cents={terms.minimum_minor} /> :
        copy(new Intl.NumberFormat("en-US", { style: "currency", currency: terms.currency })
          .format(terms.minimum_minor / 100))}</p>}
    {terms?.qualification === "item" && terms.qualifying_description && <p>Requires {copy(terms.qualifying_description)}</p>}
    {exclusions && <p><strong>Exclusions</strong><br />{copy(exclusions)}</p>}
    {terms && <p>{terms.stacking === "none" ? "Cannot be combined with other offers." :
      terms.stacking === "merchant_promotions" ? "Can be combined with store promotions." :
        copy(terms.stacking_policy ?? "")}</p>}
  </section>;
}

function Offer({ deal, coupon = false }: { deal: MemberDeal; coupon?: boolean }) {
  const title = headline(deal, coupon);
  return <div className="bucks-offer">
    <Photo src={deal.photo} />
    <Brand deal={deal} />
    <h1>{copy(title)}</h1>
    {(!coupon || deal.terms) && title !== deal.description && <p>{copy(deal.description)}</p>}
  </div>;
}

function Address({ deal }: { deal: MemberDeal }) {
  return <address>{copy(deal.address)}<br />{copy(deal.city)}, {deal.state} {deal.zip}</address>;
}

function Location({ deal }: { deal: MemberDeal }) {
  const destination = encodeURIComponent(deal.latitude + "," + deal.longitude);
  const digits = deal.phone.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  const phone = digits.replace(/^(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
  return <article data-lat={deal.latitude} data-lon={deal.longitude} className="bucks-place">
    <div><h3>{copy(deal.location)}</h3><span data-distance="" /></div>
    <Address deal={deal} />
    <div className="bucks-actions">
      <details>
        <summary>Directions</summary>
        <a href={"https://maps.apple.com/?daddr=" + destination + "&dirflg=d"} rel="noreferrer">Apple Maps</a>
        <a href={"https://www.google.com/maps/dir/?api=1&destination=" + destination + "&travelmode=driving"} rel="noreferrer">Google Maps</a>
      </details>
      {digits.length === 10 && <a href={"tel:+1" + digits}>Call {phone}</a>}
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
      <Offer deal={deal} coupon />
      <section className="bucks-variant">
        <p className="eyebrow">TEST coupon · {copy(deal.location)}</p>
        <h2>{copy(deal.variant || deal.description)}</h2>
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
            <p>Tap Redeem at the counter. This counts one TEST use immediately. Your Boss Bucks balance stays the same.</p>
            <button className="btn">Redeem</button>
          </form>}
      </div>
    </div>
  </div>;
}

const expiry = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium", timeStyle: "medium", timeZone: "UTC",
});

export function Receipt({ receipt }: { receipt: Redemption }) {
  return <section id="receipt" className="bucks-center bucks-ticket">
    <div className="bucks-offer" role="status">
      <p>TEST receipt · No charge</p>
      <h1>{receipt.replayed ? "Already redeemed" : "Deal redeemed"}</h1>
      <strong>{copy(receipt.merchant)} · {copy(receipt.location)}</strong>
      <p>{receipt.expiresAt ? copy(receipt.variant || receipt.title) :
        <>{copy(receipt.title)}{receipt.variant && receipt.variant !== receipt.title && <> · {copy(receipt.variant)}</>}</>}</p>
    </div>
    <RedemptionAsset receipt={receipt} />
    {receipt.expiresAt && <script src="/assets/expiry.js" defer />}
    {receipt.expiresAt && Date.parse(receipt.expiresAt) > Date.now() && <p className="bucks-expiry">
      Ask the cashier to confirm by <time data-expiry="" dateTime={receipt.expiresAt}>
        {expiry.format(new Date(receipt.expiresAt))} UTC</time>. Confirmation does not count another use.
    </p>}
    <div className="bucks-confirm">
      <p><Timestamp value={receipt.redeemedAt} /></p>
      <small>Confirmation {receipt.id}</small>
      <Uses {...receipt} />
      {unavailable(receipt) && <strong className="bucks-limit">{unavailable(receipt)}</strong>}
      <a className="btn" href="/wallet">Back to wallet</a>
    </div>
  </section>;
}
