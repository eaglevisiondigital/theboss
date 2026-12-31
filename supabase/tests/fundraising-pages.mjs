// From repo root run a copy beside @electric-sql/pglite@0.6.4.
// Single-session selection test. Does not benchmark concurrent clients.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

test("page 1000 active campaigns among 5000 without crossing organizations", async () => {
  const db = new PGlite();
  const sql = name => readFileSync("supabase/migrations/" + name + ".sql", "utf8");
  const core = sql("20261007000429_phase7a_fundraising_core");
  const reads = sql("20261007000503_phase7a_fundraising_reads_notifications");
  const org = crypto.randomUUID(), actor = crypto.randomUUID();
  try {
    await db.exec(`
      create schema boss_private;
      create table people(id uuid primary key);
      create table organizations(id uuid primary key);
      insert into people values('${actor}');
      insert into organizations values('${org}'),(gen_random_uuid());
      ${core.slice(core.indexOf("create table public.fundraising_campaigns"),core.indexOf("create table public.fundraising_targets"))}
      ${reads.slice(reads.indexOf("create function boss_private.fundraising_read("),reads.indexOf("create function public.boss_fundraising_read("))}
      ${sql("20261230020000_fundraising_pages")}
      insert into fundraising_campaigns(organization_id,name,currency,goal_minor,starts_at,ends_at,status,scope,created_by)
      select id,'Synthetic','USD',1000,now(),now()+interval '1 day',
        case when n<=1000 then 'active' else 'draft' end,'organization','${actor}'
      from organizations cross join generate_series(1,5000) n;
      analyze fundraising_campaigns;
    `);
    const source = (await db.query("select prosrc from pg_proc where proname='fundraising_read'")).rows[0].prosrc;
    const predicate = source.slice(source.indexOf("with eligible as"),source.indexOf("and boss_private.fundraising_module",source.indexOf("with eligible as")));
    const cursor = source.slice(source.indexOf("and(query->>'after'"),source.indexOf("select jsonb_build_object('campaigns',coalesce",source.indexOf("with eligible as")));
    const query = (predicate + cursor + " select id,status,organization_id from eligible order by id")
      .replaceAll(/\borg\b/g,"$1::uuid").replaceAll(/\bcampaign\b/g,"null::uuid").replaceAll(/\bquery\b/g,"$2::jsonb");
    const seen = new Set();
    let after;
    for (;;) {
      const {rows} = await db.query(query,[org, JSON.stringify({after,campaign_status:"active"})]);
      assert.ok(rows.length<=30);
      for (const row of rows) {
        assert.equal(row.organization_id,org);
        assert.equal(row.status,"active");
        assert.ok(!seen.has(row.id));
        seen.add(row.id);
        after=row.id;
      }
      if (rows.length<30) break;
    }
    assert.equal(seen.size,1000);
  } finally { await db.close(); }
});
