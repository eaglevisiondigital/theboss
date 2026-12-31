import {
  basePath, methods, type Action, type Deal, type Location, type Merchant, type OfficeData, type RedemptionMethod,
} from "@/lib/merchant-discounts/contracts";
import { ImageInput, LocationChoices, MemberLimits, Submit, TermsFields, WindowFields } from "./fields";
import styles from "./office.module.css";

const categories = [
  { key: "restaurants", name: "Restaurants" }, { key: "automotive", name: "Automotive" },
  { key: "retail", name: "Retail" }, { key: "services", name: "Services" },
  { key: "entertainment", name: "Entertainment" }, { key: "health_fitness", name: "Health and fitness" },
];

const methodsText: Record<RedemptionMethod, string> = {
  app: "Show and redeem in the app", code: "Enter a code", barcode: "Scan a barcode", qr: "Scan a QR code",
};

type EditorProps = {
  action: Action;
  operation: "merchant.save" | "location.save" | "deal.save" | "push.save" | "feature" | "intake";
  scope?: Record<string, string | number>;
  submit: string;
  children: React.ReactNode;
};

function Editor({ action, operation, scope = {}, submit, children }: EditorProps) {
  const requestId = crypto.randomUUID();
  return <form key={requestId} action={action} className={styles.editor}>
    <input type="hidden" name="action" value={operation} />
    <input type="hidden" name="request_id" value={requestId} />
    {Object.entries(scope).map(([key, value]) => <input type="hidden" key={key} name={key} value={value} />)}
    {children}
    <div className={styles.actions}><Submit>{submit}</Submit>
      {operation === "push.save" && <button className="button button-outline" type="button" disabled>Send</button>}
    </div>
  </form>;
}

function Market({ markets, value }: { markets: string[]; value?: string }) {
  return <label>Market
    <select name="market" required defaultValue={value ?? ""}>
      <option value="" disabled>Choose a market</option>
      {markets.map(market => <option key={market}>{market}</option>)}
    </select>
  </label>;
}

function BusinessFields({ merchant, choices }: { merchant?: Merchant; choices: OfficeData["categories"] }) {
  return <>
    <label>Business name<input name="name" autoComplete="organization" defaultValue={merchant?.name} maxLength={120} required /></label>
    <label>Category
      <select name="category" required defaultValue={merchant?.category ?? ""}>
        <option value="" disabled>Choose a category</option>
        {choices.map(category => <option key={category.key} value={category.key}>{category.name}</option>)}
      </select>
    </label>
    <label className={styles.full}>Business description (optional)
      <textarea name="business_description" maxLength={500} defaultValue={merchant?.business_description} rows={3} />
    </label>
    <ImageInput kind="logo" required={!merchant?.logo} />
  </>;
}

function LocationFields({ markets, location, intake, defaultMarket }: {
  markets: string[]; location?: Location; intake?: boolean; defaultMarket?: string;
}) {
  return <>
    <label>Location name<input name={intake ? "location_name" : "name"} defaultValue={location?.name} maxLength={120} required /></label>
    <label>Street address<input name="address" autoComplete="address-line1" defaultValue={location?.address} maxLength={250} required /></label>
    <label>City<input name="city" autoComplete="address-level2" defaultValue={location?.city} maxLength={100} required /></label>
    <label>State<input name="state" autoComplete="address-level1" defaultValue={location?.state ?? ""}
      pattern="[A-Za-z]{2}" maxLength={2} title="Use the two-letter state code." required /></label>
    <label>ZIP code<input name="postal_code" autoComplete="postal-code" defaultValue={location?.postal_code}
      pattern="[0-9]{5}(-[0-9]{4})?" title="Use five digits or ZIP+4." required /></label>
    <label>Phone for this location
      <input name="phone" type="tel" defaultValue={location?.phone ?? ""} required maxLength={30}
        pattern="(\+?1[ .\-]?)?\(?[0-9]{3}\)?[ .\-]?[0-9]{3}[ .\-]?[0-9]{4}" title="Enter a US phone number with area code." />
    </label>
    <label>Latitude<input name="latitude" type="number" step="any" min="-90" max="90" defaultValue={location?.latitude ?? ""} required /></label>
    <label>Longitude<input name="longitude" type="number" step="any" min="-180" max="180" defaultValue={location?.longitude ?? ""} required /></label>
    {location ? <>
      <label>Market<input name="market" readOnly value={location.market} /></label>
      <label>Time zone<input name="timezone" readOnly value={location.timezone} /></label>
    </> : <>
      <Market markets={markets} value={defaultMarket} />
      <label>Time zone
        <select name="timezone" required defaultValue="America/Chicago">
          <option value="America/New_York">Eastern</option>
          <option value="America/Chicago">Central</option>
          <option value="America/Denver">Mountain</option>
          <option value="America/Phoenix">Arizona</option>
          <option value="America/Los_Angeles">Pacific</option>
          <option value="America/Anchorage">Alaska</option>
          <option value="Pacific/Honolulu">Hawaii</option>
        </select>
      </label>
    </>}
  </>;
}

