/* eslint-disable @next/next/no-html-link-for-pages -- The standalone preview uses native navigation without a Next router. */
import type { DiscountGrant } from "../../lib/portal/bucks";
import { categories, nearbyCity, ownDealSamples, visibleVendorOffers, type CatalogOffer } from "../../lib/portal/catalog";
import type { TeamTools } from "../../lib/portal/team-tools";
import { Icon } from "./art";

type Inventory = Pick<TeamTools, "ownDeals" | "vendors">;

// Resolve the source from server data independently of category and location.
// Details, listings and favorite writes share the same visibility rules.
function collections(tools?: Inventory) {
  return [
    { title: "BOSS deals", items: (tools?.ownDeals ?? ownDealSamples).filter(deal => deal.active) },
    { title: "Vendor catalog", items: visibleVendorOffers(tools?.vendors ?? []) },
  ] as const;
}

type Collections = ReturnType<typeof collections>;

function findOffer(groups: Collections, id: string | null) {
  for (const group of groups) {
    const offer = group.items.find(item => item.id === id);
    if (offer) return { offer, source: group.title };
  }
}

export function validOffer(id: string, tools?: Inventory) {
  return !!findOffer(collections(tools), id);
}

const base = "/?view=discounts";
const browse = base + "&tab=deals";
const links = [
  { id: "home", label: "Home" }, { id: "deals", label: "Deals" }, { id: "near", label: "Near Me" },
  { id: "favorites", label: "Favorites" }, { id: "account", label: "Account" },
];
const art: Record<string, string> = {
  cox: "240 251 614 457",
  starbucks: "258 804 188 290",
  "taco-bell": "457 804 186 290",
  "burger-king": "654 804 185 290",
};

// Viewports reference the unmodified artwork, from the masthead to the five tab icons.
// Each control is a native link with an independent target and accessible name.
function Artwork({ crop }: { crop: string }) {
  return <svg viewBox={crop} aria-hidden="true" focusable="false">
    <image href="/assets/boss-bucks-discounts.jpeg" width="1122" height="1402" />
  </svg>;
}

function Navigation({ tab }: { tab: string }) {
  return <nav aria-label="Discounts" className="deal-nav deal-art">
    <Artwork crop="252 1215 590 86" />
    {links.map(link => <a key={link.id} href={base + "&tab=" + link.id}
      aria-label={link.label} aria-current={tab === link.id ? "page" : undefined} />)}
  </nav>;
}

function Home() {
  const [featured, ...local] = ownDealSamples;
  return <>
    <div className="deal-intro"><b>BOSS deals</b><a href={browse}>View all deals ›</a></div>
    <a className="featured" href={browse + "&offer=" + featured.id}
      aria-label={`Featured deal, ${featured.name}, ${nearbyCity}, ${featured.saving}, unlimited use`}>
      <Artwork crop="240 250 614 461" />
    </a>
    <div className="deal-dots deal-art">
      <Artwork crop="240 711 614 38" />
      {[featured, ...local].map(o => <a key={o.id} href={browse + "&offer=" + o.id} aria-label={"View " + o.name} />)}
    </div>
    <div className="deal-heading deal-art">
      <Artwork crop="240 749 614 52" />
      <h2 className="deal-description">More Great Deals Near You</h2>
      <a href={browse} aria-label="See All" />
    </div>
    <div className="deal-grid deal-art">
      <Artwork crop="240 801 614 302" />
      {local.map(o => <a key={o.id} href={browse + "&offer=" + o.id}
        aria-label={`${o.name}, ${o.city}, ${o.saving}, unlimited use`} />)}
    </div>
    <a className="deal-cta" href={browse} aria-label="Browse deals">
      <Artwork crop="240 1103 614 112" />
    </a>
  </>;
}

function place(offer: CatalogOffer) {
  return offer.online ? "Online" : offer.city;
}

function Details({ offer, source, saved, back }: { offer: CatalogOffer; source: string; saved: boolean; back: string }) {
  const crop = "version" in offer && offer.version === 1 && Object.hasOwn(art, offer.id) && art[offer.id];
  return <div className="deal-page">
    <a href={back}>‹ Back to deals</a>
    <p className="eyebrow">{source}</p>
    <h2>{offer.name}</h2>
    {crop && <div className={offer.id === "cox" ? "" : "deal"}><Artwork crop={crop} /></div>}
    <strong>{offer.saving}</strong>
    <p>{offer.category} · {place(offer)}{crop ? " · Unlimited use" : ""}</p>
    <p>Preview only. This sample offer can’t be redeemed.</p>
    <form action={back + "&offer=" + encodeURIComponent(offer.id)} method="post">
      <input type="hidden" name="action" value="favorite" />
      <input type="hidden" name="offer" value={offer.id} />
      <button type="submit">{saved ? "Remove from favorites" : "Save to favorites"}</button>
    </form>
    <a href={base + "&tab=favorites"}>View favorites ›</a>
  </div>;
}

const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

function AccessNote({ grant }: { grant: DiscountGrant }) {
  return <div className="deal-access">
    <span><b>One year of access</b> with a Discounts purchase or $25+ in support.</span>
    <a href={base + "&tab=account"}>Expires <time dateTime={grant.expiry}>{formatDate.format(new Date(grant.expiry))}</time> ›</a>
  </div>;
}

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
    <a href="/?view=home">My BOSS ›</a>
    <form action="/" method="post"><button name="action" value="logout">Sign out</button></form>
  </div>;
}

