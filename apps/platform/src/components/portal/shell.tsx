/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-head-element, @next/next/no-css-tags -- Standalone server rendering has no Next router or document. */
import type { ReactNode } from "react";
import { type PortalAccess, type PortalRsvp, type PortalSection, teamDashboard } from "../../lib/portal/access";
import { activeDiscount } from "../../lib/portal/bucks";
import { portalFixtures as directory, portalPreviewTime } from "../../lib/portal/fixtures";
import type { Book } from "../../lib/portal/registrations";
import { Avatar, Icon, Sport } from "./art";
import { Discounts } from "./discounts";
import { Funds } from "./funds";
import { Registrations } from "./registrations";
import { Staff, Team } from "./team";

type Screen = { access: PortalAccess; query: URLSearchParams; book: Book; responses: PortalRsvp[]; favorites: string[] };
const routes = {
  "My BOSS": "home", "Family Hub": "family", "My Teams": "teams", Kids: "kids",
  "Boss Bucks Discounts": "discounts", "My Funds": "funds", Fundraising: "fundraising",
} satisfies Record<PortalSection, string>;

function links(access: PortalAccess) {
  const items: { label: string; icon: Parameters<typeof Icon>[0]["name"]; view: string }[] =
    access.sections.map(label => ({ label, icon: label, view: routes[label] }));
  if (access.kids.length || access.teams.some(t => t.actions.includes("registration"))) {
    items.splice(Math.min(items.length, 4), 0, { label: "Registrations", icon: "Registrations", view: "registrations" });
  }
  if (access.staff.length) items.push({ label: "Staff dashboard", icon: "Staff", view: "staff" });
  return items;
}

function Brand() {
  return <a className="mark" href="/" aria-label="The Boss home">
    {/* eslint-disable-next-line @next/next/no-img-element -- use the exact owner-supplied PNG */}
    <img width="1254" height="1254" src="/brand/boss-plus-approved.png" alt="" />
    THE BOSS
  </a>;
}

export function Document({ children }: { children: ReactNode }) {
  return <html lang="en"><head>
    <meta charSet="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex, nofollow, noarchive" /><title>BOSS | Private preview</title>
    <link rel="icon" href="/brand/boss-plus-approved.png" />
    <link rel="stylesheet" href="/portal.css" />
  </head><body>{children}</body></html>;
}

export function Login({ failed }: { failed?: boolean }) {
  return <div className="entry"><header><Brand /></header>
    <main><section><p className="eyebrow">Private preview</p><h1>My <em>BOSS</em></h1>
      <form method="post" action="/" className="stack">
        <label>Test account<input type="text" name="account" autoComplete="username" required /></label>
        <label>Access code<input type="password" name="passcode" autoComplete="current-password" required /></label>
        {failed && <strong role="alert">Check your test account and access code.</strong>}
        <button className="primary" name="action" value="login">Sign in <span>›</span></button>
        <p>Use sample data only. Payments are off.</p>
      </form>
    </section></main>
  </div>;
}