function OfferFields({ deal }: { deal?: Deal }) {
  return <>
    <TermsFields terms={deal && {
      offer_type: deal.offer_type, discount_bps: deal.discount_bps, maximum_minor: deal.maximum_minor,
      amount_minor: deal.amount_minor, minimum_minor: deal.minimum_minor,
    }} />
    <label className={styles.full}>Offer in your own words
      <textarea name="description" maxLength={500} defaultValue={deal?.description} rows={3} required />
      <small>Include what to buy and what members get. For example, “Free drinks with entrees.”</small>
    </label>
    <label className={styles.full}>Exclusions (optional)
      <textarea name="exclusions" maxLength={500} defaultValue={deal?.exclusions} rows={2} />
    </label>
    <ImageInput kind="photo" required={!deal} />
    <label className={styles.full}>At checkout
      <select name="redemption_method" defaultValue={deal?.redemption_method}>
        {methods.map(method => <option key={method} value={method}>{methodsText[method]}</option>)}
      </select>
    </label>
    <label className={styles.full}>Redemption instructions
      <textarea name="instructions" maxLength={500} defaultValue={deal?.instructions} rows={3} required />
      <small>Explain what to do at the counter. Keep redemption inside BOSS. Leave links out of all offer text.</small>
    </label>
  </>;
}

export function Intake({ action, markets }: { action: Action; markets: string[] }) {
  return <div className={styles.root}>
    <section className={styles.panel}>
      <div className={styles.intro}>
        <h2>Bring local customers through your doors</h2>
        <p>Your offer helps kids, teams and community groups. Join the March to a Million as we work toward one million members.</p>
        <p>Take part in premium deals now and you can offer standard deals free for good.</p>
      </div>
      <Editor action={action} operation="intake" submit="Save test submission">
        <h3 className={styles.full}>Business</h3>
        <BusinessFields choices={categories} />
        <h3 className={styles.full}>First location</h3>
        <LocationFields markets={markets} intake />
        <h3 className={styles.full}>Proposed offer</h3>
        <p className={styles.full}>Keep one unlimited offer for the year. You can add limited specials in the back office.</p>
        <OfferFields />
        <MemberLimits />
        <div className={styles.slot} id="merchant-authorization">
          <h3>Merchant authorization form</h3>
          <p>Reserved for the approved form. This test submission stays pending.</p>
        </div>
      </Editor>
    </section>
    <p>Push notifications are planned for the first 500 merchants in Q3 2027. After the beta, optional sends may carry a fee.</p>
  </div>;
}

type Workspace = { data: OfficeData; action: Action };

function BusinessEditor({ data, action, merchant }: Workspace & { merchant?: Merchant }) {
  return <details className={styles.entry}>
    <summary>{merchant ? "Edit business" : "Add a merchant"}</summary>
    <Editor action={action} operation="merchant.save" submit={merchant ? "Save business" : "Create merchant"}
      scope={merchant && { merchant_id: merchant.id, version: merchant.version }}>
      <BusinessFields merchant={merchant} choices={data.categories} />
      <Market markets={data.markets} value={merchant?.market} />
    </Editor>
  </details>;
}

