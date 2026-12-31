/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-head-element, @next/next/no-css-tags -- Independent PR document, outside the Next application. */
import type { Campaign as TrialCampaign } from "../../lib/trials/types";
import type { ReactNode } from "react";
import { campaignPages, labels, type Office } from "../../lib/back-office/access";
import { FamilyFundraisers, previewFundraiser, sharedFundraiser } from "./fundraiser-pages";
import { OrganizationSponsors, SponsorOffice } from "./sponsors";
import { GroupOffice } from "./groups";
import { directory } from "../../lib/back-office/fixtures";
import type { Context, Page } from "../../lib/back-office/model";
import { activeDiscount } from "../../lib/portal/bucks";
import { portalPreviewTime } from "../../lib/portal/fixtures";
import { BooksView } from "./books";
import { AgreementsView } from "./agreements";
import { CampaignView } from "./campaign";
import { href } from "./common";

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

export function Login({ failed, returnTo, trial }: { failed?: boolean; returnTo?: string; trial?: TrialCampaign }) {
  return <div className="entry"><header><Brand /></header>
    <main><section><p className="eyebrow">Private preview</p><h1>My <em>BOSS</em></h1>
      {trial && <div className="trial-intro">
        <h2>{trial.city} · Boss Bucks Discounts</h2>
        <p>Use your existing BOSS account. Your city campaign sets your trial length.</p>
        <p>Start your free {trial.days}-day trial. Cancel at any time. No card required.</p>
      </div>}
      <form method="post" action="/" className="stack">
        {returnTo && <input type="hidden" name="returnTo" value={returnTo}/>}
        <label>Test account<input type="text" name="account" autoComplete="username" required /></label>
        <label>Access code<input type="password" name="passcode" autoComplete="current-password" required /></label>
        {failed && <strong role="alert">Check your test account and access code.</strong>}
        <button className="primary" name="action" value="login">Sign in <span>›</span></button>
        <p>Use sample data only. Payments are off.</p>
      </form>
    </section></main>
  </div>;
}

const roles = {
  coordinator: "Fundraising coordinator", coach: "Coach", "team-admin": "Team administrator",
  parent: "Family Hub", "org-admin": "Organization administrator", "school-admin": "School administrator",
  "platform-admin": "Platform administrator",
};

const paths: Record<Page, string> = {
  sponsors: "M12 2l3.1 6.3 7 1-5.1 5 1.2 7L12 18l-6.2 3.3 1.2-7-5.1-5 7-1z",
  groups: "M2 5h8l2 3h10v12H2zM12 11v6m-3-3h6",
  preview: "M3 4h18v16H3zM3 9h18M7 13h10m-10 3h6",
  fundraisers: "M3 21V4m0 1q4-3 9 0t9 0v10q-5 3-9 0t-9 0",
  overview: "M3 9h5l11-5v16L8 15H3zM8 9v6m-3 0 2 6h4l-2-6M22 10v4",
  roster: "M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21v-2a7 6 0 0 1 14 0v2M16 4a3 3 0 0 1 0 6m1 4a6 5 0 0 1 5 5v2",
  challenges: "M6 3h12v5a6 6 0 0 1-12 0ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 14v6m-5 1h10",
  share: "M10 14 21 3m-9 0h9v9M8 5H3v16h16v-5",
  payouts: "M3 5h18v14H3zM3 10h18M7 15h4",
  books: "M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14",
  family: "M4 7V5l13-2v4M3 7h18v13H3zM21 11h-6v5h6",
  discounts: "M2 13 13 2h8v8L10 21ZM15.5 7.5a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  school: "M2 10l10-7 10 7M4 10v11h16V10M10 21v-7h4v7",
  organization: "M3 7h18v14H3zM9 7V3h6v4M3 12h18M10 12v2h4v-2",
  settlement: "M3 8h18L12 2ZM5 11v7m7-7v7m7-7v7M2 21h20",
  platform: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
};

export function Header({ name, csrf }: { name: string; csrf: string }) {
  return <header><Brand/><span>{name}</span>
    <form method="post" action="/">
      <input type="hidden" name="csrf" value={csrf}/>
      <button className="logout" name="action" value="logout">Sign out</button>
    </form>
  </header>;
}

export function Account({ name, csrf }: { name: string; csrf: string }) {
  return <div className="account"><Header name={name} csrf={csrf} />
    <main><h1>My BOSS</h1><p>Signed in as {name}.</p></main></div>;
}

