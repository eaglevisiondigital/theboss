\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
set local timezone = 'UTC';
\ir phase7a/fixture.sql

create function pg_temp.submission(extra jsonb default '{}') returns jsonb language sql stable as $$
  select jsonb_build_object(
    'action', 'create', 'organization_id', pg_temp.f('org'), 'request_id', pg_temp.f('intake-create'),
    'intake', jsonb_build_object(
      'orgType', 'school_team', 'name', 'Synthetic Falcons', 'why', 'New nets for practice',
      'goal', 2400, 'purpose', 'designated', 'endsOn', current_date + 21, 'photo', null,
      'youtube', array['https://www.youtube.com/watch?v=abcdefghijk'], 'roster', array['Sam','Sam','Pat'],
      'support', array[10,25,75], 'board', jsonb_build_object('enabled', true, 'count', 30, 'step', 5)
    ) || extra
  )
$$;
create function pg_temp.control(op text, v int, extra jsonb default '{}')
returns jsonb language sql as $$
  select public.boss_intake_mutate(jsonb_build_object(
    'organization_id', pg_temp.f('org'), 'request_id', gen_random_uuid(), 'action', op,
    'id', pg_temp.fid('original'), 'version', v) || extra)
$$;
grant execute on function pg_temp.submission(jsonb), pg_temp.control(text, int, jsonb) to authenticated;

select pg_temp.check('private storage and narrow read gateway','ACL',
  not has_table_privilege('anon','boss_private.intake_pages','SELECT')
  and not has_table_privilege('authenticated','boss_private.intake_sets','SELECT')
  and not has_function_privilege('anon','public.boss_intake_read(uuid,uuid)','EXECUTE')
  and not has_function_privilege('anon','public.boss_intake_mutate(jsonb)','EXECUTE')
  and not has_function_privilege('service_role','public.boss_intake_mutate(jsonb)','EXECUTE')
  and (select bool_and(relrowsecurity) from pg_class where relnamespace = 'boss_private'::regnamespace
    and relname in ('intake_sets','intake_pages','intake_receipts')));

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.denied('active modules alone do not approve new pages',
  $$select public.boss_intake_mutate(pg_temp.submission())$$);
reset role;
update public.organization_modules set configuration = configuration || '{"intake_approved":true}'
where organization_id = pg_temp.f('org') and module_id = (select id from public.modules where key = 'fundraising');

set local role authenticated;
select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.f('auth-admin'),
  'role','authenticated','session_id',pg_temp.f('session-other-admin'))::text, true) as mismatched_session \gset