function complete(location: Location) {
  return location.state && location.phone && location.latitude != null && location.longitude != null;
}

function Places({ data, action, merchant }: Workspace & { merchant: Merchant }) {
  return <section className={styles.panel}>
    <h2>Locations</h2>
    {data.locations.map(location => data.can_manage ?
      <details key={location.id} className={styles.entry}>
        <summary>Edit {location.name}<span>{location.address}, {location.city} {location.state} {location.postal_code}</span>
          {!complete(location) && <span>Complete the address, phone and coordinates to use this location.</span>}
        </summary>
        <Editor action={action} operation="location.save" submit="Save location"
          scope={{ merchant_id: merchant.id, location_id: location.id, version: location.version }}>
          <LocationFields markets={data.markets} location={location} />
        </Editor>
      </details>
      : <p key={location.id}>{location.name} · {location.address}, {location.city} · {location.market}</p>)}
    {data.can_manage && <details className={styles.entry} open={!data.locations.length}>
      <summary>Add a location</summary>
      <Editor action={action} operation="location.save" submit="Add location" scope={{ merchant_id: merchant.id }}>
        <LocationFields markets={data.markets} defaultMarket={merchant.market} />
      </Editor>
    </details>}
  </section>;
}

function DealEditor({ data, action, merchant, deal, standing }: Workspace & { merchant: Merchant; deal?: Deal; standing?: Deal }) {
  const annual = deal?.standing ?? !standing;
  return <details className={styles.entry}>
    <summary>{deal ? "Edit offer" : annual ? "Create a standing offer" : "Add another offer"}</summary>
    <Editor action={action} operation="deal.save" submit={deal ? "Save changes" : "Create offer"}
      scope={{ merchant_id: merchant.id, ...(deal && { deal_id: deal.id, version: deal.version }) }}>
      <LocationChoices locations={data.locations.filter(complete)} selected={deal?.location_ids} variants={deal?.variants} />
      <OfferFields deal={deal} />
      {annual || !standing ? <>
        <input type="hidden" name="standing" value="true" />
        <p className={styles.note}>Saving this offer keeps it unlimited for a year. You can update the terms at any time.</p>
      </> : <>
        <label className={styles.full}>Total redemptions across all selected locations
          <select name="usage_limit" defaultValue={deal?.usage_limit ?? ""}>
            <option value="">Unlimited</option>
            {[100, 1000, 10000].map(limit => <option key={limit} value={limit} disabled={(deal?.redemptions ?? 0) > limit}>
              First {limit.toLocaleString("en-US")}
            </option>)}
          </select>
        </label>
        <MemberLimits daily={deal?.daily_limit} total={deal?.total_limit} />
        <small className={styles.full}>Limits apply across all selected locations. Each day starts at midnight
          {deal ? " in " + deal.usage_timezone : " in the time zone of the first location in the list that you select"}.</small>
        <WindowFields start={deal?.starts_at} end={deal?.ends_at} until={standing.ends_at} />
      </>}
    </Editor>
  </details>;
}

