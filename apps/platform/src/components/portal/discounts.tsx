import type { DiscountGrant } from "../../lib/portal/bucks";

// These samples belong to the approved artwork. No live offer or vendor API.
const offers = [
  { id: "cox", name: "Cox Bros. BBQ", saving: "$5 off any purchase", crop: "240 252 613 457" },
  { id: "starbucks", name: "Starbucks", saving: "$1 off any drink", crop: "258 804 188 290" },
  { id: "taco-bell", name: "Taco Bell", saving: "$2 off any combo", crop: "457 804 186 290" },
  { id: "burger-king", name: "Burger King", saving: "$2 off any purchase", crop: "654 804 185 290" },
];
export const offerIds = offers.map(offer => offer.id);
type Offer = (typeof offers)[number];
const base = "/?view=discounts";
const browse = base + "&tab=deals";
const city = "Manhattan, KS";

// Keep the pixels and aspect ratio of the supplied art, excluding the phone frame.
function Artwork({ crop }: { crop: string }) {
  return <svg viewBox={crop} aria-hidden="true" focusable="false">
    <image href="/assets/boss-bucks-discounts.jpeg" width="1122" height="1402" />
  </svg>;
}

const links = [
  { id: "home", label: "Home", icon: "M2 11 12 2l10 9h-2v10h-6v-6h-4v6H4V11Z" },
  { id: "deals", label: "Deals", icon: "M3 13 13 3h8v8L11 21Z M16 8a1 1 0 1 0 2 0 1 1 0 1 0-2 0" },
  { id: "near", label: "Near Me", icon: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z M9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0" },
  { id: "favorites", label: "Favorites", icon: "M12 21C8 17 2 13 2 8c0-5 6-8 10-3 4-5 10-2 10 3 0 5-6 9-10 13Z" },
  { id: "account", label: "Account", icon: "M4 21a8 7 0 0 1 16 0Z M7.5 7a4.5 4.5 0 1 0 9 0 4.5 4.5 0 1 0-9 0" },
];

function Navigation({ tab }: { tab: string }) {
  return <nav aria-label="Discounts" id="offers-nav">
    {links.map(link => <a key={link.id} href={base + "&tab=" + link.id}
      aria-current={tab === link.id ? "page" : undefined}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={link.icon} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"
          fill={link.id === "home" && tab === "home" ? "currentColor" : "none"} />
      </svg>
      {link.label}
    </a>)}
  </nav>;
}

function OfferLink({ offer }: { offer: Offer }) {
  return <a className={offer.id === "cox" ? "featured" : "deal"}
    href={browse + "&offer=" + offer.id}
    aria-label={`${offer.name}, ${city}, ${offer.saving}, unlimited use`}>
    <Artwork crop={offer.crop} />
  </a>;
}

function Home() {
  return <>
    <OfferLink offer={offers[0]} />
    <div className="deal-dots">
      {offers.map(o => <a key={o.id} href={browse + "&offer=" + o.id} aria-label={"View " + o.name} />)}
    </div>
    <div className="nearby">
      <h2>More Great Deals Near You</h2>
      <a href={browse}>See All <span aria-hidden="true">›</span></a>
    </div>
    <div className="deal-grid">
      {offers.slice(1).map(o => <OfferLink key={o.id} offer={o} />)}
    </div>
    <a className="deal-cta" href={browse} aria-label="Browse deals">
      <Artwork crop="258 1111 581 90" />
    </a>
  </>;
}

function Details({ offer, saved }: { offer: Offer; saved: boolean }) {
  return <div className="deal-page">
    <a href={browse}>‹ All deals</a>
    <h2>{offer.name}</h2>
    <div className={offer.id === "cox" ? "" : "deal"}>
      <Artwork crop={offer.crop} />
    </div>
    <strong>{offer.saving}</strong>
    <p>{city} · Unlimited use</p>
    <p>Preview only. This offer can’t be redeemed.</p>
    <form action={base} method="post">
      <input type="hidden" name="action" value="favorite" />
      <input type="hidden" name="offer" value={offer.id} />
      <button type="submit">{saved ? "Remove from favorites" : "Save to favorites"}</button>
    </form>
  </div>;
}

const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function Account({ grant }: { grant: DiscountGrant }) {
  return <div className="deal-page">
    <h2>My Discounts</h2>
    <p>{grant.source === "support" ? "You gave at least $25 to support kids." : "You purchased a year of access."}</p>
    <dl>
      <dt>Access started</dt>
      <dd><time dateTime={grant.start}>{formatDate.format(new Date(grant.start))}</time></dd>
      <dt>Access expires</dt>
      <dd><time dateTime={grant.expiry}>{formatDate.format(new Date(grant.expiry))}</time></dd>
    </dl>
    <a href={browse}>Browse deals ›</a>
  </div>;
}

function Listings({ tab, search, favorites }: { tab: string; search: string; favorites: string[] }) {
  const saved = tab === "favorites";
  const results = offers.filter(o => saved ? favorites.includes(o.id) :
    tab === "near" || [o.name, o.saving, city].join(" ").toLowerCase().includes(search.toLowerCase()));
  return <div className="deal-page">
    <h2>{saved ? "Favorites" : tab === "near" ? "Near Me" : "Deals"}</h2>
    {tab === "near" && <p>Preview location · {city}</p>}
    {tab === "deals" && <form method="get" action="/" role="search">
      <input type="hidden" name="view" value="discounts" />
      <input type="hidden" name="tab" value="deals" />
      <input type="search" aria-label="Search discounts" placeholder="Find a deal" name="q" defaultValue={search} maxLength={80} />
      <button type="submit">Search</button>
    </form>}
    {!results.length && <>
      <p>{saved ? "Save a deal to see it here." : "No deals match your search."}</p>
      <a href={browse}>Browse all deals ›</a>
    </>}
    {results.map(o => <a className="deal-row" key={o.id} href={browse + "&offer=" + o.id}>
      <b>{o.name}</b>
      <strong>{o.saving}</strong>
      <span>{city} · Unlimited use</span>
    </a>)}
  </div>;
}

export function Discounts({ grant, query, favorites }: {
  grant: DiscountGrant;
  query: URLSearchParams;
  favorites: string[];
}) {
  const offer = offers.find(o => o.id === query.get("offer"));
  const tab = offer ? "deals" : links.find(link => link.id === query.get("tab"))?.id ?? "home";
  const search = (query.get("q") ?? "").trim().slice(0, 80);
  return <section aria-label="Boss Bucks Discounts" className="offers">
    <div className="offer-head">
      <Artwork crop="240 112 613 140" />
      <a href="#offers-nav" aria-label="Discounts menu" />
      <a href={base} aria-label="Boss Bucks Discounts home" />
      <a href={browse} aria-label="Search deals" />
    </div>
    {offer ? <Details offer={offer} saved={favorites.includes(offer.id)} /> :
      tab === "home" ? <Home /> :
      tab === "account" ? <Account grant={grant} /> :
      <Listings tab={tab} search={search} favorites={favorites} />}
    <Navigation tab={tab} />
  </section>;
}
