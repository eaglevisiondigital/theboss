/* eslint-disable @next/next/no-html-link-for-pages -- Standalone portal forms and links have no Next router. */
import {
  canManageTeam, teamDashboard, type PortalAccess, type PortalDirectory, type PortalRsvp,
} from "../../lib/portal/access";
import { merchantDesign, teamFunds, type BucksLedger } from "../../lib/portal/bucks";
import { portalFixtures, portalPreviewTime } from "../../lib/portal/fixtures";
import { categories, nearbyCity, vendorOffers, type OwnDeal } from "../../lib/portal/catalog";
import { complianceOptions, initialTools, pilotOptions, scorebook, sources, type TeamTools } from "../../lib/portal/team-tools";
import { Icon, Sport } from "./art";

type TeamProps = {
  access: PortalAccess;
  directory: PortalDirectory;
  query: URLSearchParams;
  responses: PortalRsvp[];
  ledger: BucksLedger;
  tools?: TeamTools;
};
type Dashboard = NonNullable<ReturnType<typeof teamDashboard>>;

const eventDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", timeZone: "America/Chicago",
});
const eventTime = new Intl.DateTimeFormat("en-US", {
  hour: "numeric", minute: "2-digit", timeZone: "America/Chicago", timeZoneName: "short",
});
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const choices = { attending: "Yes", not_attending: "No", maybe: "Maybe" } as const;

function teamLink(team: string, tab?: string) {
  return "/?" + new URLSearchParams({ view: "teams", team, ...(tab ? { tab } : {}) });
}

function EventRow({ event }: { event: Dashboard["schedule"][number] }) {
  const starts = new Date(event.starts);
  return <div className="row">
    <time dateTime={event.starts}>{eventDate.format(starts)}</time>
    <div><strong>{event.title}</strong>
      <div className="muted">{eventTime.format(starts)} · {event.location}</div>
    </div>
  </div>;
}

function NextEvent({ team }: { team: Dashboard }) {
  const event = team.nextEvent;
  return <section className="panel">
    <h2>Next event</h2>
    {event ? <EventRow event={event} /> : <p>No upcoming events.</p>}
    {event && team.rsvp?.map(subject => <form key={subject.id} method="post">
      <input type="hidden" name="action" value="rsvp" />
      <input type="hidden" name="teamId" value={team.id} />
      <input type="hidden" name="eventId" value={event.id} />
      <input type="hidden" name="subjectId" value={subject.id} />
      <p><strong>RSVP for {subject.name}</strong></p>
      <div className="tabs" role="group" aria-label={`RSVP for ${subject.name}`}>
        {Object.entries(choices).map(([status, label]) => <button key={status} type="submit" name="status"
          value={status} aria-pressed={subject.status === status}
          className={subject.status === status ? "primary" : "secondary"}>{label}</button>)}
      </div>
      {subject.status && <p className="muted" role="status">You chose {choices[subject.status]}.</p>}
    </form>)}
  </section>;
}

function Updates({ title, posts }: { title: string; posts: string[] }) {
  return <section className="panel"><h2>{title}</h2>
    {posts.length ? posts.map((post, index) => <p key={index}>{post}</p>) : <p>No updates yet.</p>}
  </section>;
}

function Target({ team, action }: { team?: string; action: string }) {
  return <>
    <input type="hidden" name="action" value={"tool-" + action} />
    {team && <input type="hidden" name="teamId" value={team} />}
  </>;
}

function Roster({ team, directory, tools }: { team: Dashboard; directory: PortalDirectory; tools: TeamTools }) {
  const record = directory.teams.find(row => row.id === team.id)!;
  const guardians = directory.households.flatMap(h => h.guardians)
    .filter(link => record.roster.some(player => player.kidId === link.kidId));
  const parents = directory.people.filter(p => p.active && !p.minor && p.tags.includes("parent") &&
    guardians.some(g => g.personId === p.id));
  const coaches = directory.people.filter(p => p.active && !p.minor &&
    record.staff.some(s => s.role === "coach" && s.personId === p.id));
  const assistant = tools.reviews.find(review => review.teamId === team.id)?.assistant;
  const contacts = record.contactRoles.includes(team.role);
  return <div className="split">
    <section className="panel">
      <h2>Players</h2>
      {team.roster?.length ? team.roster.map(player => <div className="row" key={player.number + player.name}>
        <strong>#{player.number} {player.name}</strong>
        {player.contact && <span className="muted">{player.contact}</span>}
      </div>) : <p>No players yet.</p>}
    </section>
    <section className="panel">
      <h2>Parents</h2>
      {parents.map(p => <div className="row" key={p.id}>
        <strong>{p.name}</strong>{contacts && <span className="muted">{p.id}@example.invalid</span>}
      </div>)}
      {!parents.length && <p>No parents linked.</p>}
      <h2 className="team-subtitle">Coaches</h2>
      {coaches.map(p => <div className="row" key={p.id}>
        <strong>{p.name}</strong>{contacts && <span className="muted">{p.id}@example.invalid</span>}
      </div>)}
      {assistant && <div className="row"><strong>{assistant}</strong><span className="muted">Assistant</span></div>}
      {!coaches.length && !assistant && <p>No coaches assigned.</p>}
    </section>
  </div>;
}

