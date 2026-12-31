// Run from repo root with @electric-sql/pglite@0.6.4 installed beside this
// script (or copy script into a temporary npm prefix). No remote connection.
// Exercise the real campaign DDL and mutation with isolated authority fixtures.
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";

const sql = name => readFileSync("supabase/migrations/" + name + ".sql", "utf8");
const db = new PGlite();
const core = sql("20261007000429_phase7a_fundraising_core");
const operations = sql("20261007000446_phase7a_fundraising_operations");
const org = crypto.randomUUID();
await db.exec(`
create schema boss_private;
create table public.people(id uuid primary key);
create table public.organizations(id uuid primary key);
insert into public.people values(gen_random_uuid());
insert into public.organizations values('${org}');
create table public.fundraising_fundraisers(id uuid, person_id uuid);
create table public.money_boards(id uuid);
create table public.participants(id uuid);
create table public.fundraising_shares(id uuid);
${core.slice(core.indexOf("create table public.fundraising_campaigns"),core.indexOf("create table public.fundraising_targets"))}
${core.match(/create table boss_private.fundraising_receipts.*?;/)[0]}
create function boss_private.games_require_live_auth() returns void language sql as 'select';
create function boss_private.current_person_id() returns uuid language sql as 'select id from public.people';
create function boss_private.athlete_input(jsonb,text[],text[]) returns void language sql as 'select';
create function boss_private.athlete_uuid(jsonb,text) returns uuid language sql as 'select ($1->>$2)::uuid';
create function boss_private.fundraising_fence(uuid,uuid,uuid default null) returns void language sql as 'select';
create function boss_private.fundraising_module(uuid,text) returns boolean language sql as 'select true';
create function boss_private.fundraising_reward_valid(jsonb,text) returns boolean language sql as 'select true';
create function boss_private.fundraising_role(uuid,text,uuid) returns boolean language sql as
$$select $2 <> 'fundraising.publish' or current_setting('test.publisher')='yes'$$;
create function boss_private.fundraising_audit(uuid,uuid,uuid,text,uuid,jsonb) returns void language sql as 'select';
${operations.slice(0,operations.indexOf("create function public.boss_fundraising_mutate"))}
${sql("20261230010000_fundraising_launch")}
set test.publisher='no';
`);
const run = async command => (await db.query("select boss_private.fundraising_mutate($1) as result",[JSON.stringify(command)])).rows[0].result;
const create = launch_mode => ({action:"campaign.create", request_id:crypto.randomUUID(),input:{
  name:"Local", organization_id:org, currency:"USD", goal_minor:1000, scope:"organization",
  starts_at:"2020-01-01", ends_at:"2099-01-01", launch_mode
}});
test("unauthorized immediate launch rolls creation back",async()=>{
  await assert.rejects(run(create("immediate")), {code:"PT403"});
  assert.equal((await db.query("select * from fundraising_campaigns")).rows.length,0);
});
test("approval stays private until publisher acts",async()=>{
  const draft = await run(create("approval"));
  const publish = {action:"campaign.publish",request_id:crypto.randomUUID(),input:{campaign_id:draft.campaign_id,expected_version:draft.version}};
  await assert.rejects(run(publish),{code:"PT403"});
  assert.deepEqual((await db.query("select status,public_visible from fundraising_campaigns")).rows,[{status:"draft",public_visible:false}]);
  await db.exec("set test.publisher='yes'");
  assert.equal((await run(publish)).status,"active");
});
test("immediate launch uses server time and replays safely",async()=>{
  const command = create("immediate");
  delete command.input.starts_at;
  const first = await run(command);
  assert.equal(first.status,"active");
  assert.deepEqual(await run(command),{...first,replayed:true});
  command.input.launch_mode="approval";
  await assert.rejects(run(command),{code:"PT409"});
});
test.after(() => db.close());