function Menu() {
  return <div className="deal-page">
    <h2>Discounts menu</h2>
    <a href="/?view=home">My BOSS</a>
    {links.map(l => <a key={l.id} href={base + "&tab=" + l.id}>{l.label}</a>)}
    <a href={browse + "&mode=online"}>Online offers</a>
    <p>These sample deals are for preview only.</p>
  </div>;
}

type Filters = {
  tab: string;
  search: string;
  mode: string;
  category: string;
};

function listingLink({ tab, search, mode, category }: Filters) {
  const params = new URLSearchParams({ view: "discounts", tab });
  if (search) params.set("q", search);
  if (mode) params.set("mode", mode);
  if (category) params.set("category", category);
  return "/?" + params;
}

function Listings({ filters, favorites, groups }: {
  filters: Filters;
  favorites: string[];
  groups: Collections;
}) {
  const { tab, search, mode, category } = filters;
  const saved = tab === "favorites";
  const near = tab === "near";
  const matches = (o: CatalogOffer) =>
    (!saved || favorites.includes(o.id)) &&
    (!near || (!o.online && o.city.toLowerCase() === nearbyCity.toLowerCase())) &&
    (!mode || (mode === "online" ? o.online : !o.online)) &&
    (!category || o.category === category) &&
    [o.name, o.saving, place(o), o.category].join(" ").toLowerCase().includes(search.toLowerCase());
  const results = groups.map(group => ({ title: group.title, items: group.items.filter(matches) }));
  const empty = results.every(group => !group.items.length);
  return <div className="deal-page deal-listings">
    <h2>{saved ? "Favorites" : near ? "Near Me" : "Deals"}</h2>
    {near && <p>Preview location · {nearbyCity}</p>}
    <form method="get" action="/" role="search">
      <input type="hidden" name="view" value="discounts" />
      <input type="hidden" name="tab" value={tab} />
      {mode && <input type="hidden" name="mode" value={mode} />}
      {category && <input type="hidden" name="category" value={category} />}
      <input type="search" aria-label="Search discounts" placeholder="Find a deal" name="q" defaultValue={search} maxLength={80} />
      <button type="submit">Search</button>
    </form>
    {!near && <nav aria-label="Offer availability" className="deal-filter">
      {["", "local", "online"].map(m => <a key={m} aria-current={mode === m ? "true" : undefined}
        href={listingLink({ ...filters, mode: m, category: "" })}>{m === "" ? "All offers" : m === "online" ? "Online" : "In person"}</a>)}
    </nav>}
    {!near && <nav aria-label="Categories" className="deal-filter">
      {["", ...categories.filter(c => groups.some(group => group.items.some(o => o.category === c)))].map(c => <a key={c} aria-current={category === c ? "true" : undefined}
        href={listingLink({ ...filters, category: c })}>{c || "All categories"}</a>)}
    </nav>}
    {empty ? <>
      <p>{saved && !favorites.length ? "Save a deal to see it here." : "No deals match your search."}</p>
      <a href={browse}>Browse all deals ›</a>
    </> : <div className="deal-collections">
      {results.map(({ title, items }) => <section key={title} aria-label={title}>
        <h3><Icon name={title === "BOSS deals" ? "Boss Bucks Discounts" : "Registrations"} />
          {title}<span>{items.length}</span>
        </h3>
        {!items.length && <p>{saved ? "No favorites here yet." : "No matching deals here."}</p>}
        {items.map(o => <a className="deal-row" key={o.id} href={listingLink(filters) + "&offer=" + encodeURIComponent(o.id)}>
          <b>{o.name}</b>
          <strong>{o.saving}</strong>
          <span>{place(o)} · {o.category}</span>
        </a>)}
      </section>)}
    </div>}
    <p className="deal-preview">Preview only. Payments and redemption are off.</p>
  </div>;
}

export function Discounts({ grant, query, favorites, tools }: {
  grant: DiscountGrant;
  query: URLSearchParams;
  favorites: string[];
  tools?: Inventory;
}) {
  const groups = collections(tools);
  const detail = findOffer(groups, query.get("offer"));
  if (query.has("offer") && (!detail || query.getAll("offer").length !== 1)) return null;
  // The home artwork contains names and savings for the original four offers.
  // Switch to current listings if an admin changes any of them.
  const originalHome = groups[0].items.length === ownDealSamples.length &&
    ownDealSamples.every(sample => groups[0].items.some(o => o.id === sample.id && o.version === sample.version));
  const requested = query.get("tab");
  const tab = requested === "menu" ? "menu" : links.find(link => link.id === requested)?.id ?? "home";
  const filters = {
    tab: ["favorites", "near"].includes(tab) ? tab : "deals",
    search: (query.get("q") ?? "").trim().slice(0, 80),
    mode: tab === "near" ? "" : ["online", "local"].find(m => m === query.get("mode")) ?? "",
    category: tab === "near" ? "" : categories.find(c => c === query.get("category")) ?? "",
  };
  return <section aria-label="Boss Bucks Discounts" className="offers">
    <h1 className="deal-description">Boss Bucks Discounts</h1>
    <div className="offer-head deal-art">
      <Artwork crop="243 112 608 138" />
      <a href={base + "&tab=menu"} aria-label="Discounts menu" />
      <a href={base} aria-label="Boss Bucks Discounts home" />
      <a href={browse} aria-label="Search deals" />
    </div>
    <AccessNote grant={grant} />
    {detail ? <Details {...detail} saved={favorites.includes(detail.offer.id)} back={listingLink(filters)} /> :
      tab === "home" && originalHome ? <Home /> : tab === "menu" ? <Menu /> :
      tab === "account" ? <Account grant={grant} /> :
      <Listings filters={filters} groups={groups} favorites={favorites} />}
    <Navigation tab={detail ? filters.tab : tab} />
  </section>;
}