function Composer({ team, announcement = false }: { team: Dashboard; announcement?: boolean }) {
  return <form className="stack" method="post">
    <Target team={team.id} action={announcement ? "announce" : "message"} />
    <label>{announcement ? "New announcement" : "Message the team"}
      <textarea required rows={2} maxLength={600} name="message" />
      <small>Everyone on {team.name} can read this.</small>
    </label>
    <button className="primary">{announcement ? "Post announcement" : "Send message"}</button>
  </form>;
}

function Schedule({ team }: { team: Dashboard }) {
  return <div className="split">
    <section className="panel">
      <h2>Schedule</h2>
      {team.schedule.length ? team.schedule.map(event => <EventRow key={event.id} event={event} />) : <p>No events yet.</p>}
    </section>
    {team.role === "coach" && <section className="panel">
      <h2>Add an event</h2>
      <form className="stack" method="post">
        <Target team={team.id} action="event" />
        <label>Game, practice or team event<input name="title" maxLength={90} required /></label>
        <label>Starts in Central time<input type="datetime-local" name="starts" required /></label>
        <label>Location<input name="location" maxLength={100} required /></label>
        <button className="primary">Add event</button>
      </form>
    </section>}
  </div>;
}

function Stats({ access, tools, team }: { access: PortalAccess; tools: TeamTools; team: Dashboard }) {
  const stats = scorebook(access, tools, team.id);
  if (!stats) return null;
  const { columns, players, games } = stats;
  return <>
    <div className="split">
      <section className="panel team-record">
        <h2>Season totals</h2>
        <div className="season-line">
          <div><strong>{stats.wins}</strong> Wins</div><div><strong>{stats.losses}</strong> Losses</div>
          <div><strong>{stats.draws}</strong> Ties</div>
        </div>
        <p>{stats.scored} scored · {stats.against} allowed</p>
        <a className="secondary" href={teamLink(team.id, "Boss Stats") + "&download=csv"}
          download={team.id + "-stats.csv"}>Export stats CSV</a>
      </section>
      <section className="panel">
        <h2>Player stats</h2>
        {players.map(row => <div key={row.kidId} className="player-line">
          <strong>#{row.number} {row.name}</strong>
          <dl>{["Games", ...columns].map((label, i) => <div key={label}><dt>{label}</dt>
            <dd>{[row.played, row.score, row.second, row.third][i]}</dd></div>)}</dl>
        </div>)}
      </section>
    </div>
    <section className="panel">
      <h2>Scorebook</h2>
      {!games.length && <p>No game results yet.</p>}
      {games.map(game => <details key={game.played + game.opponent} className="team-game">
        <summary><time dateTime={game.played}>{game.played}</time> vs. {game.opponent}
          <strong>{game.scored} : {game.against}</strong></summary>
        {game.lines.map(l => <div className="row" key={l.kidId}>
          <b>{players.find(p => p.kidId === l.kidId)?.name}</b>
          <small>{columns.map((col, i) => [l.score, l.second, l.third][i] + " " + col.toLowerCase()).join(" · ")}</small>
        </div>)}
      </details>)}
    </section>
    {team.role === "coach" && <section className="panel">
      <h2>Record a game</h2>
      <form method="post" className="stack">
        <Target team={team.id} action="score" />
        <div className="game-fields">
          <label>Game date<input type="date" name="played" required /></label>
          <label>Opponent<input name="opponent" required maxLength={72} /></label>
          <label>Opponent score<input type="number" name="against" min={0} max={999} required /></label>
        </div>
        <p className="muted">Your team score comes from the player totals.</p>
        {players.map(row => <fieldset key={row.kidId}><legend>#{row.number} {row.name}</legend>
          <div className="game-fields">
            {columns.map((col, i) => <label key={col}>{col}
              <input type="number" name={["score", "second", "third"][i] + "-" + row.kidId}
                defaultValue="0" min={0} max={999} required />
            </label>)}
          </div>
        </fieldset>)}
        <button className="primary">Save game</button>
      </form>
    </section>}
  </>;
}

