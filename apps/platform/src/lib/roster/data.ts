import "server-only";
import { createClient } from "../supabase/server";
import { projectRosterData } from "./contracts";

type RosterReadClient = {
  rpc(name: "boss_roster_read", args: { p_organization: string | null; p_team: string | null; p_offset: number }): PromiseLike<{
    data: unknown;
    error: { code?: string } | null;
  }>;
};

export async function loadRoster(organization: string | null, team: string | null, page: number) {
  try {
    const client = await createClient() as unknown as RosterReadClient;
    const { error, data } = await client.rpc("boss_roster_read", { p_organization: organization, p_team: team, p_offset: page * 50 });
    return { denied: error?.code === "PT403", data: error ? null : projectRosterData(data) };
  } catch {
    return { denied: false, data: null };
  }
}
