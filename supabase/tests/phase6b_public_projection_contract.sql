-- Exact field and tenant boundaries for the proposed public inventory.
begin;
\ir phase6b/fixture.sql

update public.organization_modules set configuration=configuration||
  '{"organization_calendar":true,"team_calendar":true,"public_schedules":true,"recurrence":true}'
where organization_id in (pg_temp.f('org'),pg_temp.f('other-org'))
  and module_id=(select id from public.modules where key='calendar');
insert into public.organization_modules(organization_id,module_id,status,configuration,starts_at)
select pg_temp.f(tenant),id,'active','{"registration":true}',now()-interval '1 day'
from public.modules cross join unnest(array['org','other-org']) tenant where key='registration';
update public.teams set visibility='public'
where id in (pg_temp.f('falcons'),pg_temp.f('wildcats'),pg_temp.f('other-team'));
update public.events set visibility='public',publication_state='published'
where id in (pg_temp.f('event-practice'),pg_temp.f('event-recurring'),pg_temp.f('event-other'));
update public.events set visibility='public' where id=pg_temp.f('event-denial');
update public.events set visibility='authenticated',publication_state='published' where id=pg_temp.f('event-calendar');
update public.events set visibility='restricted',publication_state='published' where id=pg_temp.f('event-history');
update public.events set visibility='private',publication_state='published' where id=pg_temp.f('event-neutral');
update public.events set publication_state='published' where id=pg_temp.f('event-internal');

insert into public.venues(id,organization_id,name,address_line1,instructions,is_public,created_by_person_id,updated_by_person_id)
values (pg_temp.f('projection-venue'),pg_temp.f('org'),'Synthetic public venue','Synthetic private address',
        'Synthetic private instructions',true,pg_temp.f('admin'),pg_temp.f('admin')),
       (pg_temp.f('projection-foreign-venue'),pg_temp.f('other-org'),'Synthetic other venue',null,
        null,true,pg_temp.f('other-admin'),pg_temp.f('other-admin'));
insert into public.venue_resources(id,organization_id,venue_id,name,is_public,created_by_person_id,updated_by_person_id)
values (pg_temp.f('projection-resource'),pg_temp.f('org'),pg_temp.f('projection-venue'),
        'Synthetic public space',true,pg_temp.f('admin'),pg_temp.f('admin'));
update public.events set venue_id=pg_temp.f('projection-venue'),resource_id=pg_temp.f('projection-resource')
where id=pg_temp.f('event-recurring');
update public.events set venue_id=pg_temp.f('projection-foreign-venue') where id=pg_temp.f('event-other');
insert into public.event_occurrence_exceptions(organization_id,event_id,occurrence_key,instructions,created_by_person_id,updated_by_person_id)
select organization_id,id,to_char(start_at+interval '1 day','YYYY-MM-DD"T"HH24:MI:SS'),
  'Synthetic private exception instructions',pg_temp.f('admin'),pg_temp.f('admin')
from public.events where id=pg_temp.f('event-recurring');
insert into public.event_targets(organization_id,event_id,target_type,target_id)
values (pg_temp.f('org'),pg_temp.f('event-recurring'),'team',pg_temp.f('tigers'));

insert into public.registration_offerings(id,organization_id,title,scope_type,scope_id,status,visibility,
  opens_at,closes_at,created_by_person_id,updated_by_person_id)
select pg_temp.f(tenant||'-projection-offering'),pg_temp.f(tenant),'Synthetic '||tenant||' registration',
  'organization',pg_temp.f(tenant),'published','authenticated',now()-interval '1 day',now()+interval '1 day',
  pg_temp.f(actor),pg_temp.f(actor) from (values ('org','admin'),('other-org','other-admin')) a(tenant,actor);

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.rb('policy.activate',jsonb_build_object('edition_id',pg_temp.rb_id('edition'),
  'configuration',pg_temp.rb_policy(),'reason','Synthetic projection contract'),'projection-policy');
select pg_temp.rb('ranking.rebuild',pg_temp.rb_q());
reset role;

