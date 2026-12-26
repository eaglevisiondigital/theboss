import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../supabase/database.types";
import type { AdminViewData } from "../admin/contracts";
import { readAdminView } from "../admin/read";

type CurrentAccount = { account: AdminViewData; superAdministrator: boolean | null };

// Display only. Each operation still checks its own scope and permissions.
export async function readCurrentAccount(client: SupabaseClient<Database>): Promise<CurrentAccount> {
  // The live-session RPC resolves the caller's active account and person.
  const account = await readAdminView("account", ({ p_view }) => client.rpc("boss_admin_read", { p_view }));
  if (!account.provisioned || !account.person) return { account, superAdministrator: null };

  const personId = account.person.id;
  try {
    // Use the database clock for both bounds. The access screen's paginated
    // assignments can include other people and omit the signed-in person.
    const { data, error } = await client.from("role_assignments")
      .select("person_id,roles!inner(key)")
      .eq("person_id", personId)
      .eq("scope_type", "platform")
      .is("scope_id", null)
      .is("organization_id", null)
      .eq("status", "active")
      .lte("starts_at", "now")
      .or("ends_at.is.null,ends_at.gt.now")
      .eq("roles.key", "super_administrator")
      .eq("roles.status", "active")
      .limit(1);
    if (!error && Array.isArray(data)) {
      if (data.length === 0) return { account, superAdministrator: false };
      if (data.length === 1 && data[0]?.person_id === personId && data[0].roles?.key === "super_administrator") {
        return { account, superAdministrator: true };
      }
    }
  } catch {
    // Keep the account available without displaying an unverified role.
  }
  return { account, superAdministrator: null };
}
