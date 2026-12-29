// Build a single, rollback-only proof against the pre-PR schema. This tool
// never connects to a hosted project. TEST mode only prints the transaction.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { analyzeClip } from "../src/lib/boss-stats/video";
import { syntheticClip } from "./stats-pilot";

const dir = resolve(process.cwd(), "../../supabase");
const read = (path: string) => readFileSync(resolve(dir, path + ".sql"), "utf8");
const proof = (name: string) => read("tests/preview/engage_" + name);
const migration = (name: string) => read("migrations/" + name);
const exercise = [proof("sports"), proof("communications"), proof("family")].join("\n");

async function generate() {
  const target = process.argv[2];
  assert.ok(target === "local" || target === "test-sql", "Use local or test-sql");
  const local = target === "local";
  const video = await analyzeClip(syntheticClip());
  assert.ok(video && video.shots.length === 3, "Expected three scoring plays from the pilot clip");
  const command = JSON.stringify(video);
  assert.ok(!command.includes("'"));
  const guard = local
    ? "inet_server_addr() is null and current_user = 'postgres' and to_regrole('boss_test_admin') is not null"
    : `exists (select from supabase_migrations.schema_migrations
          where version = '20261219214116' and name = 'staging_only_round5_calendar_revocation')`;
  const sql = [
    `begin;
set local lock_timeout = '3s';
set local statement_timeout = '60s';
set local time zone 'UTC';
do $$ begin
  if (${guard}) is not true or to_regprocedure('public.boss_stats_video(uuid,jsonb)') is not null then
    raise exception 'Expected the designated synthetic database before the Engage pilot';
  end if;
end $$;
create temp sequence pilot_checks;
savepoint before_pilot;
set local boss.preview_environment = 'engage-rollback';
set local boss.pilot_stats_command = '${command}';`,
    migration("20261229091000_engage_sports_hierarchy"),
    migration("20261229092000_engage_team_coordination_scope"),
    migration("20261229135125_engage_family_schedule"),
    proof("setup"),
    "savepoint absent;",
    "select pg_temp.prove(to_regprocedure('public.boss_stats_video(uuid,jsonb)') is null, 'Stats is absent');",
    exercise,
    "rollback to savepoint absent; release savepoint absent;",
    migration("20261229093000_boss_stats_video_drafts"),
    "savepoint outage;",
    proof("outage"),
    exercise,
    "rollback to savepoint outage; release savepoint outage;",
    exercise,
    ...(local ? [proof("render"), proof("stats_render")] : []),
    proof("stats"),
    `do $$ begin
      if (select last_value from pg_temp.pilot_checks) <> ${local ? 116 : 115}
        or (select count(*) from boss_private.stats_reviews) <> 1 then
        raise exception 'Incomplete pilot proof';
      end if;
    end $$;
    select last_value as passed_assertions, 'Calvary Engage and Stats' as suite,
      (select count(*) from boss_private.stats_reviews) as reviews,
      (select count(*) from public.boss_bucks_wallets where household_id=pg_temp.pilot_id('household')) as wallets
    from pg_temp.pilot_checks;
rollback to savepoint before_pilot;
select last_value as completed_checks,
  to_regprocedure('public.boss_stats_video(uuid,jsonb)') is null as rolled_back,
  not exists (select from public.organizations where slug = 'engage-calvary-synthetic') as tenant_removed,
  not exists (select from auth.users where email like '%@engage-pilot.example.invalid') as identities_removed
from pg_temp.pilot_checks;
rollback;`,
  ].join("\n");
  if (!local) assert.doesNotMatch(sql, /^\\/m);
  process.stdout.write(sql);
}
void generate();