function DriveProgress({ drives, edit = false }: { drives: TeamTools["drives"]; edit?: boolean }) {
  return <div className="team-drives">
    {drives.map(drive => <div className="fund-child" key={drive.id}>
      <div className="row"><strong>{drive.name}</strong>
        <small>{drive.active ? Math.floor(drive.raisedCents * 100 / drive.goalCents) + "% funded" : "Paused"}</small>
      </div>
      <progress aria-label={drive.name} max={drive.goalCents} value={Math.min(drive.raisedCents, drive.goalCents)} />
      <div className="muted">{currency.format(drive.raisedCents / 100)} of {currency.format(drive.goalCents / 100)}</div>
      {edit && <form method="post">
        <Target action="drive-status" team={drive.teamId} />
        <input type="hidden" name="drive" value={drive.id} />
        <button type="submit" className="secondary" name="next" value={drive.active ? "pause" : "start"}>
          {drive.active ? "Pause fundraiser" : "Resume fundraiser"}
        </button>
      </form>}
    </div>)}
    {!drives.length && <p>No fundraisers yet.</p>}
  </div>;
}

const totalRaised = (drives: TeamTools["drives"]) =>
  currency.format(drives.reduce((sum, drive) => sum + drive.raisedCents, 0) / 100);

function TeamMoney({ team, tools, balance, transfers }: {
  team: Dashboard; tools: TeamTools; balance: number; transfers: number;
}) {
  const drives = tools.drives.filter(drive => drive.teamId === team.id);
  return <>
    <section className="panel">
      <h2>Team funds</h2>
      <div className="row"><span>Fundraising total</span><strong>{totalRaised(drives)}</strong></div>
      <div className="row"><span>Boss Bucks balance</span><strong>{currency.format(balance / 100)}</strong></div>
      <div className="row"><span>Registration transfers</span><strong>{transfers}</strong></div>
    </section>
    <div className="split">
      <section className="panel"><h2>Fundraisers</h2><DriveProgress drives={drives} edit={team.role === "coach"} /></section>
      {team.role === "coach" && <section className="panel">
        <h2>Start a fundraiser</h2>
        <form className="stack" method="post">
          <Target action="drive" team={team.id} />
          <label>Fundraiser name<input name="name" required maxLength={75} /></label>
          <label>Goal in dollars<input type="number" name="goal" required min="0.01" max="9999999.99" step="0.01" /></label>
          <button className="primary">Create fundraiser</button>
          <small>Only linked families can see this sample fundraiser. No money is collected.</small>
        </form>
      </section>}
    </div>
  </>;
}

export function Team({ access, directory, query, responses, ledger, tools = initialTools() }: TeamProps) {
  if (query.getAll("team").length > 1 || query.getAll("tab").length > 1) return null;
  const teamId = query.get("team") ?? access.teams[0]?.id;
  const team = teamDashboard(directory, access.personId, teamId, new Date(portalPreviewTime), responses);
  const requested = query.get("tab") ?? "Team home";
  const tab = team?.tabs.find(label => label === requested);
  if (!team || !tab) return null;
  const canRegister = canManageTeam(access, team.id, "registration")
    || access.kids.some(kid => kid.teamIds.includes(team.id));
  const funds = tab === "Team funds" ? teamFunds(access, ledger, team.id) : null;
  if (tab === "Team funds" && !funds) return null;
  return <>
    {team.role === "coach" && <a className="back" href="/?view=staff&scope=coach">‹ Coach dashboard</a>}
    <p className="eyebrow">My Teams</p>
    <h1>{team.name}</h1>
    {access.teams.length > 1 && <nav className="tabs" aria-label="Switch teams">
      {access.teams.map(item => <a key={item.id} href={teamLink(item.id)}
        aria-current={item.id === team.id ? "true" : undefined}>{item.name}</a>)}
    </nav>}
    <nav className="tabs team-tabs" aria-label={team.name}>
      {team.tabs.map(label => <a key={label} href={teamLink(team.id, label)}
        aria-current={tab === label ? "page" : undefined}>{label}</a>)}
      {canRegister && <a href={"/?" + new URLSearchParams({ view: "registrations", team: team.id })}>Registrations</a>}
    </nav>
    {tab === "Team home" && <>
      <div className="split">
        <NextEvent team={team} />
        <Updates title="Announcements" posts={team.announcements} />
      </div>
      <Updates title="Boss Engage" posts={team.feed} />
    </>}
    {tab === "Schedule" && <Schedule team={team} />}
    {tab === "Roster" && <Roster team={team} directory={directory} tools={tools} />}
    {tab === "Boss Engage" && <div className="split">
      <div className="team-channel">
        <section className="panel"><Composer team={team} /></section>
        <Updates title="Boss Engage" posts={team.feed} />
      </div>
      <div className="team-channel">
        {["coach", "team-admin"].includes(team.role) &&
          <section className="panel"><Composer team={team} announcement /></section>}
        <Updates title="Announcements" posts={team.announcements} />
      </div>
    </div>}
    {tab === "Boss Stats" && <Stats team={team} access={access} tools={tools} />}
    {funds && <TeamMoney team={team} tools={tools} balance={funds.balanceCents} transfers={funds.transferCount} />}
  </>;
}

