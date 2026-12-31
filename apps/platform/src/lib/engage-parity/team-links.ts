import { localDateTime } from "../calendar/temporal";
import type { TeamEvent, TeamRoom } from "./contracts";

type TeamScope = Pick<TeamRoom, "team" | "show_volunteers">;
const scope = (room: TeamScope) => ({ org: room.team.organization_id, team: room.team.id });

export function teamLinks(room: TeamScope) {
  const team = scope(room);
  return {
    calendar: "/app/calendar?" + new URLSearchParams({ scope: "team", ...team }),
    messages: "/app/messages?" + new URLSearchParams(team),
    volunteers: room.show_volunteers ? "/app/volunteers?" + new URLSearchParams(team) : null,
  };
}

export function eventLinks(room: TeamScope, event: TeamEvent) {
  const target = { ...scope(room), event: event.event_id };
  const range = {
    from: new Date(Date.parse(event.start_at) - 86_400_000).toISOString(),
    to: new Date(Date.parse(event.end_at) + 86_400_000).toISOString(),
  };
  // Single-event RSVPs keep their original key after a move. Open the
  // calendar on the current venue date, and use the key only for attendance.
  const date = localDateTime(event.start_at, event.timezone).slice(0, 10);
  return {
    calendar: "/app/calendar?" + new URLSearchParams({ scope: "team", ...target, date, tz: event.timezone }),
    attendance: "/app/attendance?" + new URLSearchParams({ view: event.can_manage_attendance ? "staff" : "family", ...target, occurrence: event.occurrence_key, ...range }),
    volunteers: room.show_volunteers ? "/app/volunteers?" + new URLSearchParams({ ...target, ...range }) : null,
  };
}