const dateOptions = { timeZone: "America/Chicago" };
const day = new Intl.DateTimeFormat("en-US", { ...dateOptions, weekday: "short" });
const date = new Intl.DateTimeFormat("en-US", { ...dateOptions, month: "short", day: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { ...dateOptions, hour: "numeric", minute: "2-digit", timeZoneName: "short" });

function EventList({ access, kidId }: { access: PortalAccess; kidId?: string }) {
  const events = access.teams.flatMap(team => {
    const kids = access.kids.filter(k => k.teamIds.includes(team.id));
    if (kidId && !kids.some(k => k.id === kidId)) return [];
    const data = teamDashboard(directory, access.personId, team.id, new Date(portalPreviewTime));
    return (data?.schedule ?? []).filter(e => e.starts >= portalPreviewTime).map(event =>
      ({ ...event, team, players: kids.map(k => k.name.split(" ")[0]).join(", ") }));
  }).sort((a, b) => a.starts.localeCompare(b.starts));
  return <section className="panel agenda">
    <h2>Upcoming</h2>
    {events.map(e => {
      const start = new Date(e.starts);
      return <a className="row" key={e.id} href={"/?view=teams&team=" + e.team.id + "&tab=Schedule"}>
        <time dateTime={e.starts}><b>{day.format(start)}</b>{date.format(start)}</time>
        <span className="ball"><Sport team={e.team.id} /></span>
        <div><strong>{e.title}</strong><div className="muted">{e.players && e.players + " · "}{e.team.name}</div>
          <div className="muted">{time.format(start)} · {e.location}</div></div>
        <span className="chevron">›</span>
      </a>;
    })}
    {!events.length && <p>No upcoming events.</p>}
  </section>;
}

function KidLinks({ access, view, current }: { access: PortalAccess; view: string; current?: string }) {
  return <nav className="players" aria-label="Children">
    {access.kids.map(k => <a key={k.id} href={current === k.id && view === "family" ? "/?view=family" :
      "/?view=" + view + "&kid=" + k.id} aria-current={current === k.id ? "page" : undefined}>
      <Avatar id={k.id} />{k.name.split(" ")[0]}</a>)}
  </nav>;
}

function Family({ access, query }: Screen) {
  const profiles = query.get("view") === "kids";
  const selected = query.get("kid") ?? (profiles ? access.kids.at(0)?.id : undefined);
  const kid = access.kids.find(k => k.id === selected);
  if (selected !== undefined && !kid) return null;
  const spouseId = directory.households.flatMap(h => h.servingSpouses).find(l => l.personId === access.personId)?.spouseId;
  const spouse = directory.people.find(p => p.id === spouseId && p.active && !p.minor);
  return <>
    <h1>{profiles ? "Kids" : "Family Hub"}</h1>
    {access.kids.length > 0 && <KidLinks access={access} current={selected} view={profiles ? "kids" : "family"} />}
    {spouse && <section className="panel"><h2>Serving spouse</h2><p>{spouse.name}</p></section>}
    <div className="split">
      <EventList access={access} kidId={selected} />
      {access.kids.length > 0 && <section className="panel">
        <h2>{kid ? kid.name : "Kids"}</h2>
        {profiles && kid ? access.teams.filter(t => kid.teamIds.includes(t.id)).map(t =>
          <a className="row" key={t.id} href={"/?view=registrations&team=" + t.id + "&kid=" + kid.id}>
            <div><strong>{t.name}</strong><p className="muted">Registration and documents</p></div>
            <span className="chevron">›</span>
          </a>) : access.kids.filter(k => !selected || k.id === selected).map(k =>
          <a className="row" href={"/?view=kids&kid=" + k.id} key={k.id}>
            <Avatar id={k.id} /><div><strong>{k.name}</strong>
              <p className="muted">{access.teams.filter(t => k.teamIds.includes(t.id)).map(t => t.name).join(" · ")}</p>
            </div><span className="chevron">›</span>
          </a>)}
      </section>}
    </div>
  </>;
}

function Home({ access }: Screen) {
  const available = links(access).filter(link => link.view !== "home");
  const shortcuts = available.length > 4
    ? available.filter(link => ["family", "teams", "registrations", "funds"].includes(link.view))
    : available;
  return <>
    <p className="eyebrow">{access.name}</p><h1>My BOSS</h1>
    {shortcuts.length ? <nav aria-label="Overview" className="overview">{shortcuts.map(item =>
      <a key={item.view} href={"/?view=" + item.view}><Icon name={item.icon} />{item.label}</a>)}</nav> :
      <section className="panel"><h2>My account</h2><p>You’re signed in as {access.name}.</p>
        <p className="muted">You have no updates today.</p></section>}
    {!!access.teams.length && <div className="split"><EventList access={access} />
      <section className="panel"><h2>Teams</h2>
        {access.teams.map(t => <a className="row" key={t.id} href={"/?view=teams&team=" + t.id}>
          <span className="ball"><Sport team={t.id} /></span>
          <div><strong>{t.name}</strong><p className="muted">{access.kids.filter(k => k.teamIds.includes(t.id))
            .map(k => k.name).join(", ") || (t.role === "coach" ? "Coach" : "Team admin")}</p></div>
          <span className="chevron">›</span>
        </a>)}
      </section></div>}
  </>;
}

function content(view: string, props: Screen) {
  const { access, book, query, responses, favorites } = props;
  switch (view) {
    case "home": return Home(props);
    case "family": case "kids": return Family(props);
    case "teams": return Team({ access, directory, query, responses, ledger: book.ledger });
    case "staff": return Staff({ access, query });
    case "registrations": return Registrations(props);
    case "funds": case "fundraising": return Funds({ access, query, ledger: book.ledger });
    case "discounts": {
      const grant = activeDiscount(access.personId, directory.grants, portalPreviewTime);
      return grant && Discounts({ grant, query, favorites });
    }
    default: return null;
  }
}

export function portalScreen(props: Screen) {
  const { access, query } = props;
  const items = links(access);
  const view = query.get("view") ?? items[0]?.view;
  if (!items.some(link => link.view === view) || [...query.keys()].some(key => query.getAll(key).length > 1)) return null;
  const screen = content(view, props);
  if (!screen) return null;
  return <div className="shell">
    <a href="#content" className="skip">Skip to content</a>
    <header><Brand /><span>{access.name}</span>
      <form method="post" action="/"><button className="logout" name="action" value="logout">Sign out</button></form>
    </header>
    <nav aria-label="Portal" className="rail">
      {items.map(({ label, view: key, icon }, i) =>
        <a key={key} className={i >= 3 ? "extra" : undefined} href={"/?view=" + key} aria-current={view === key ? "page" : undefined}>
          <Icon name={icon} />{label}</a>)}
      {items.length > 3 && <details className="more">
        <summary><svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="4" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="20" cy="12" r="2" />
        </svg>More</summary>
        <div>{items.slice(3).map(({ label, view: key, icon }) =>
          <a key={key} href={"/?view=" + key} aria-current={view === key ? "page" : undefined}>
            <Icon name={icon} />{label}</a>)}</div>
      </details>}
    </nav>
    <main id="content" className={view === "discounts" ? "dealsPage" : ""}>
      {screen}
      <footer>Private preview · Sample data only{!access.minor && " · Payments are off"}</footer>
    </main>
  </div>;
}