type Scope = PortalAccess["staff"][number];
const staffTitles = {
  coach: "Coach dashboard", "school-admin": "School admin dashboard",
  "org-admin": "Organization admin", "platform-admin": "Platform admin",
} as const;

function TeamHeading({ team }: { team: Scope["teams"][number] }) {
  return <h2 className="staff-name"><span className="ball"><Sport team={team.id} /></span>{team.name}</h2>;
}

function CoachTools({ scope, access, tools }: { scope: Scope; access: PortalAccess; tools: TeamTools }) {
  return <div className="split">
    {scope.teams.map(team => {
      const link = access.teams.find(row => row.id === team.id && row.role === "coach");
      if (!link) return null;
      return <section className="panel" key={team.id}>
        <TeamHeading team={team} />
        <nav className="coach-actions" aria-label={team.name}>
          <a href={teamLink(team.id)}><Icon name="My BOSS" />Team home</a>
          <a href={teamLink(team.id, "Roster")}><Icon name="My Teams" />Roster</a>
          <a href={teamLink(team.id, "Schedule")}><Icon name="Family Hub" />Schedule an event</a>
          <a href={teamLink(team.id, "Boss Engage")}><Icon name="Staff" />Post to Engage</a>
          {link.tabs.includes("Boss Stats") &&
            <a href={teamLink(team.id, "Boss Stats")}><Icon name="Registrations" />Record stats</a>}
          {link.actions.includes("registration") &&
            <a href={"/?view=registrations&team=" + team.id}><Icon name="Registrations" />Registrations</a>}
        </nav>
        <h3>Fundraising</h3>
        <DriveProgress drives={tools.drives.filter(drive => drive.teamId === team.id)} />
        <a className="secondary" href={teamLink(team.id, "Team funds")}>Manage fundraisers</a>
      </section>;
    })}
  </div>;
}

