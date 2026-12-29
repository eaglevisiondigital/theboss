import { readFileSync } from "node:fs";

export function schema() {
  const read = (file: string) => readFileSync(file, "utf8");
  const premium = read("src/lib/trials/premium.sql");
  return {
    premium,
    // Use the platform's actual identity schema, roles, grants and RLS policies.
    // The Auth stubs are only for the embedded development engine.
    identity: [
      `create role authenticated; create role anon; create role service_role;
       create schema auth;
       create table auth.users(id uuid primary key);
       create function auth.uid() returns uuid language sql as $$select null::uuid$$;
       create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;`,
      ...[
        "20260930212353_phase2a_grant_hardening",
        "20260930212410_phase2a_identity_organizations",
        "20260930212417_phase2a_relationships_access_governance",
        "20260930212421_phase2a_integrity",
        "20260930212426_phase2a_authorization_rls",
        "20260930212430_phase2a_catalog_seeds",
      ].map(file => read("../../supabase/migrations/" + file + ".sql")),
    ],
    fundraising: read("scripts/back-office/fundraising.sql"),
    proposed: [read("src/lib/trials/lifecycle.sql"), read("src/lib/trials/alerts.sql"), premium],
  };
}
