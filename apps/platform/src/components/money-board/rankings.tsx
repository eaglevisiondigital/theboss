import { money, type LeaderboardEntry } from "@/lib/fundraising/contracts";

// The public campaign projection owns eligibility and rank order.
export function GroupedRankings({ entries, currency }: { entries: LeaderboardEntry[]; currency: string }) {
  if (!Array.isArray(entries) || !entries.length || entries.some(entry =>
    !entry || !["team", "participant"].includes(entry.kind) || typeof entry.name !== "string" ||
    !entry.name.trim() || !Number.isSafeInteger(entry.raised_minor))) return null;

  return <section className="activity" aria-labelledby="rankings-title">
    <div className="section-label"><h2 id="rankings-title">Fundraising progress leaderboard</h2></div>
    <ul>{entries.map((entry, index) =>
      <li key={index}>
        <span className="avatar">{index + 1}</span>
        <div className="supporter"><strong>{entry.name}</strong><small>{entry.kind}</small></div>
        <b>{money(entry.raised_minor, currency)}</b>
      </li>)}</ul>
  </section>;
}