function Specials({ data, action, deal }: Workspace & { deal: Deal }) {
  const scope = { merchant_id: deal.merchant_id, deal_id: deal.id };
  const markets = [...new Set(data.locations.filter(location => deal.location_ids.includes(location.id)).map(location => location.market))];
  return <>
    {data.can_feature && <details className={styles.entry}>
      <summary>Featured placement</summary>
      {markets.map(market => <Editor key={market} scope={{...scope, market}} action={action} operation="feature" submit="Save placement">
        <label className={styles.full}>Top 18 in {market}
          <select name="rank" defaultValue={data.features.find(f => f.market === market && f.deal_id === deal.id)?.rank ?? ""}>
            <option value="">Remove from featured deals</option>
            {Array.from({ length: 18 }, (_, i) => <option key={i} value={i + 1}>Position {i + 1}</option>)}
          </select>
        </label>
      </Editor>)}
    </details>}
    {data.can_manage && data.push_beta.eligible && <details className={styles.entry}>
      <summary>Draft a push notification</summary>
      <Editor scope={scope} action={action} operation="push.save" submit="Save draft">
        <p className={styles.full}>For Boss Bucks members in {markets.join(", ")}. Sending is off.</p>
        <label className={styles.full}>Message
          <textarea name="message" rows={3} maxLength={240} required defaultValue={data.drafts.find(draft => draft.deal_id === deal.id)?.message} />
        </label>
      </Editor>
    </details>}
  </>;
}

function stamp(value: string) {
  return new Date(value).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
}

function Offers({ data, action, merchant }: Workspace & { merchant: Merchant }) {
  const standing = data.deals.find(d => d.standing);
  const expired = standing && Date.parse(standing.ends_at) <= Date.now();
  const ready = merchant.logo && data.locations.some(complete);
  return <section className={styles.panel}>
    <h2>Offers</h2>
    <p className={styles.note}>{expired ? "Edit and save the standing offer to renew it before adding specials." : standing
      ? "Keep your standing offer unlimited all year. Additional offers must end by " + stamp(standing.ends_at) + " UTC."
      : "Start with one unlimited offer for the year. Then add limited offers at any location."}</p>
    {data.can_edit && !expired && (ready ? <DealEditor data={data} action={action} merchant={merchant} standing={standing} />
      : <p>Add a business logo and complete at least one location before creating an offer.</p>)}
    {data.deals.map(deal => <article className={styles.deal} key={deal.id}>
      <strong className={styles.pill}>{deal.standing ? "Standing · Unlimited" : deal.usage_limit
        ? "First " + deal.usage_limit.toLocaleString("en-US") : deal.daily_limit || deal.total_limit ? "Limited use" : "Unlimited"}</strong>
      <h3>{deal.description}</h3>
      <p>{stamp(deal.starts_at)} to {stamp(deal.ends_at)} UTC</p>
      {(deal.daily_limit || deal.total_limit) && <p>Per member · {[
        deal.daily_limit && deal.daily_limit + " per day",
        deal.total_limit && deal.total_limit + " total",
      ].filter(Boolean).join(" · ")}</p>}
      <p>{deal.redemptions.toLocaleString("en-US")} redeemed · {methodsText[deal.redemption_method]}</p>
      {data.can_edit && ready && (!expired || deal.standing) &&
        <DealEditor data={data} action={action} merchant={merchant} deal={deal} standing={standing} />}
      <Specials data={data} action={action} deal={deal} />
    </article>)}
    {data.can_manage && <p>Push notifications are planned for the first 500 merchants in Q3 2027. {data.push_beta.eligible
      ? "You can save drafts now. Sending is off." : "This business does not have beta access."}</p>}
  </section>;
}

export function Office({ data, action }: Workspace) {
  const { merchant } = data;
  return <div className={styles.root}>
    <section className={styles.panel}>
      <h2>{merchant?.name || "Your business"}</h2>
      {data.merchants.length > (merchant ? 1 : 0) && <form method="get" action={basePath} className={styles.switcher}>
        <label>Business
          <select name="merchant_id" defaultValue={merchant?.id}>
            {data.merchants.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <button type="submit" className="button button-outline">Open</button>
      </form>}
      {merchant && data.can_manage && <BusinessEditor data={data} action={action} merchant={merchant} />}
      {data.can_create && <BusinessEditor data={data} action={action} />}
      {!data.merchants.length && !data.can_create && <p>No businesses are assigned to this account.</p>}
    </section>
    {merchant && <div className={styles.columns}>
      <Places data={data} action={action} merchant={merchant} />
      {(data.can_edit || data.can_manage) && <Offers data={data} action={action} merchant={merchant} />}
    </div>}
  </div>;
}