function Switcher({ ctx, campaigns }: Office) {
  const team = ctx.page === "books";
  if (!team && !campaignPages.includes(ctx.page)) return null;
  const options = team ? ctx.teams : campaigns;
  if (options.length < 2) return null;
  const selected = team ? ctx.teamId : ctx.campaign.id;
  return <form className="switch" method="get">
    <input type="hidden" name="page" value={ctx.page}/>
    <label>{team ? "Team" : "Fundraiser"}
      <select defaultValue={selected} name={team ? "team" : "campaign"}>
        {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </label>
    <button className="btn secondary">View</button>
  </form>;
}

function Staff({ ctx }: { ctx: Context }) {
  return ctx.actor.staff.filter(s => s.role === ctx.role).map(s =>
    <section className="panel stack" key={s.scopeId}>
      <h2>{s.name}</h2>
      {s.teams.map(t => <p key={t.id}>{t.name}</p>)}
      {s.tools.map(tool => <p key={tool}>{tool}</p>)}
      {s.role === "org-admin" && <OrganizationSponsors ctx={ctx} organizationId={s.scopeId} />}
    </section>);
}

async function content(ctx: Context) {
  switch (ctx.page) {
    case "fundraisers": return <FamilyFundraisers ctx={ctx}/>;
    case "sponsors": return <SponsorOffice ctx={ctx}/>;
    case "groups": return <GroupOffice ctx={ctx}/>;
    case "preview": return previewFundraiser(ctx);
    case "family": case "books": case "settlement": return <BooksView ctx={ctx}/>;
    case "payouts": return <AgreementsView ctx={ctx}/>;
    case "organization": case "school": case "platform": return <Staff ctx={ctx}/>;
    case "discounts": {
      const grant = activeDiscount(ctx.actor.personId, directory.grants, portalPreviewTime);
      return grant && <section className="panel stack">
        <h2>Discount membership</h2>
        <p>Active through {new Date(Date.parse(grant.expiry) - 1).toLocaleDateString("en-US", {timeZone: "UTC"})}</p>
        <p className="muted">Your membership gives you access to deals. Find your Boss Bucks balance in My Funds.</p>
      </section>;
    }
    default: return CampaignView({ ctx });
  }
}

export async function screen(office: Office, alert?: string, choice?: string | null, boards = false, wallet = false) {
  const { ctx, pages } = office;
  const isCampaign = campaignPages.includes(ctx.page);
  return <div className="shell">
    <a className="skip" href="#content">Skip to content</a>
    <Header name={ctx.actor.name} csrf={ctx.csrf}/>
    <nav className="rail" aria-label={roles[ctx.role]}>
      {pages.map(page => <a key={page} href={href(ctx, page)}
        aria-current={page === ctx.page ? "page" : undefined}>
        <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[page]}/></svg>
        {labels[page]}
      </a>)}
    </nav>
    <main id="content">
      <div className="page-title">
        <div><p className="eyebrow">{roles[ctx.role]}{isCampaign && " · " + labels[ctx.page]}</p>
          <h1>{isCampaign ? ctx.campaign.name : labels[ctx.page]}</h1>
        </div>
        <Switcher {...office}/>
      </div>
      {alert && <p role="alert">{alert}</p>}
      {choice && <section className="panel actions">
        <span>You support <strong>{choice}</strong></span>
        <a className="btn secondary" href="/membership">My Boss Bucks Discounts</a>
        {wallet && <a className="btn" href="/wallet">Open wallet</a>}
      </section>}
      {boards && (ctx.role === "coordinator" || ctx.role === "platform-admin") &&
        <a className="btn secondary" href="/missions">Individual missions trips</a>}
      {ctx.role === "platform-admin" && <a className="btn" href="/trial-admin">Manage Boss Bucks trials</a>}
      {await content(ctx)}
      <footer>Private preview · Sample records only · BOSS is not live or processing funds.</footer>
    </main>
  </div>;
}

export const sharedScreen = sharedFundraiser;

export function handoff(ctx: Context, engageOrigin?: string) {
  const destination = "/app/messages?" + new URLSearchParams({q: ctx.campaign.name});
  return <div className="account"><Header name={ctx.actor.name} csrf={ctx.csrf}/><main>
    <p className="eyebrow">{ctx.campaign.name}</p><h1>Boss Engage</h1>
    <section className="panel stack">
      <h2>Campaign messages</h2>
      <p>Find this fundraiser in Messages using <strong>{ctx.campaign.name}</strong>.</p>
      {engageOrigin ? <a className="btn" href={engageOrigin + destination}>Open Boss Engage messages</a> :
        <p className="muted">Boss Engage is disconnected in this preview. No messages have been sent.</p>}
      <a href={href(ctx, "share")}>Return to share tools</a>
    </section>
  </main></div>;
}
