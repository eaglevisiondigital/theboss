import {
  canManageTeam, teamDashboard, type PortalAccess, type PortalDirectory, type PortalRsvp,
} from "../../lib/portal/access";
import { merchantDesign, teamFunds, type BucksLedger } from "../../lib/portal/bucks";
import { portalPreviewTime } from "../../lib/portal/fixtures";

type TeamProps = {
  access: PortalAccess;
  directory: PortalDirectory;
  query: URLSearchParams;
  responses: PortalRsvp[];
  ledger: BucksLedger;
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

export function Team({ access, directory, query, responses, ledger }: TeamProps) {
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
    <p className="eyebrow">My Teams</p>
    <h1>{team.name}</h1>
    {access.teams.length > 1 && <nav className="tabs" aria-label="Switch teams">
      {access.teams.map(item => <a key={item.id} href={teamLink(item.id)}
        aria-current={item.id === team.id ? "true" : undefined}>{item.name}</a>)}
    </nav>}
    <nav className="tabs" aria-label={team.name}>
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
    {tab === "Schedule" && <section className="panel">
      <h2>Schedule</h2>
      {team.schedule.length ? team.schedule.map(event => <EventRow key={event.id} event={event} />) : <p>No events yet.</p>}
    </section>}
    {tab === "Roster" && <section className="panel">
      <h2>Roster</h2>
      {team.roster?.length ? team.roster.map(player => <div className="row" key={player.number + player.name}>
        <strong>#{player.number} {player.name}</strong>
        {player.contact && <span className="muted">{player.contact}</span>}
      </div>) : <p>No players yet.</p>}
    </section>}
    {tab === "Boss Engage" && <div className="split">
      <Updates title="Boss Engage" posts={team.feed} />
      <Updates title="Announcements" posts={team.announcements} />
    </div>}
    {tab === "Boss Stats" && <section className="panel"><h2>Boss Stats</h2><p>No game results yet.</p></section>}
    {funds && <section className="panel">
      <h2>Team funds</h2>
      <div className="row"><span>Boss Bucks balance</span><strong>{currency.format(funds.balanceCents / 100)}</strong></div>
      <div className="row"><span>Registration transfers</span><strong>{funds.transferCount}</strong></div>
    </section>}
  </>;
}

const staffTitles = {
  coach: "Coach dashboard", "school-admin": "School admin dashboard",
  "org-admin": "Organization admin", "platform-admin": "Platform admin",
} as const;

export function Staff({ access, query }: Pick<TeamProps, "access" | "query">) {
  if (access.minor || query.getAll("scope").length > 1 || query.getAll("id").length > 1) return null;
  const role = query.get("scope") ?? access.staff[0]?.role;
  const id = query.get("id");
  const scope = access.staff.find(item => item.role === role && (id === null || item.scopeId === id));
  if (!scope) return null;
  const merchant = scope.role === "org-admin" ? merchantDesign(scope.scopeId) : null;
  return <>
    <p className="eyebrow">{scope.name}</p>
    <h1>{staffTitles[scope.role]}</h1>
    {access.staff.length > 1 && <nav className="tabs" aria-label="Staff dashboards">
      {access.staff.map(item => <a key={item.role + item.scopeId}
        href={"/?" + new URLSearchParams({ view: "staff", scope: item.role, id: item.scopeId })}
        aria-current={item === scope ? "page" : undefined}>{item.name} · {staffTitles[item.role]}</a>)}
    </nav>}
    {scope.role !== "platform-admin" && <section className="panel">
      <h2>Teams</h2>
      {scope.teams.length ? scope.teams.map(team => <div className="row" key={team.id}>
        <strong>{team.name}</strong>
        {access.teams.some(link => link.id === team.id) && <a className="secondary" href={teamLink(team.id)}
          aria-label={`Open ${team.name}`}>Open team</a>}
      </div>) : <p>No teams yet.</p>}
    </section>}
    {merchant && <section className="panel">
      <h2>Merchant account</h2>
      <p>{scope.name} would have its own merchant account under {merchant.partner}’s {merchant.gateway} partnership.
        Funds would settle directly to {scope.name}.</p>
      <p className="muted">Payments are off. No gateway is connected.</p>
    </section>}
    {scope.role === "platform-admin" && <div className="split">
      {scope.tools.map(tool => <section key={tool} className="panel">
        <h2>{tool}</h2>
        <p>{tool === "Vendor configuration" ? "No vendors are connected." : "No discounts have been added."}</p>
      </section>)}
    </div>}
  </>;
}