select pg_temp.denied('wrong session cannot read office', $$select public.boss_intake_read()$$, 'PT401');
select pg_temp.denied('wrong session cannot generate', $$select public.boss_intake_mutate(pg_temp.submission())$$, 'PT401');
select pg_temp.actor('coach');
select pg_temp.denied('team staff cannot create pages', $$select public.boss_intake_mutate(pg_temp.submission())$$);
select pg_temp.actor('admin');
select pg_temp.denied('reject cash instruction', $$select public.boss_intake_mutate(pg_temp.submission('{"personalCash":true}'))$$, 'PT422');
select pg_temp.denied('reject alternate purpose', $$select public.boss_intake_mutate(pg_temp.submission('{"purpose":"cash"}'))$$, 'PT422');
select pg_temp.denied('reject roster contacts', $$select public.boss_intake_mutate(pg_temp.submission('{"roster":["Pat","pat@example.invalid"]}'))$$, 'PT422');
select pg_temp.denied('reject invalid board', $$select public.boss_intake_mutate(pg_temp.submission('{"board":{"enabled":true,"count":50,"step":0}}'))$$, 'PT422');
select pg_temp.denied('reject extra fields on board', $$select public.boss_intake_mutate(pg_temp.submission('{"board":{"enabled":true,"count":50,"step":5,"start":1}}'))$$, 'PT422');
select pg_temp.denied('reject duplicate amounts', $$select public.boss_intake_mutate(pg_temp.submission('{"support":[25,25]}'))$$, 'PT422');
select pg_temp.denied('reject video from other origin', $$select public.boss_intake_mutate(pg_temp.submission('{"youtube":["https://example.invalid/watch?v=abcdefghijk"]}'))$$, 'PT422');
select pg_temp.denied('reject external photo', $$select public.boss_intake_mutate(pg_temp.submission('{"photo":"https://example.invalid/image.jpg"}'))$$, 'PT422');
select pg_temp.denied('reject empty roster', $$select public.boss_intake_mutate(pg_temp.submission('{"roster":[]}'))$$, 'PT422');
select pg_temp.denied('reject non-integer goal', $$select public.boss_intake_mutate(pg_temp.submission('{"goal":1.5}'))$$, 'PT422');
select pg_temp.denied('reject impossible date', $$select public.boss_intake_mutate(pg_temp.submission('{"endsOn":"2027-02-30"}'))$$, 'PT422');
select pg_temp.denied('reject expired date', $$select public.boss_intake_mutate(pg_temp.submission('{"endsOn":"2020-01-01"}'))$$, 'PT422');
select pg_temp.check('no set from any failed submission', 'INTAKE', public.boss_intake_read()->'sets' = '[]'::jsonb);

insert into fundraising_ids(label, id)
select 'original', (public.boss_intake_mutate(pg_temp.submission())->>'id')::uuid;
select pg_temp.check('exact replay returns original', 'INTAKE',
  (public.boss_intake_mutate(pg_temp.submission())->>'id')::uuid = pg_temp.fid('original'));
