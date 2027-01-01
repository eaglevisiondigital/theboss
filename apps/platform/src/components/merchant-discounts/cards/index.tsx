import { copy } from "../../member/format";
import type { ConfirmAction, Deal, IssueAction, Location, Merchant, RedemptionMethod } from "@/lib/merchant-discounts/contracts";
import { BranchActions } from "../../member/branch-actions";
import { MemberRedemption, Register, Uses } from "./redemption";
import { ScanSymbol } from "./symbols";
import styles from "./cards.module.css";

type CardProps = {
  merchant: Pick<Merchant, "name" | "logo">;
  location: Pick<Location, "id" | "name" | "address" | "city" | "state" | "market" | "postal_code" | "timezone">
    & Partial<Pick<Location, "latitude" | "longitude" | "phone">>;
  deal: Deal;
  action?: IssueAction;
};

const dollars = (cents: number) => (cents / 100).toLocaleString("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0,
});

function headline(deal: Deal, words: string) {
  switch (deal.offer_type) {
    case "percentage_off":
      return `${deal.discount_bps! / 100}% off` + (deal.maximum_minor ? `, up to ${dollars(deal.maximum_minor)}` : "");
    case "fixed_amount_off":
      return `${dollars(deal.amount_minor!)} off` + (deal.minimum_minor ? ` when you spend ${dollars(deal.minimum_minor)}` : "");
    case "buy_one": return "Buy one, get one free";
    case "buy_two": return "Buy two, get one free";
    case "free_item": return "Free item with purchase";
    case "other": return words;
  }
}

// Compose the merchant's own media in the same render as the deal. No remote
// assets, image service, or stale copies to invalidate on a merchant edit.
function CardArt({ photo, logo }: { photo: string; logo: string | null }) {
  return (
    <svg viewBox="0 0 640 346" className={styles.art} aria-hidden="true">
      <image href={photo} width="640" height="302" preserveAspectRatio="xMidYMid slice" />
      <path fill="#101010" d="M0 280H202L234 300H640V346H0Z" />
      <path fill="#ff7a1a" d="M0 270H189L235 298H640V303H233L187 276H0Z" />
      {logo && <>
        <rect x="26" y="192" width="132" height="132" rx="23" fill="white" />
        <image href={logo} x="38" y="204" width="108" height="108" preserveAspectRatio="xMidYMid meet" />
      </>}
      <text x="610" y="337" textAnchor="end" fill="white" fontSize="26" fontWeight="900">
        BOSS <tspan fill="#ff7a1a">PLUS</tspan>
      </text>
    </svg>
  );
}

function Sample({ method, dealId }: { method: RedemptionMethod; dealId: string }) {
  // A merchant can test their scanner against the generated card immediately.
  // The TEST prefix can never pass the 12-hex-digit redemption check.
  const sampleCode = "TEST" + dealId.slice(0, 8).toUpperCase();
  const labels = { app: "in-app screen", code: "code", barcode: "barcode", qr: "QR code" };
  return (
    <details className={styles.preview}>
      <summary>Sample {labels[method]}</summary>
      <div className={styles.ticket}>
        {method === "app" && <strong>Show this screen at the counter</strong>}
        {(method === "barcode" || method === "qr") && <ScanSymbol code={sampleCode} format={method} />}
        <code>{sampleCode}</code>
        <p>This sample cannot be redeemed.</p>
      </div>
    </details>
  );
}

export function DealCard({ deal, merchant, location, action }: CardProps) {
  const date = new Intl.DateTimeFormat("en-US", {
    timeZone: location.timezone, timeZoneName: "short", year: "numeric", month: "short",
    day: "numeric", hour: "numeric", minute: "2-digit",
  });
  const words = deal.variants[location.id] || deal.description;
  const title = headline(deal, words);
  const { usage_limit, daily_limit, total_limit, usage_timezone, remaining_today, remaining_total, remaining_global } = deal;
  const limits = { usage_limit, daily_limit, total_limit, usage_timezone };
  return (
    <article className={styles.card} aria-label={`${merchant.name} at ${location.name}`}>
      <CardArt photo={deal.photo} logo={merchant.logo} />
      <div className={styles.details}>
        <p className={styles.terms}>
          <span>{usage_limit ? `First ${usage_limit.toLocaleString("en-US")} redemptions`
            : daily_limit || total_limit ? "Limited use" : "Unlimited use"}</span>
          {action ? "TEST" : "Preview"}
        </p>
        <div>
          <h3>{merchant.name}</h3>
          <p className={styles.headline}>{copy(title)}</p>
          {title !== words && <p>{copy(words)}</p>}
          {deal.exclusions && <p><strong>Exclusions</strong><br />{copy(deal.exclusions)}</p>}
        </div>
        <div className={styles.address}>
          <strong>{location.name} · {location.market}</strong>
          <p>{location.address}, {location.city}{location.state && `, ${location.state}`} {location.postal_code}</p>
          {action && location.latitude != null && location.longitude != null && location.phone &&
            <BranchActions className={styles.directions} latitude={location.latitude}
              longitude={location.longitude} phone={location.phone} />}
          <p>From <time dateTime={deal.starts_at}>{date.format(Date.parse(deal.starts_at))}</time>
            <br />Until <time dateTime={deal.ends_at}>{date.format(Date.parse(deal.ends_at))}</time></p>
        </div>
        {action
          ? <MemberRedemption key={`${deal.id}:${deal.version}:${location.id}`}
              action={action} limits={limits} remaining={{ remaining_today, remaining_total, remaining_global }} version={deal.version}
              dealId={deal.id} locationId={location.id} requestId={crypto.randomUUID()} />
          : <>
              <Uses limits={limits} remaining={{}} />
              <Sample method={deal.redemption_method} dealId={deal.id} />
            </>}
      </div>
    </article>
  );
}

export function MerchantCheck({ action, locationId }: { action: ConfirmAction; locationId: string }) {
  return <Register action={action} locationId={locationId} firstRequest={crypto.randomUUID()} />;
}
