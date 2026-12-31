import type { Office } from "../../lib/back-office/access";
import type { Context } from "../../lib/back-office/model";
import {
  familyFundraisers, fundraiserPage, staffPreview, type FundraiserPage,
} from "../../lib/back-office/fundraiser-pages";
import { href, Money, PageText as Text } from "./common";
import { SponsorList } from "./sponsors";
import { Header } from "./shell";

type Campaign = Extract<FundraiserPage, { kind: "campaign" }>;
type Card = Extract<FundraiserPage, { kind: "team" }>["cards"][number];

function Deadline({ item }: { item: Pick<Card, "status" | "start" | "end"> }) {
  const upcoming = item.status === "Upcoming";
  const day = upcoming ? item.start : item.end;
  return <div className="fr-date">
    <span className="badge">{item.status}</span>
    <span>{upcoming ? "Starts" : item.status === "Ended" ? "End date" : "Ends"} <time dateTime={day}>{day}</time></span>
  </div>;
}

function Cover({ data, preview }: { data: FundraiserPage; preview: boolean }) {
  const Title = preview ? "h2" : "h1";
  const goal = data.settings.goalCents;
  const percent = (data.raisedCents / goal).toLocaleString("en-US", { style: "percent", maximumFractionDigits: 1 });
  const scope = data.kind === "team" ? data.family ? "Your family · Active fundraisers" : "Active fundraisers"
    : data.kind === "campaign" ? "Campaign" : "Participant";
  return <section className="fr-cover">
    <div className="fr-intro">
      <p className="eyebrow">{data.kind === "team" ? "Team fundraising" :
        data.kind === "campaign" ? "Team fundraiser" : <Text value={data.campaign} />}</p>
      <Title><Text value={data.name} /></Title>
      {data.kind === "participant" && <a className="fr-team" href={data.teamLink}><Text value={data.team} /></a>}
      {data.kind !== "team" && <Deadline item={data} />}
    </div>
    <div className="fr-progress">
      <div className="fr-figures">
        <div>Gross receipts<strong><Money cents={data.raisedCents} /></strong></div>
        <div>Refunds<strong><Money cents={data.refundCents} /></strong></div>
        <div>{data.kind === "team" ? "Team" : "Campaign"} goal<strong><Money cents={goal} /></strong></div>
      </div>
      <progress aria-label={scope + " gross receipts toward goal"} value={Math.min(data.raisedCents, goal)} max={goal} />
      <div className="fr-caption"><span>{scope}</span><strong>{percent} of goal</strong></div>
    </div>
  </section>;
}

function Standings({ data, label }: { data: Campaign["participants"]; label: string }) {
  return <section className="panel">
    <h3>{label}</h3>
    {data.length ? <ol className="fr-ranking" aria-label={label}>
      {data.map(({ name, link, team, raisedCents, refundCents }, i) =>
        <li key={i}>
          <span className="fr-rank" aria-hidden="true">{i + 1}</span>
          <div>
            {link ? <a href={link}><strong><Text value={name} /></strong></a> : <strong><Text value={name} /></strong>}
            {team && <small><Text value={team} /></small>}
          </div>
          <div className="fr-score">
            <strong><Money cents={raisedCents} /></strong>
            {refundCents > 0 && <small>Refunds <Money cents={refundCents} /></small>}
          </div>
        </li>)}
    </ol> : <p className="muted">No entries yet.</p>}
  </section>;
}

function Rankings({ data }: { data: Campaign }) {
  return <section className="stack">
    <h2>Campaign leaderboard</h2>
    <p className="muted">Ranked by gross receipts. Refunds appear separately.</p>
    <div className="fr-columns">
      <Standings label="By participant" data={data.participants} />
      <Standings label="By team" data={data.teams} />
    </div>
  </section>;
}