-- Model valid and invalid source assignments entirely within the disposable fixture.
insert into boss_private.engage_widgets(id,organization_id,kind,source_id,website_origin,published_by,revoked_at)
values (pg_temp.f('projection-schedule'),pg_temp.f('org'),'schedule',null,'https://sports.example.org',pg_temp.f('admin'),null),
       (pg_temp.f('projection-standings'),pg_temp.f('org'),'standings',pg_temp.rb_id('edition'),'https://sports.example.org',pg_temp.f('admin'),null),
       (pg_temp.f('projection-registration'),pg_temp.f('org'),'registration',pg_temp.f('org-projection-offering'),'https://sports.example.org',pg_temp.f('admin'),null),
       (pg_temp.f('projection-other-schedule'),pg_temp.f('other-org'),'schedule',null,'https://other.example.org',pg_temp.f('other-admin'),null),
       (pg_temp.f('projection-other-registration'),pg_temp.f('other-org'),'registration',pg_temp.f('other-org-projection-offering'),'https://other.example.org',pg_temp.f('other-admin'),null),
       (pg_temp.f('projection-foreign-registration'),pg_temp.f('org'),'registration',pg_temp.f('other-org-projection-offering'),'https://sports.example.org',pg_temp.f('admin'),null),
       (pg_temp.f('projection-foreign-standings'),pg_temp.f('other-org'),'standings',pg_temp.rb_id('edition'),'https://other.example.org',pg_temp.f('other-admin'),null),
       (pg_temp.f('projection-revoked'),pg_temp.f('org'),'schedule',null,'https://sports.example.org',pg_temp.f('admin'),now());

create function pg_temp.exact_keys(payload jsonb, expected text[]) returns boolean
language sql immutable security invoker set search_path=pg_catalog as $$
  select jsonb_typeof(payload)='object' and payload ?& expected
    and (select count(*) from jsonb_object_keys(payload))=cardinality(expected)
$$;
create function pg_temp.schedule_query(tenant text) returns jsonb
language sql stable security invoker set search_path=pg_catalog as $$
  select jsonb_build_object('organization_id',pg_temp.f(tenant),'from',now(),'to',now()+interval '32 days')
$$;
create function pg_temp.check_calendar_projection() returns void
language plpgsql security invoker set search_path=pg_catalog as $$
declare
  query jsonb := pg_temp.schedule_query('org');
  affiliate jsonb := pg_temp.schedule_query('other-org');
  schedule jsonb := public.boss_calendar_public_read(query);
  occurrence jsonb;
  role_name text := current_user;
begin
  perform pg_temp.check(role_name||' schedule wrapper and helper agree','PROJECTOR',
    schedule=boss_calendar_public.read_schedule(query));
  perform pg_temp.check(role_name||' exact schedule result and range keys','PROJECTOR',
    pg_temp.exact_keys(schedule,array['range','occurrences'])
    and pg_temp.exact_keys(schedule->'range',array['from','to']));
  perform pg_temp.check(role_name||' only explicitly published same-tenant occurrences','PROJECTOR',
    (select array_agg(x->>'title' order by x->>'title') from jsonb_array_elements(schedule->'occurrences') x)
      =array['Synthetic Game Center practice','Synthetic Game Center recurring',
             'Synthetic Game Center recurring','Synthetic Game Center recurring']
    and (select bool_and(x->>'organization_id'=pg_temp.f('org')::text)
         from jsonb_array_elements(schedule->'occurrences') x)
    and (select array_agg(x->>'event_id')
         from jsonb_array_elements(public.boss_calendar_public_read(affiliate)->'occurrences') x)
      =array[pg_temp.f('event-other')::text]);
  perform pg_temp.check(role_name||' foreign team and venue filters return no rows','PROJECTOR',
    public.boss_calendar_public_read(query||jsonb_build_object('team_id',pg_temp.f('other-team')))->'occurrences'='[]'::jsonb
    and public.boss_calendar_public_read(query||jsonb_build_object('location_id',pg_temp.f('projection-foreign-venue')))->'occurrences'='[]'::jsonb);
  select x into occurrence from jsonb_array_elements(schedule->'occurrences') x
  where x->>'event_id'=pg_temp.f('event-recurring')::text limit 1;
  perform pg_temp.check(role_name||' exact occurrence and nested public object keys','PROJECTOR',
    pg_temp.exact_keys(occurrence,array['event_id','organization_id','title','event_type_key','occurrence_key','start_at',
      'end_at','timezone','all_day','status','targets','venue','resource','game'])
    and jsonb_array_length(occurrence->'targets')=1
    and pg_temp.exact_keys(occurrence->'targets'->0,array['target_type','target_id','label'])
    and occurrence->'targets'->0->>'target_id'=pg_temp.f('falcons')::text
    and pg_temp.exact_keys(occurrence->'venue',array['id','name','timezone'])
    and occurrence->'venue'->>'id'=pg_temp.f('projection-venue')::text
    and pg_temp.exact_keys(occurrence->'resource',array['id','name'])
    and occurrence->'resource'->>'id'=pg_temp.f('projection-resource')::text
    and pg_temp.exact_keys(occurrence->'game',array['external_opponent_name','home_away','game_status']));
  perform pg_temp.check(role_name||' no raw event rows for unrelated request','PROJECTOR',
    case when role_name='anon' then not has_table_privilege('anon','public.events','SELECT')
      else not exists (select 1 from public.events where id=pg_temp.f('event-recurring')) end);