select pg_temp.denied('changed retry conflicts', $$select public.boss_intake_mutate(pg_temp.submission('{"goal":1}'))$$, 'PT409');
select pg_temp.check('one back office entry with all three pages', 'INTAKE',
  jsonb_array_length(p->'organizations') = 1 and jsonb_array_length(p->'sets') = 1
  and p #>> '{sets,0,id}' = pg_temp.fid('original')::text
  and p #>> '{sets,0,participantCount}' = '3')
from (select public.boss_intake_read() p) q;
select pg_temp.check('designated funds stay with their purpose', 'INTAKE',
  p->>'payoutRoute' = 'designated_purpose' and p->'personalCash' = 'false'::jsonb)
from (select public.boss_intake_read(null, pg_temp.fid('original')) p) q;

insert into fundraising_ids(label, id)
select 'camp', (public.boss_intake_mutate(pg_temp.submission('{"purpose":"camp","orgType":"individual","roster":["Tay"]}')
  || jsonb_build_object('request_id',gen_random_uuid()))->>'id')::uuid;
select pg_temp.check('camp goes through parent Boss Bucks to organization', 'INTAKE',
  p->>'payoutRoute' = 'parent_boss_bucks_then_organization' and p->'personalCash' = 'false'::jsonb)
from (select public.boss_intake_read(null, pg_temp.fid('camp')) p) q;

select pg_temp.actor('other-admin');
select pg_temp.denied('cross-org detail denied', $$select public.boss_intake_read(null, pg_temp.fid('original'))$$, 'PT404');
select pg_temp.denied('cross-org mutation denied', $$select pg_temp.control('pause',1)$$);
reset role;

set local role anon;
select pg_temp.check('distinct URLs even with duplicate public names', 'INTAKE',
  p #>> '{intake,name}' = 'Synthetic Falcons' and jsonb_array_length(p->'participants') = 3
  and p #>> '{participants,0,id}' <> p #>> '{participants,1,id}'
  and p #>> '{participants,0,name}' = p #>> '{participants,1,name}'
  and p #>> '{participants,2,name}' = 'Pat'
  and p::text !~ 'organizationId|created_by|roster|payoutRoute|personalCash')
from (select public.boss_intake_public(pg_temp.fid('original')) p) q;
insert into fundraising_ids(label, id) select 'participant',
  (public.boss_intake_public(pg_temp.fid('original')) #>> '{participants,2,id}')::uuid;
select pg_temp.check('participant URL returns just the selected participant', 'INTAKE',
  jsonb_array_length(p->'participants') = 1 and p #>> '{participants,0,name}' = 'Pat')
from (select public.boss_intake_public(pg_temp.fid('original'),pg_temp.fid('participant')) p) q;
select pg_temp.denied('participant URLs are bound to a set',
  $$select public.boss_intake_public(pg_temp.fid('camp'),pg_temp.fid('participant'))$$, 'PT404');
reset role;

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.control('pause',1);
select pg_temp.denied('pause hides org', $$select public.boss_intake_public(pg_temp.fid('original'))$$, 'PT404');
select pg_temp.denied('pause hides participants', $$select public.boss_intake_public(pg_temp.fid('original'),pg_temp.fid('participant'))$$, 'PT404');
select pg_temp.denied('stale command cannot end a set', $$select pg_temp.control('end',1)$$, 'PT409');
select pg_temp.control('resume',2);
select pg_temp.denied('extension cannot shorten', $$select pg_temp.control('extend',3,jsonb_build_object('endsOn',current_date+2))$$, 'PT422');
select pg_temp.control('extend',3,jsonb_build_object('endsOn',current_date+60));
select pg_temp.check('extension applies to all pages', 'INTAKE',
  public.boss_intake_public(pg_temp.fid('original'))->>'endsOn' = (current_date+60)::text
  and public.boss_intake_public(pg_temp.fid('original'),pg_temp.fid('participant'))->>'endsOn' = (current_date+60)::text);
insert into fundraising_ids(label, id) select 'copy', (pg_temp.control('duplicate',4)->>'id')::uuid;
select pg_temp.check('copy has a new set and independent page IDs', 'INTAKE',
  c->>'id' <> p->>'id' and c->'intake' = p->'intake'
  and c #>> '{participants,2,id}' <> p #>> '{participants,2,id}')
from (select public.boss_intake_public(pg_temp.fid('copy')) c, public.boss_intake_public(pg_temp.fid('original')) p) q;
select pg_temp.control('end',4);
select pg_temp.denied('end hides all pages', $$select public.boss_intake_public(pg_temp.fid('original'))$$, 'PT404');
select pg_temp.denied('end is final', $$select pg_temp.control('resume',5)$$, 'PT409');
select pg_temp.check('copy unaffected by end', 'INTAKE', public.boss_intake_public(pg_temp.fid('copy'))->>'status' = 'active');
reset role;

update public.organizations set status = 'suspended' where id = pg_temp.f('org');
set local role anon;
select pg_temp.denied('suspension immediately hides active org links', $$select public.boss_intake_public(pg_temp.fid('copy'))$$, 'PT404');
reset role;
update public.organizations set status = 'active' where id = pg_temp.f('org');
update public.organization_modules set configuration = configuration - 'intake_approved'
  where organization_id = pg_temp.f('org');
set local role authenticated;
select pg_temp.denied('approval revocation hides active links', $$select public.boss_intake_public(pg_temp.fid('copy'))$$, 'PT404');
select pg_temp.denied('approval revocation rejects retries', $$select public.boss_intake_mutate(pg_temp.submission())$$);
reset role;

select pg_temp.check('single exact series of writes, no roster in audit events', 'INTAKE',
  (select count(*) = 3 from boss_private.intake_sets)
  and (select count(*) = 7 from boss_private.intake_pages)
  and (select count(*) = 7 and bool_and(after_data::text !~ 'roster|Sam|Pat|photo') from public.audit_events where action like 'intake.%')
  and not exists (select from public.fundraising_intents));
select count(*) passed_assertions from pg_temp.phase5a_assertions;
rollback;