function AdminTools({ scope, tools }: { scope: Scope; tools: TeamTools }) {
  const school = scope.role === "school-admin";
  const merchant = !school && merchantDesign(scope.scopeId);
  const teams = portalFixtures.teams.filter(t => scope.teams.some(link => link.id === t.id));
  const schools = portalFixtures.schools.filter(s => teams.some(team => team.schoolId === s.id));
  const drives = tools.drives.filter(drive => teams.some(team => team.id === drive.teamId));
  const reviewed = tools.reviews.filter(review => review.compliance === "Reviewed" &&
    teams.some(t => t.id === review.teamId)).length;
  return <>
    <section className="staff-summary">
      <div><h2>{school ? "School" : "Organization"} fundraising</h2>
        <strong>{totalRaised(drives)}</strong></div>
      <div>
        <p>{!school && schools.length + " schools · "}{teams.length} {teams.length === 1 ? "team" : "teams"}</p>
        <p>Compliance · {reviewed} of {teams.length} reviewed</p>
      </div>
    </section>
    {schools.length > 1 && <nav className="tabs" aria-label="Schools">
      {schools.map(s => <a key={s.id} href={"#school-" + s.id}>{s.name}</a>)}
    </nav>}
    <div className="admin-schools">
      {schools.map(s => <section id={"school-" + s.id} key={s.id} className="panel">
        <p className="eyebrow">{s.name}</p>
        {teams.filter(team => team.schoolId === s.id).map(team => {
          const review = tools.reviews.find(row => row.teamId === team.id)!;
          const coaches = portalFixtures.people.filter(p => p.active && !p.minor &&
            team.staff.some(member => member.role === "coach" && member.personId === p.id));
          return <article key={team.id}>
            <TeamHeading team={team} />
            <dl className="staff-list">
              <div><dt>Season</dt><dd>{review.season}</dd></div>
              <div><dt>Coaches</dt><dd>{[...coaches.map(p => p.name), review.assistant].filter(Boolean).join(", ") || "Unassigned"}</dd></div>
              <div><dt>Compliance</dt><dd>{review.compliance}</dd></div>
            </dl>
            <details className="staff-edit">
              <summary>Review team</summary>
              <form method="post" className="stack">
                <Target team={team.id} action="review" />
                <label>Season<input required maxLength={50} name="season" defaultValue={review.season} /></label>
                <label>Assistant coach<input name="assistant" defaultValue={review.assistant} maxLength={70} />
                  <small>A season assignment grants no account access.</small>
                </label>
                <label>Compliance<select name="compliance" defaultValue={review.compliance}>
                  {complianceOptions.map(status => <option key={status}>{status}</option>)}
                </select></label>
                <button className="primary">Save team review</button>
              </form>
            </details>
            <h3>Fundraising</h3>
            <DriveProgress drives={drives.filter(drive => drive.teamId === team.id)} />
            {school && <a className="secondary" href={"/?view=registrations&team=" + team.id}>Manage registrations</a>}
          </article>;
        })}
      </section>)}
    </div>
    {merchant && <section className="panel">
      <h2>Merchant account</h2>
      <p>{scope.name} would have its own merchant account under {merchant.partner}’s {merchant.gateway} partnership.
        Funds would settle directly to {scope.name}.</p>
      <p className="muted">Payments are off. No gateway is connected.</p>
      <h3 className="team-subtitle">Chargebacks</h3>
      <p>0 card disputes · $0.00 outstanding</p>
      <p className="muted">Card disputes would belong to {scope.name}. Internal Boss Bucks transfers have no card disputes.</p>
    </section>}
  </>;
}

function DealTarget({ deal }: { deal: OwnDeal }) {
  return <>
    <input type="hidden" name="dealId" value={deal.id} />
    <input type="hidden" name="version" value={deal.version} />
  </>;
}

function DealEditor({ deal }: { deal?: OwnDeal }) {
  return <details className="deal-editor">
    <summary className={deal ? "secondary" : "primary"} aria-label={deal ? "Edit " + deal.name : undefined}>
      {deal ? "Edit" : "New deal"}
    </summary>
    <form method="post" action={deal ? "#deal-" + deal.id : "#catalog"} className="stack">
      <Target action={deal ? "offer-edit" : "offer"} />
      {deal && <DealTarget deal={deal} />}
      <label>Merchant name<input name="name" defaultValue={deal?.name} required maxLength={60} /></label>
      <label>Savings<input name="saving" defaultValue={deal?.saving} required maxLength={120} /></label>
      <label>Category<select name="category" defaultValue={deal?.category}>
        {categories.map(category => <option key={category}>{category}</option>)}
      </select></label>
      <label>City for local deals<input name="city" defaultValue={deal?.city ?? nearbyCity} maxLength={60} />
        <small>Required for local deals. Other categories appear online.</small>
      </label>
      <button className="primary">{deal ? "Save changes" : "Create deal"}</button>
    </form>
  </details>;
}

function OwnDeals({ deals }: { deals: OwnDeal[] }) {
  return <section className="panel" id="own-deals" aria-labelledby="own-title">
    <h2 id="own-title"><Icon name="Boss Bucks Discounts" />BOSS deals</h2>
    <p className="muted">Merchant discounts stay in BOSS. Only active deals appear in the member preview.</p>
    <DealEditor />
    {deals.map(deal => <article id={"deal-" + deal.id} key={deal.id}>
      <div className="deal-title">
        <h3>{deal.name}</h3>
        <span className={deal.active ? "active" : "paused"}>{deal.active ? "Active" : "Paused"}</span>
      </div>
      <p>{deal.saving}</p>
      <small>{deal.category} · {deal.online ? "Online" : deal.city}</small>
      <div className="deal-actions">
        <DealEditor deal={deal} />
        <form method="post" action={"#deal-" + deal.id}>
          <Target action="offer-status" />
          <DealTarget deal={deal} />
          <button className="secondary" name="next" value={deal.active ? "pause" : "resume"}
            aria-label={(deal.active ? "Pause " : "Resume ") + deal.name}>
            {deal.active ? "Pause" : "Resume"}
          </button>
        </form>
      </div>
    </article>)}
  </section>;
}