end
$$;

create function pg_temp.check_widget_projection() returns void
language plpgsql security invoker set search_path=pg_catalog as $$
declare
  kind text;
  payload jsonb;
  expected_item_keys text[];
  role_name text := current_user;
begin
  for kind,expected_item_keys in values ('schedule',array['label','start','status']),
    ('standings',array['label','rank','wins','losses','ties']),
    ('registration',array['label','start','end','offering_id']) loop
    payload:=public.boss_engage_widget_public(pg_temp.f('projection-'||kind));
    perform pg_temp.check(role_name||' exact '||kind||' widget payload','PROJECTOR',
      pg_temp.exact_keys(payload,array['origin','organization_id','kind','label','items'])
      and payload=boss_calendar_public.engage_widget_public(pg_temp.f('projection-'||kind))
      and payload->>'organization_id'=pg_temp.f('org')::text and payload->>'kind'=kind
      and payload->>'origin'='https://sports.example.org'
      and jsonb_array_length(payload->'items')>0
      and (select bool_and(pg_temp.exact_keys(item,expected_item_keys)) from jsonb_array_elements(payload->'items') item));
    perform pg_temp.check(role_name||' '||kind||' widget provenance','PROJECTOR',case kind
      when 'schedule' then
        (select array_agg(item->>'label' order by item->>'label') from jsonb_array_elements(payload->'items') item)
          =array['Synthetic Game Center practice','Synthetic Game Center recurring',
                 'Synthetic Game Center recurring','Synthetic Game Center recurring']
      when 'standings' then payload->'items' @> '[{"label":"Synthetic Falcons","rank":1}]'
        and (select bool_and(item->>'label' in ('Synthetic Falcons','Synthetic Wildcats')) from jsonb_array_elements(payload->'items') item)
      else jsonb_array_length(payload->'items')=1 and payload->'items'->0->>'offering_id'=pg_temp.f('org-projection-offering')::text
      end);
  end loop;
  perform pg_temp.check(role_name||' other tenant published sources are independent','PROJECTOR',
    public.boss_engage_widget_public(pg_temp.f('projection-other-schedule'))->'items' @> '[{"label":"Synthetic Game Center other"}]'
    and public.boss_engage_widget_public(pg_temp.f('projection-other-registration'))->'items'->0->>'offering_id'
      =pg_temp.f('other-org-projection-offering')::text);
  perform pg_temp.check(role_name||' foreign, revoked, and missing widgets return no projection','PROJECTOR',
    (select bool_and(public.boss_engage_widget_public(pg_temp.f(id)) is null
       and boss_calendar_public.engage_widget_public(pg_temp.f(id)) is null)
     from unnest(array['projection-foreign-registration','projection-foreign-standings','projection-revoked','projection-missing']) id));
end
$$;

grant execute on function pg_temp.exact_keys(jsonb,text[]),pg_temp.schedule_query(text),
  pg_temp.check_calendar_projection(),pg_temp.check_widget_projection() to anon,authenticated;

set local role anon;
select pg_temp.check_calendar_projection();
select pg_temp.check_widget_projection();
reset role;
set local role authenticated;
select pg_temp.actor('other-admin');
select pg_temp.check_calendar_projection();
select pg_temp.check_widget_projection();
reset role;

