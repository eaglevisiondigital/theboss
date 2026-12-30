import assert from "node:assert/strict";
import { Client } from "pg";
import type { Db } from "../../src/lib/trials/database";
import { openPortal, seedCampaigns, seedPeople } from "./accounts";
import { proveAccounts, subjects } from "./proof";
import { schema } from "./schema";

async function local() {
  const db = await openPortal(schema());
  try { return { environment: "local", proof: await db.transaction(proveAccounts) }; }
  finally { await db.close(); }
}

async function synthetic() {
  // Pin the project, port, role and database. Never let a connection string
  // override certificate validation, supply SQL options or choose a new host.
  const url = new URL(process.env.BOSS_PLATFORM_STAGING_DB_URL ?? "");
  const host = "aws-2-us-east-1.pooler.supabase.com";
  const user = "postgres.cfgezlchrknnmpluipjj";
  if (!["postgres:", "postgresql:"].includes(url.protocol) || url.hostname !== host ||
      url.port !== "5432" || url.pathname !== "/postgres" || url.username !== user ||
      !url.password || url.search || url.hash) throw Error("Unexpected TEST endpoint.");
  const client = new Client({ host, user, database: "postgres", port: 5432, connectionTimeoutMillis: 8000,
    password: decodeURIComponent(url.password), ssl: { rejectUnauthorized: true } });
  const db: Db = {
    exec: sql => client.query(sql),
    async query<T>(sql: string, params?: unknown[]) {
      return { rows: (await client.query(sql, params)).rows as T[] };
    },
  };
  const baseline = async () => (await db.query(`select
    (select count(*)::int from public.people) as people,
    (select count(*)::int from public.user_accounts) as accounts,
    (select count(*)::int from auth.users) as auth,
    to_regclass('boss_private.trial_campaigns') as proposed`)).rows[0];
  try {
    await client.connect();
    const before = await baseline();
    assert.equal(before.proposed, null);
    await db.exec("begin");
    let proof;
    try {
      await db.exec("set local lock_timeout = '1s'; set local statement_timeout = '8s'; set local idle_in_transaction_session_timeout = '10s'");
      // Never run the local Auth bootstrap or reset/reseed hosted data.
      await seedPeople(db, subjects);
      for (const statement of schema().proposed) await db.exec(statement);
      await seedCampaigns(db);
      proof = await proveAccounts(db);
    } finally { await db.exec("rollback"); }
    assert.deepEqual(await baseline(), before);
    return { environment: "Platform Synthetic", proof, rollbackVerified: true };
  } finally { await client.end(); }
}

const mode = process.argv[2];
if (!["local", "test"].includes(mode)) throw Error("Select local or test.");
void (mode === "local" ? local() : synthetic()).then(result => {
  console.log(JSON.stringify(result, null, 2));
}).catch(error => {
  const code = error?.code;
  console.error("Account proof failed in " + mode + " (" + (/^[A-Z0-9_]+$/.test(code) ? code : "unverified") + ").");
  process.exitCode = 1;
});
