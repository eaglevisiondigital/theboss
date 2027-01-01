import Link from "next/link";
import { InvitationCode } from "@/components/invitations/code";
import { familyAccessActionPath, familyViewersPath, type FollowTeam, type HouseholdViewers, type ViewerEvent } from "@/lib/engage-family/contracts";

const dateTime = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

export function HouseholdViewerPanel({ access, events, notice }: {
  access: HouseholdViewers;
  events?: ViewerEvent[] | null;
  notice?: string;
}) {
  return <>
    <h1>Family viewer access</h1>
    {notice === "denied" && <p role="status">The invitation or viewer action is unavailable.</p>}
    {notice === "invalid" && <p role="status">Review the invitation details.</p>}
    {notice === "unavailable" && <p role="status">The change could not be confirmed. Try again.</p>}
    {events !== undefined && <section aria-labelledby="family-viewer-schedule">
      <h2 id="family-viewer-schedule">Shared team schedule</h2>
      {events === null ? <p role="status">The shared schedule is unavailable.</p> : events.length === 0 ?
        <p>No shared team events in the next 30 days.</p> : <ul>
          {events.map((event, index) => <li key={`${event.starts}/${event.team}/${event.title}/${index}`}>
            {event.title} · {event.team} · <time dateTime={event.starts}>{dateTime.format(new Date(event.starts))} UTC</time>
            {event.status === "canceled" || event.status === "postponed" ? ` · ${event.status}` : null}
          </li>)}
        </ul>}
    </section>}
    <section className="admin-section" aria-labelledby="redeem-family-viewer">
      <h2 id="redeem-family-viewer">Accept a viewer invitation</h2>
      <p>Viewer invitation codes expire 15 minutes after issuance.</p>
      <form action={familyAccessActionPath} method="post" className="admin-form">
        <input type="hidden" name="action" value="accept" />
        <label>Invitation code<input name="invitation" type="text" required maxLength={36} autoComplete="off" /></label>
        <button type="submit" className="button button-outline">Accept invitation</button>
      </form>
    </section>
    {access.subjects.some(subject => subject.recipients.length > 0) && <section className="admin-section" aria-labelledby="invite-family-viewer">
      <h2 id="invite-family-viewer">Invite a verified household viewer</h2>
      {access.subjects.filter(subject => subject.recipients.length > 0).map(subject =>
        <form key={subject.id} action={familyAccessActionPath} method="post" className="admin-form">
          <input type="hidden" name="action" value="issue" />
          <input type="hidden" name="subject" value={subject.id} />
          <label>Viewer for {subject.name} in {subject.household}
            <select name="recipient" required defaultValue="">
              <option value="" disabled>Choose a verified household member</option>
              {subject.recipients.map(recipient => <option value={recipient.id} key={recipient.id}>
                {recipient.name}{recipient.kind === "grandparent" ? " · Grandparent" : " · Family"}
              </option>)}
            </select>
          </label>
          <button type="submit" className="button button-outline">Create invitation</button>
        </form>)}
    </section>}
    <section className="admin-section" aria-labelledby="household-viewer-invites">
      <h2 id="household-viewer-invites">Viewer invitations and access</h2>
      {!access.invitations.length && <p>No viewer invitations or shared schedules.</p>}
      {access.invitations.map(invite => <article className="coordination-card" key={invite.id}>
        <h3>{invite.subject} · {invite.household}</h3>
        <p>{invite.issuedByMe ? `${invite.recipient} · ` : ""}{invite.kind === "grandparent" ? "Grandparent" : "Family"} viewer
          {invite.status !== "pending" && ` · ${invite.status}`}</p>
        {invite.issuedByMe && invite.status === "pending" && invite.expiresAt && <p role="status">
          <InvitationCode code={invite.id} expiresAt={invite.expiresAt} label="Share this code with the invited viewer." />
        </p>}
        {!invite.issuedByMe && invite.status === "accepted" && <Link href={`${familyViewersPath}?schedule=${invite.id}`}>View shared schedule</Link>}
        {(invite.status === "pending" || invite.status === "accepted") && <form action={familyAccessActionPath} method="post">
          <input type="hidden" name="action" value="revoke" />
          <input type="hidden" name="invitation" value={invite.id} />
          <button type="submit" className="button button-outline">{invite.issuedByMe ? "Revoke access" : "Remove my viewer access"}</button>
        </form>}
      </article>)}
    </section>
  </>;
}

export function TeamFollowingPanel({ teams, notice, previewSurface }: {
  teams: FollowTeam[] | null; notice?: string; previewSurface?: string;
}) {
  const preview = previewSurface === "platform";
  return <section className="admin-section" aria-labelledby="team-follow-heading">
    <h1 id="team-follow-heading">Follow teams</h1>
    {preview && <p className="form-description">Follow a public team schedule. Private team spaces and gear require separate access.</p>}
    {preview && notice === "invalid" && <p role="status">Select an available team and try again.</p>}
    {notice === "denied" && <p role="status">This team is no longer available to follow.</p>}
    {notice === "unavailable" && <p role="status">The change could not be confirmed. Try again.</p>}
    {teams === null ? <p role="status">Team following is temporarily unavailable.</p> : teams.length === 0 ?
      <p>No teams have a public schedule available to follow.</p> : <ul className={preview ? "bucks-activity" : undefined}>
        {teams.map(team => <li key={team.id}>
          <form action={familyAccessActionPath} method="post" className={preview ? "game-filter-actions" : "engage-actions"}>
            <input type="hidden" name="action" value={team.followed ? "unfollow" : "follow"} />
            <input type="hidden" name="team" value={team.id} />
            {team.name}
            <button type="submit" className="button button-outline button-small"
              aria-label={`${team.followed ? "Unfollow" : "Follow"} ${team.name}`}>
              {team.followed ? "Unfollow" : "Follow"}
            </button>
          </form>
        </li>)}
      </ul>}
  </section>;
}