-- The organization and team calendar switches independently close their target scopes.
update public.event_targets set target_type='organization',target_id=pg_temp.f('org')
where event_id=pg_temp.f('event-practice');
update public.organization_modules set configuration=configuration||'{"team_calendar":false}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='calendar');
set local role anon;
select pg_temp.check('team switch hides team events and keeps organization events','PROJECTOR',
  (select array_agg(x->>'event_id')
   from jsonb_array_elements(public.boss_calendar_public_read(pg_temp.schedule_query('org'))->'occurrences') x)
   =array[pg_temp.f('event-practice')::text]);
reset role;
update public.organization_modules set configuration=configuration||'{"team_calendar":true,"organization_calendar":false}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='calendar');
update public.events set recurrence='{"frequency":"daily","interval":1,"count":2}'
where id=pg_temp.f('event-recurring');
set local role authenticated;
select pg_temp.actor('other-admin');
select pg_temp.check('organization switch hides organization events and recurrence shortening removes a slot','PROJECTOR',
  (select array_agg(x->>'event_id')
   from jsonb_array_elements(boss_calendar_public.read_schedule(pg_temp.schedule_query('org'))->'occurrences') x)
   =array[pg_temp.f('event-recurring')::text,pg_temp.f('event-recurring')::text]);
reset role;
update public.organization_modules set configuration=configuration||'{"organization_calendar":true}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='calendar');

-- Change eligibility without changing the projector code or bypassing request roles.
update public.venue_resources set is_public=false where id=pg_temp.f('projection-resource');
update public.venues set status='inactive' where id=pg_temp.f('projection-foreign-venue');
update public.teams set status='inactive' where id=pg_temp.f('falcons');
set local role anon;
select pg_temp.check('inactive team/venue and private resource metadata withheld','PROJECTOR',
  (select bool_and(x->'resource'='null' and x->'targets'='[]'::jsonb)
   from jsonb_array_elements(public.boss_calendar_public_read(pg_temp.schedule_query('org'))->'occurrences') x
   where x->>'event_id'=pg_temp.f('event-recurring')::text)
  and public.boss_calendar_public_read(pg_temp.schedule_query('other-org'))->'occurrences'->0->'venue'='null');
select pg_temp.check('inactive standings participant suppresses standings','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-standings'))->'items'='[]'::jsonb);
reset role;
update public.teams set status='active' where id=pg_temp.f('falcons');
update public.ranking_scopes set valid_until=clock_timestamp()-interval '1 second' where edition_id=pg_temp.rb_id('edition');
update public.organization_modules set configuration=configuration||'{"registration":false}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='registration');
set local role anon;
select pg_temp.check('stale published standings generation yields no rows','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-standings'))->'items'='[]'::jsonb);
select pg_temp.check('disabled registration feature yields no widget','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-registration')) is null);
reset role;
update public.organization_modules set configuration=configuration||'{"registration":true}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='registration');
update public.ranking_scopes set target_generation=target_generation+1, valid_until=null
where edition_id=pg_temp.rb_id('edition');
update public.registration_offerings set closes_at=now()-interval '1 second' where id=pg_temp.f('org-projection-offering');
update public.organization_modules set configuration=configuration||'{"public_schedules":false}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='calendar');
set local role authenticated;
select pg_temp.actor('other-admin');
select pg_temp.check('public schedules switch closes both projections','PROJECTOR',
  public.boss_calendar_public_read(pg_temp.schedule_query('org'))->'occurrences'='[]'
  and public.boss_engage_widget_public(pg_temp.f('projection-schedule')) is null);
select pg_temp.check('unpublished standings generation yields no rows','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-standings'))->'items'='[]'::jsonb);
select pg_temp.check('closed registration window yields no widget','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-registration')) is null);
reset role;

update public.organizations set status='inactive' where id=pg_temp.f('other-org');
update public.registration_offerings set status='draft',closes_at=now()+interval '1 day'
where id=pg_temp.f('org-projection-offering');
update public.organization_modules set ends_at=now()-interval '1 second'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='sports');
set local role anon;
select pg_temp.check('inactive organization yields no widget','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-other-schedule')) is null);
select pg_temp.check('unpublished offering yields no widget','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-registration')) is null);
select pg_temp.check('inactive sports module yields no standings widget','PROJECTOR',
  public.boss_engage_widget_public(pg_temp.f('projection-standings')) is null);
reset role;

select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
