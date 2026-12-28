import type { Json } from "../supabase/database.types";
import type { OperationalSport } from "../teams/operational-sports";

export const teamFilesBucket = "boss-engage-team-files";
export const teamFileTypes = ["image/jpeg", "image/png", "application/pdf", "text/plain", "text/csv"] as const;

export type TeamRoom = {
  team: { id: string; name: string; organization_id: string; operational_sport?: OperationalSport | null };
  can_manage: boolean;
  has_subscription: boolean;
  events: TeamEvent[];
  polls: {
    id: string;
    question: string;
    closed: boolean;
    vote: number | null;
    options: { text: string; votes: number }[];
  }[];
  push_records: { status: string; created_at: string; sent_at: string | null; event_type: string }[];
};

export function teamMessagesHref(team: TeamRoom["team"]) {
  return "/app/messages?" + new URLSearchParams({ org: team.organization_id, team: team.id });
}

export type TeamEvent = {
  event_id: string;
  occurrence_key: string;
  title: string;
  start_at: string;
  end_at: string;
  timezone: string;
  all_day: boolean;
  status: string;
  capacity: number | null;
  waitlisted: number | null;
  can_manage_attendance: boolean;
  can_manage_event: boolean;
  latitude: number | null;
  longitude: number | null;
};

export type TeamFile = { name: string; label: string; mime: string; isPhoto: boolean };

export type EngageRpc = {
  rpc(name: string, args: Record<string, Json>): PromiseLike<{ data: unknown; error: { code?: string } | null }>;
};

export function teamFileLabel(name: string) {
  return /^[0-9a-f-]{36}_[A-Za-z0-9._-]{1,120}$/.test(name) ? name.slice(37) : null;
}

export function allowedPushEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash &&
      /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)?notify\.windows\.com)$/.test(url.hostname) &&
      /^\/[A-Za-z0-9_.?&=%:/~,+-]+$/.test(url.pathname + url.search) && endpoint.length <= 2048;
  } catch { return false; }
}