function VendorCatalog({ vendors }: { vendors: TeamTools["vendors"] }) {
  return <section className="panel" id="vendors" aria-labelledby="vendor-title">
    <h2 id="vendor-title"><Icon name="Registrations" />Vendor catalog</h2>
    <p className="muted">Read-only samples. No vendors are connected. Source settings apply only to this catalog.</p>
    {vendors.map(vendor => <article key={vendor.category}>
      {vendorOffers.filter(offer => offer.category === vendor.category).map(offer => <div key={offer.id}>
        <h3>{offer.name}</h3>
        <p>{offer.saving}</p>
      </div>)}
      <details>
        <summary>{vendor.category} · {vendor.source}</summary>
        <form method="post" action="#vendors" className="stack">
          <Target action="vendor" />
          <input type="hidden" name="category" value={vendor.category} />
          <label>Planned source<select name="source" defaultValue={vendor.source}>
            {sources.map(source => <option key={source}>{source}</option>)}
          </select></label>
          <button className="primary">Save source</button>
        </form>
      </details>
    </article>)}
  </section>;
}

function PlatformTools({ tools }: { tools: TeamTools }) {
  return <>
    <nav aria-label="Platform tools" className="tabs">
      <a href="#pilots">Organizations and pilots</a>
      <a href="#vendors">Vendor configuration</a>
      <a href="#catalog">Discount catalog</a>
    </nav>
    <section id="catalog" aria-label="Boss Bucks Discounts">
      <p className="eyebrow">Boss Bucks Discounts</p>
      <p>Members get one year of access to both collections when they purchase Discounts or give $25 or more in support.</p>
      <div className="split">
        <OwnDeals deals={tools.ownDeals} />
        <VendorCatalog vendors={tools.vendors} />
      </div>
    </section>
    <section className="panel" id="pilots">
      <h2>Organizations and pilots</h2>
      {tools.organizations.map(org => <details className="staff-edit" key={org.id}>
        <summary>{org.name} · {org.pilot}</summary>
        <form method="post" action="#pilots" className="stack">
          <Target action="pilot" />
          <input type="hidden" name="orgId" value={org.id} />
          <label>Pilot status<select name="pilot" defaultValue={org.pilot}>
            {pilotOptions.map(option => <option key={option}>{option}</option>)}
          </select></label>
          <button className="primary">Update pilot</button>
        </form>
      </details>)}
      <details className="staff-edit">
        <summary>Add an organization</summary>
        <form method="post" action="#pilots" className="stack">
          <Target action="org" />
          <label>Organization name<input name="name" required maxLength={72} /></label>
          <button className="primary">Add organization</button>
        </form>
      </details>
    </section>
  </>;
}

export function Staff({ access, query, tools = initialTools() }: Pick<TeamProps, "access" | "query" | "tools">) {
  if (access.minor || query.getAll("scope").length > 1 || query.getAll("id").length > 1) return null;
  const role = query.get("scope") ?? access.staff[0]?.role;
  const id = query.get("id");
  const scope = access.staff.find(item => item.role === role && (id === null || item.scopeId === id));
  if (!scope) return null;
  return <div className="staff-workspace">
    <div className="staff-top"><a href="/?view=home" className="back">‹ My BOSS</a>
      <span><Icon name="Staff" /> Staff</span></div>
    <p className="eyebrow">{scope.name}</p>
    <h1>{staffTitles[scope.role]}</h1>
    {access.staff.length > 1 && <nav className="tabs" aria-label="Staff dashboards">
      {access.staff.map(item => <a key={item.role + item.scopeId}
        href={"/?" + new URLSearchParams({ view: "staff", scope: item.role, id: item.scopeId })}
        aria-current={item === scope ? "page" : undefined}>{item.name} · {staffTitles[item.role]}</a>)}
    </nav>}
    {scope.role === "coach" ? <CoachTools scope={scope} access={access} tools={tools} />
      : scope.role === "platform-admin" ? <PlatformTools tools={tools} />
      : <AdminTools scope={scope} tools={tools} />}
  </div>;
}
