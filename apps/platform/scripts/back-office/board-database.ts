// Only the local test command imports this module. No database URL is accepted.
// Match supabase/tests/run-local.sh, including the low-privilege migration role.
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { Client, Pool } from "pg";
import { directory } from "../../src/lib/back-office/fixtures";
import type { Db } from "../../src/lib/trials/database";
import { personId } from "../../src/lib/trials/identity";
import { seedCampaigns, seedPeople, type Accounts } from "./accounts";
import { schema } from "./schema";

export const sponsor = personId("organization:district");

const read = (name: string) => readFileSync(name, "utf8");
function connection(handle: Pick<Pool, "query">): Db {
  return {
    exec: sql => handle.query(sql),
    async query<T>(sql: string, params?: unknown[]) {
      return { rows: (await handle.query(sql, params)).rows as T[] };
    },
  };
}

async function seed(db: Db) {
  await seedPeople(db, directory.people.map(row => row.id));
  for (const sql of schema().proposed) await db.exec(sql);
  await seedCampaigns(db);
  await db.exec(`create table boss_private.portal_version (id boolean primary key check(id), revision integer not null);
    insert into boss_private.portal_version values(true, 0);`);
  const auth = personId("auth:coordinator");
  await db.query("update auth.users set email_confirmed_at=now() where id=$1", [auth]);
  await db.query("insert into auth.sessions(id,user_id) values($1,$2)", [personId("session:coordinator"), auth]);
  await db.query("insert into public.organizations(id,name,slug) values($1,'Lake District','test-lake-district')", [sponsor]);
  await db.query(`insert into public.organization_memberships(organization_id,person_id,starts_at)
    values($1,$2,now())`, [sponsor, personId("coordinator")]);
  await db.query(`insert into public.role_assignments(person_id, role_id, scope_type, scope_id, organization_id, starts_at)
    select $1,id,'organization',$2,$2,now() from public.roles where key='organization_administrator'`,
  [personId("coordinator"), sponsor]);
  await db.query(`insert into public.organization_modules(organization_id,module_id,status,configuration,starts_at)
    select $1,id,'active',jsonb_build_object(key,true),now() from public.modules where key in ('fundraising','money_board')`, [sponsor]);
  await db.exec(read("scripts/back-office/board-local.sql"));
}

export async function openBoardDatabase() {
  if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL ||
      process.env.CODEX_PREVIEW_HOST || process.getuid?.() === 0) throw Error("Use a local, unprivileged TEST process.");
  const dir = process.env.PG_BINDIR || execFileSync("pg_config", ["--bindir"], { encoding: "utf8" }).trim();
  const run = (tool: string, ...args: string[]) => execFileSync(resolve(dir, tool), args, { encoding: "utf8" });
  if (!run("postgres", "--version").includes("(PostgreSQL) 17.")) throw Error("Select PostgreSQL 17 with PG_BINDIR.");
  const root = mkdtempSync("/tmp/boss-board-");
  const host = root + "/socket";
  const data = root + "/data";
  mkdirSync(host, { mode: 0o700 });
  const local = { database: "postgres", host, port: 5432, ssl: false };
  const pool = new Pool({ ...local, user: "postgres", max: 6 });
  let started = false;
  async function close() {
    await pool.end();
    if (started) run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop");
    // This directory is generated here and contains only this disposable run.
    rmSync(root, { recursive: true, force: true });
  }
  const database: Accounts = {
    ...connection(pool),
    async transaction(callback) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        await client.query("set local statement_timeout='8s'");
        const result = await callback(connection(client));
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback");
        throw error;
      } finally { client.release(); }
    },
  };
  try {
    run("initdb", "-D", data, "--username=boss_test_admin", "--auth-local=trust", "--auth-host=reject",
      "--encoding=UTF8", "--no-locale", "-c", "shared_memory_type=mmap", "-c", "dynamic_shared_memory_type=mmap");
    run("pg_ctl", "-D", data, "-l", root + "/server.log", "-o",
      "-c listen_addresses='' -c unix_socket_directories=" + host + " -c unix_socket_permissions=0700 -c jit=off", "-w", "start");
    started = true;
    const admin = new Client({ ...local, user: "boss_test_admin" });
    await admin.connect();
    try {
      const check = await admin.query("select inet_server_addr() is null as local, current_setting('data_directory') as dir");
      if (!check.rows[0].local || check.rows[0].dir !== data) throw Error("Expected the new private TEST socket.");
      await admin.query(read("../../supabase/tests/local-bootstrap.sql"));
    } finally { await admin.end(); }
    const migrations = "../../supabase/migrations/";
    for (const file of readdirSync(migrations).filter(file => file.endsWith(".sql")).sort()) {
      await database.transaction(db => db.exec(read(migrations + file)));
    }
    await database.transaction(seed);
    return { database, close };
  } catch (error) {
    await close();
    throw error;
  }
}
