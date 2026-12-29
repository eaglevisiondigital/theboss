// Run from apps/platform with PostgreSQL 17. This test starts its own cluster,
// rejects TCP and does not read a database URL or contact an existing service.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { Client, Pool } from "pg";
import { memberDeals, redeemDeal } from "../../src/lib/member/deals";
import { localMigrations, seedMemberDeals } from "../../src/lib/member/deals-fixture";
import { postWallet, wallet } from "../../src/lib/member/wallet";
import type { Db } from "../../src/lib/trials/database";
import { personId } from "../../src/lib/trials/identity";
import { cancel, donate, signup } from "../../src/lib/trials/lifecycle";
import { seedCampaigns, seedPeople } from "../back-office/accounts";
import { schema } from "../back-office/schema";

const person = personId("trial-one");
const clerk = personId("merchant");
const races = Array.from({ length: 16 }, () => randomUUID());
const earn = { kind: "earn", reference: "TEST-earn", label: "TEST credit", cents: 1375 } as const;

function database(handle: Pick<Pool, "query">): Db {
  return {
    exec: sql => handle.query(sql),
    async query<T>(sql: string, params?: unknown[]) {
      return { rows: (await handle.query(sql, params)).rows as T[] };
    },
  };
}

async function seed(db: Db, now: string) {
  for (const sql of localMigrations()) await db.exec(sql);
  await seedPeople(db, ["trial-one", "merchant"]);
  await db.exec("update auth.users set email_confirmed_at = now()");
  for (const sql of schema().proposed) await db.exec(sql);
  for (const name of ["wallet", "deals"]) await db.exec(readFileSync("src/lib/member/" + name + ".sql", "utf8"));
  await seedCampaigns(db);
  await signup(db, person, {
    campaignId: "austin", firstName: "TEST", lastName: "Member", email: "race@example.invalid",
    mobile: "5125550101", zip: "78701", address: null, choiceId: "owls", emailAlerts: true, textAlerts: false,
  }, now);
  await seedMemberDeals(db, clerk, now, [person]);
}

async function privateCluster(check: (pool: Pool) => Promise<void>) {
  if (process.env.NODE_ENV === "production" || process.env.NETLIFY || process.env.VERCEL ||
      process.env.CODEX_PREVIEW_HOST || process.getuid?.() === 0) throw Error("Use an unprivileged local process.");
  const dir = process.env.PG_BINDIR || execFileSync("pg_config", ["--bindir"], { encoding: "utf8" }).trim();
  const run = (tool: string, ...args: string[]) => execFileSync(resolve(dir, tool), args, { encoding: "utf8" });
  assert.match(run("postgres", "--version"), /\(PostgreSQL\) 17\./);
  const root = mkdtempSync("/tmp/boss-member-");
  const data = root + "/data";
  const host = root + "/socket";
  const local = { host, database: "postgres", port: 5432, ssl: false };
  const pool = new Pool({ ...local, user: "postgres", max: races.length, statement_timeout: 15000 });
  let started = false;
  try {
    mkdirSync(host, { mode: 0o700 });
    run("initdb", "-D", data, "--username=boss_test_admin", "--auth-local=trust", "--auth-host=reject",
      "--encoding=UTF8", "--no-locale", "-c", "shared_memory_type=mmap", "-c", "dynamic_shared_memory_type=mmap");
    run("pg_ctl", "-D", data, "-l", root + "/server.log", "-o",
      "-c listen_addresses='' -c unix_socket_directories=" + host + " -c unix_socket_permissions=0700 -c jit=off",
      "-w", "start");
    started = true;
    const admin = new Client({ ...local, user: "boss_test_admin" });
    await admin.connect();
    try {
      const { rows } = await admin.query("select inet_server_addr() is null as local,current_setting('data_directory') as dir");
      assert.deepEqual(rows, [{ local: true, dir: data }]);
      await admin.query(readFileSync("../../supabase/tests/local-bootstrap.sql", "utf8"));
    } finally { await admin.end(); }
    await check(pool);
  } finally {
    await pool.end();
    if (started) run("pg_ctl", "-D", data, "-m", "fast", "-w", "stop");
    // Only the temporary directory generated above belongs to this run.
    rmSync(root, { recursive: true, force: true });
  }
}

