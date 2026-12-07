import "server-only";
import { isRecord, uuid } from "../communications/input";
import { createClient } from "../supabase/server";
import { isOperationalSport } from "../teams/operational-sports";
import { teamFileLabel, teamFileTypes, teamFilesBucket, type EngageRpc, type TeamFile, type TeamRoom } from "./contracts";

export async function loadEngageTeams() {
  try {
    const client = await createClient() as unknown as EngageRpc;
    const result = await client.rpc("boss_engage_team_read", { p_team: null });
    if (result.error || !isRecord(result.data) || !Array.isArray(result.data.teams)) return [];
    return result.data.teams.flatMap(row => isRecord(row) && uuid(row.id) && typeof row.name === "string"
      ? [{ id: row.id, name: row.name, operational_sport: isOperationalSport(row.operational_sport) ? row.operational_sport : null }] : []);
  } catch { return []; }
}

export async function loadEngageRoom(teamId: string): Promise<{ room: TeamRoom; files: TeamFile[] | null } | null> {
  try {
    const client = await createClient();
    const result = await (client as unknown as EngageRpc).rpc("boss_engage_team_read", { p_team: teamId });
    if (result.error || !isRecord(result.data) || !isRecord(result.data.team) || result.data.team.id !== teamId ||
      !Array.isArray(result.data.events) || !Array.isArray(result.data.polls) || !Array.isArray(result.data.push_records)) return null;
    const room = result.data as unknown as TeamRoom;
    const listing = await client.storage.from(teamFilesBucket).list(teamId, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
    const files = listing.error ? null : (listing.data ?? []).flatMap(file => {
      const label = teamFileLabel(file.name);
      const mime = file.metadata?.mimetype;
      if (!label || !file.id || typeof mime !== "string" || !teamFileTypes.some(type => type === mime)) return [];
      return [{ name: file.name, label, mime, isPhoto: mime === "image/png" || mime === "image/jpeg" }];
    });
    return { room, files };
  } catch { return null; }
}