function Cards({ rows, participant }: { rows: Card[]; participant: boolean }) {
  return <div className="fr-cards">
    {rows.map((row, i) => <article className="panel stack" key={i}>
      <h3><Text value={row.title} /></h3>
      <Deadline item={row} />
      <div className="fr-row">
        <div>Gross receipts<strong><Money cents={row.raisedCents} /></strong></div>
        <div>Refunds<strong><Money cents={row.refundCents} /></strong></div>
      </div>
      {row.link ? <a className="btn secondary" href={row.link}>{participant ? "View participant" : "View fundraiser"}</a>
        : <details>
          <summary>{participant ? "Participant details" : "Campaign dates"}</summary>
          <p><time dateTime={row.start}>{row.start}</time> to <time dateTime={row.end}>{row.end}</time></p>
          <p className="muted">Shared pages are available while the fundraiser is active.</p>
        </details>}
    </article>)}
  </div>;
}

function Fundraiser({ data, preview = false }: { data: FundraiserPage; preview?: boolean }) {
  return <div className="fundraiser stack">
    <Cover data={data} preview={preview} />
    <section className="fr-about">
      <h2>{data.kind === "team" ? "About the team" : "Why we’re fundraising"}</h2>
      <p><Text value={data.settings.story} /></p>
      {data.kind === "participant" && data.campaignLink && <a href={data.campaignLink}>View campaign leaderboard</a>}
    </section>
    {data.kind !== "team" && data.sponsors.length > 0 && <section className="stack">
      <h2>Thank you to our sponsors</h2>
      <SponsorList entries={data.sponsors} />
    </section>}
    {data.kind === "campaign" && <Rankings data={data} />}
    {data.kind === "team" && <section className="stack">
      <h2>{data.family ? "Your family’s fundraisers" : "Team fundraisers"}</h2>
      {data.cards.length ? <Cards rows={data.cards} participant={data.family} /> :
        <p className="muted">No fundraisers to show for this team.</p>}
    </section>}
    <div className="fr-columns">
      <section className="panel stack">
        <h2>Featured deals</h2>
        {data.settings.deals.length ? <ul className="fr-deals">
          {data.settings.deals.map((deal, i) => <li key={i}><span><Text value={deal} /></span></li>)}
        </ul> : <p className="muted">No deals listed yet.</p>}
      </section>
      {data.kind !== "team" && <section className="panel stack">
        <h2>Challenges &amp; prizes</h2>
        {data.challenges.length ? data.challenges.map((entry, i) => <div className="fr-challenge" key={i}>
          <span className="badge">{entry.status === "open" ? "Open" : "Closed"}</span>
          <div><strong><Text value={entry.title} /></strong><p>Prize · <Text value={entry.prize} /></p></div>
        </div>) : <p className="muted">No challenges to show.</p>}
      </section>}
    </div>
  </div>;
}

export function sharedFundraiser(office: Office, path: string, wallet = false) {
  const data = fundraiserPage(office, path);
  if (!data) return null;
  const { ctx } = office;
  return <div className="account fr-page">
    <a className="skip" href="#content">Skip to content</a>
    <Header name={ctx.actor.name} csrf={ctx.csrf} />
    <main id="content">
      {ctx.role === "parent" && <a className="back" href={href(ctx, "fundraisers")}>‹ Family fundraisers</a>}
      <Fundraiser data={data} />
      {wallet && <nav className="actions" aria-label="Boss Bucks">
        <a className="btn" href="/wallet#deals">Browse my member deals</a>
        <a className="btn secondary" href="/wallet#history">My wallet activity</a>
      </nav>}
      <footer>Private preview · Sample records only. Payments are off.</footer>
    </main>
  </div>;
}

export function previewFundraiser(ctx: Context) {
  const data = staffPreview(ctx);
  return data && <Fundraiser data={data} preview />;
}

export function FamilyFundraisers({ ctx }: { ctx: Context }) {
  if (ctx.role !== "parent" || ctx.actor.minor) return null;
  const rows = familyFundraisers(ctx);
  return <div className="fundraiser stack">
    {rows.length ? Array.from(new Set(rows.map(row => row.teamLink)), link => {
      const team = rows.filter(row => row.teamLink === link);
      return <section className="stack" key={link}>
        <div className="actions">
          <h2><Text value={team[0].team} /></h2>
          <a href={link}>View team page</a>
        </div>
        <Cards participant rows={team.map(row => ({ ...row, title: row.child + " · " + row.title }))} />
      </section>;
    }) : <p>No fundraiser records for your children yet.</p>}
  </div>;
}