test("native member races on private PostgreSQL 17", async t => privateCluster(async pool => {
  const db = database(pool);
  const now = new Date().toISOString();
  await seed(db, now);
  const clients = await Promise.all(races.map(() => pool.connect()));
  for (const client of clients) client.release();

  await t.test("16 retries credit once, 16 competing spends have one winner", async () => {
    const credits = await Promise.all(races.map(() => postWallet(db, person, earn, now)));
    assert.equal(new Set(credits).size, 1);
    const attempts = await Promise.allSettled(races.map(reference =>
      postWallet(db, person, { kind: "spend", reference, label: "TEST use", cents: 750 }, now)));
    assert.equal(attempts.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(attempts.filter(r => r.status === "rejected" &&
      r.reason.code === "23514" && /Insufficient/.test(r.reason.message)).length, 15);
    const account = await wallet(db, person, now);
    assert.equal(account?.balanceCents, 625);
    assert.equal(account?.varianceCents, 0);
    assert.equal(account?.entries.length, 2);
  });

  await t.test("a blocked posting rechecks trial access after cancellation commits", async () => {
    const before = await wallet(db, person, now);
    const blocker = await pool.connect();
    const writer = await pool.connect();
    try {
      const { rows: [target] } = await writer.query("select pg_backend_pid() as pid");
      await blocker.query("begin");
      await cancel(database(blocker), person, now);
      const attempted = Promise.allSettled([postWallet(database(writer), person, { ...earn, reference: "TEST-wait" }, now)]);
      let waiting = false;
      for (let i = 0; i < 200 && !waiting; i++) {
        const { rows } = await blocker.query("select pg_backend_pid() = any(pg_blocking_pids($1)) as blocked", [target.pid]);
        waiting = rows[0].blocked;
        if (!waiting) await delay(10);
      }
      await blocker.query("commit");
      const [result] = await attempted;
      assert.ok(waiting);
      assert.equal(result.status, "rejected");
      assert.match(result.reason.message, /membership/);
      assert.deepEqual(await wallet(db, person, now), before);
    } finally { await blocker.query("rollback"); blocker.release(); writer.release(); }
  });

  await donate(db, { person, choiceId: "owls", cents: 2500, reference: "TEST-gift" }, now);
  const offers = await memberDeals(db, person, now);
  const austin = offers.find(o => o.city === "Austin")!;
  const dallas = offers.find(o => o.city === "Dallas")!;
  const west = offers.find(o => o.city === "Fort Worth")!;
  await t.test("16 requests for one remaining use produce one merchant redemption", async () => {
    const results = await Promise.allSettled(races.map(id => redeemDeal(db, person, austin.dealId, id, now)));
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.filter(r => r.status === "rejected" &&
      r.reason.code === "PT409" && /Usage limit/.test(r.reason.message)).length, 15);
  });

  await t.test("16 requests with one ID return one receipt, 15 replays and no variance", async () => {
    const id = randomUUID();
    const receipts = await Promise.all(races.map(() => redeemDeal(db, person, dallas.dealId, id, now)));
    assert.equal(new Set(receipts.map(r => r.id)).size, 1);
    assert.equal(receipts.filter(r => r.replayed).length, 15);
    assert.equal(new Set(receipts.map(r => r.asset)).size, 1);
    const readback = await memberDeals(db, person, now);
    assert.equal(readback.find(o => o.city === "Austin")?.remaining, 0);
    assert.equal(readback.find(o => o.city === "Dallas")?.remaining, 3);
    const account = await wallet(db, person, now);
    assert.equal(account?.entries.filter(e => e.kind === "redemption").length, 2);
    assert.equal(account?.balanceCents, 625);
    assert.equal(account?.varianceCents, 0);
    const { rows } = await db.query(`select count(*)::int as uses from public.merchant_redemptions
      where person_id=$1 and clerk_id=$2`, [person, clerk]);
    assert.deepEqual(rows, [{ uses: 2 }]);
  });

  await t.test("16 requests across two locations cannot exceed the last daily use", async () => {
    const results = await Promise.allSettled(races.map((_, i) =>
      redeemDeal(db, person, i % 2 ? dallas.dealId : west.dealId, randomUUID(), now)));
    assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
    assert.equal(results.filter(r => r.status === "rejected" &&
      r.reason.code === "PT409" && /Daily deal limit/.test(r.reason.message)).length, 15);
    const readback = (await memberDeals(db, person, now)).filter(o => o.merchant === dallas.merchant);
    assert.deepEqual(readback.map(o => [o.remaining, o.dailyRemaining, o.canRedeem]), [[2, 0, false], [2, 0, false]]);
    const account = await wallet(db, person, now);
    assert.equal(account?.entries.filter(e => e.kind === "redemption").length, 3);
    assert.equal(account?.varianceCents, 0);
  });
}));
