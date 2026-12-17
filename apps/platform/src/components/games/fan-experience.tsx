import Link from "next/link";
import { addDays, validDate } from "@/lib/calendar/temporal";
import { finiteKeys, uuid } from "@/lib/coordination/input";
import type { Game, GameData, GameQuery } from "@/lib/games/contracts";
import { parseGameQuery } from "@/lib/games/input";
import { displayInstant, humanize } from "../coordination/presentation";
import { calendarGameHref } from "./presentation";

export const fanPath = "/app/fan-experience";
type Selection = { query: GameQuery | null; game?: string };
type Matchup = Pick<Game, "id" | "sport_label" | "status" | "start_at" | "timezone" | "venue_label"> & {
  home: string; away: string; score?: string; calendar?: string;
};

// Explicitly separate examples from Game Center. Never substitute fixtures on a failed read.
const examples: Matchup[] = [
  { id: "opener", sport_label: "Soccer", status: "final", start_at: "2026-12-12T20:00:00Z",
    timezone: "America/Chicago", venue_label: "Practice Field", home: "Falcons", away: "Comets", score: "3 to 2" },
  { id: "rematch", sport_label: "Soccer", status: "scheduled", start_at: "2026-12-19T19:00:00Z",
    timezone: "America/Chicago", venue_label: "East Field", home: "Comets", away: "Falcons" },
];

export function parseFanSelection(params: Record<string, string | string[] | undefined>, now = new Date()): Selection | null {
  const { sample, game, from, to, org } = params;
  if (sample === "1" && finiteKeys(params, ["sample", "game"])) {
    if (game !== undefined && (typeof game !== "string" || !examples.some(row => row.id === game))) return null;
    return { query: null, game };
  }
  if (!finiteKeys(params, ["from", "to", "org", "game"]) || (game !== undefined && !uuid(game))) return null;
  const today = now.toISOString().slice(0, 10);
  const start = from ?? addDays(today, -7), end = to ?? addDays(today, 28);
  if (typeof start !== "string" || typeof end !== "string" || !validDate(start) || !validDate(end)) return null;
  const query = parseGameQuery({ org, from: start, to: end });
  return query ? { query, game } : null;
}

function publishedGames(data: GameData): Matchup[] {
  if (!data.organization_id || !data.features.game_center || !data.navigation_available) return [];
  return data.games.filter(game => game.organization_id === data.organization_id &&
    game.publication_state === "published" &&
    (game.visibility === "authenticated" || (game.visibility === "public" && data.features.public_game_center)))
    .map(game => {
      const [home, away] = game.home_away === "away" ? [game.opponent, game.primary] : [game.primary, game.opponent];
      const score = game.status === "final" && home.final_score !== null && away.final_score !== null
        ? `${home.final_score} to ${away.final_score}`
        : ["live", "paused", "suspended"].includes(game.status) ? `${home.score} to ${away.score}` : undefined;
      return {
        id: game.id, sport_label: game.sport_label, status: game.status, start_at: game.start_at,
        timezone: game.timezone, venue_label: game.venue_label, home: home.label, away: away.label,
        score, calendar: calendarGameHref(game),
      };
    });
}

export function FanExperience({ selection, data }: { selection: Selection; data?: GameData }) {
  const { query, game } = selection;
  const from = query?.from.slice(0, 10), to = query && addDays(query.to.slice(0, 10), -1);
  const params = new URLSearchParams();
  if (query && from && to) {
    params.set("from", from);
    params.set("to", to);
    const organization = query.organization_id ?? data?.organization_id;
    if (organization) params.set("org", organization);
  } else params.set("sample", "1");
  const schedule = `${fanPath}?${params}`;
  const failed = query && (!data || data.unavailable);
  const denied = query && (data?.restricted || (query.organization_id && data?.organization_id !== query.organization_id));
  const games = !query ? examples : failed || denied || !data ? [] : publishedGames(data);
  const selected = games.find(row => row.id === game);
  const when = (row: Matchup) => <time dateTime={row.start_at}>{displayInstant(row.start_at, row.timezone)} ({row.timezone})</time>;

  return <div className="game-console">
    <header className="game-heading">
      <div><p className="eyebrow">Boss Sports · Preview</p><h1>Fan Experience</h1>
        <p>{query ? "Follow published games available to your account." : "Sample schedule with fictional teams and scores."}</p>
      </div>
      <Link className="button button-outline button-small" href={query ? `${fanPath}?sample=1` : fanPath}>
        {query ? "Explore sample schedule" : "My schedule"}
      </Link>
    </header>
    {query && !game && <form className="game-filters" action={fanPath} method="get">
      {!failed && !denied && !!data?.organizations.length && <label className="form-field">Organization
        <select name="org" defaultValue={data.organization_id ?? ""}>
          {data.organizations.map(org => <option key={org.id} value={org.id}>{org.label}</option>)}
        </select>
      </label>}
      <label className="form-field">From (UTC)<input type="date" name="from" defaultValue={from} required /></label>
      <label className="form-field">Through (UTC)<input type="date" name="to" defaultValue={to ?? undefined} required /></label>
      <div className="game-filter-actions"><button className="button button-small" type="submit">Show schedule</button>
        <Link href={fanPath}>Reset</Link><span className="game-helper">Choose up to 93 days.</span></div>
    </form>}
    {game && <div><Link href={schedule} className="card-link">Back to schedule</Link></div>}
    {failed ? <p role="alert" className="game-notice">The schedule could not load. Please try again.</p>
      : denied || (game && !selected) ? <p role="status" className="game-notice">This selection is unavailable. <Link href={fanPath}>Reset schedule</Link></p>
      : selected ? <article className="game-detail">
        <div className="game-detail-heading">
          <div><p className="eyebrow">{selected.sport_label}</p><h2>{selected.home} vs {selected.away}</h2></div>
          <span className={`game-status game-status-${selected.status}`}>{humanize(selected.status)}</span>
        </div>
        <dl className="game-facts">
          {selected.score && <div><dt>Score</dt><dd>{selected.home} vs {selected.away} · {selected.score}</dd></div>}
          <div><dt>Start time</dt><dd>{when(selected)}</dd></div>
          <div><dt>Venue</dt><dd>{selected.venue_label || "To be confirmed"}</dd></div>
        </dl>
        {selected.calendar && <Link className="card-link" href={selected.calendar}>View calendar event</Link>}
      </article> : <section className="game-list-section">
        <h2>{query ? "Game schedule" : "Sample games"}</h2>
        {!games.length && <p role="status" className="empty-state">No published games are available for these dates.</p>}
        <div className="game-cards">{games.map(row => <article key={row.id} className="game-card">
          <div className="game-card-heading"><span className={`game-status game-status-${row.status}`}>{humanize(row.status)}</span>
            <span className="game-sport">{row.sport_label}</span></div>
          <h3>{row.home} vs {row.away}{row.score && ` · ${row.score}`}</h3>
          <p className="game-schedule">{when(row)}<span>{row.venue_label || "Venue to be confirmed"}</span></p>
          <Link className="card-link" href={`${schedule}&game=${row.id}`}
            aria-label={`View game: ${row.home} vs ${row.away}, ${displayInstant(row.start_at, row.timezone)}`}>View game</Link>
        </article>)}</div>
        {query && data?.more && <p className="game-notice">Narrow the dates to see additional games.</p>}
      </section>}
  </div>;
}
