-- Verify all widget projections against real synthetic data and anonymous role isolation.
begin;
\ir phase6b/fixture.sql

update public.organization_modules set configuration=configuration||'{"public_schedules":true}'
where organization_id=pg_temp.f('org') and module_id=(select id from public.modules where key='calendar');
insert into public.organization_modules(organization_id,module_id,status,configuration,starts_at)
select pg_temp.f('org'),id,'active','{"registration":true}',now()-interval '1 day' from public.modules where key='registration';
update public.teams set visibility='public' where id in(pg_temp.f('falcons'),pg_temp.f('wildcats'));
update public.events set visibility='public',publication_state='published' where id=pg_temp.f('event-practice');
insert into public.registration_offerings(id,organization_id,title,scope_type,scope_id,status,visibility,created_by_person_id,updated_by_person_id)
values (pg_temp.f('widget-registration'),pg_temp.f('org'),'Synthetic registration','organization',pg_temp.f('org'),'published',
  'authenticated',pg_temp.f('admin'),pg_temp.f('admin'));

create temp table widgets(kind text primary key,id uuid not null);
grant select,insert on widgets to authenticated;
grant select on widgets to anon;

create function pg_temp.publish_widget(kind text, source uuid default null) returns uuid language sql as $$
 select (public.boss_engage_widget_admin(jsonb_build_object('operation','publish','organization_id',pg_temp.f('org'),
   'kind',kind,'origin','https://sports.example.org','source_id',source))->>'id')::uuid;
$$;
grant execute on function pg_temp.publish_widget(text,uuid) to authenticated;
set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.rb('policy.activate',jsonb_build_object('edition_id',pg_temp.rb_id('edition'),'configuration',pg_temp.rb_policy(),
  'reason','Synthetic widget standings policy'),'widget-policy');
select pg_temp.rb('ranking.rebuild',pg_temp.rb_q());
insert into widgets values ('schedule',pg_temp.publish_widget('schedule')),
 ('standings',pg_temp.publish_widget('standings',pg_temp.rb_id('edition'))),
 ('registration',pg_temp.publish_widget('registration',pg_temp.f('widget-registration')));

select pg_temp.actor('other-admin');
select pg_temp.denied('another organization cannot revoke a widget',format('select public.boss_engage_widget_admin(%L::jsonb)',
  jsonb_build_object('operation','revoke','organization_id',pg_temp.f('other-org'),'widget_id',(select id from widgets where kind='schedule'))));
reset role;

set local role anon;
select pg_temp.check('public schedule widget contains published event and excludes private schedule','WIDGET SCHEDULE',
  public.boss_engage_widget_public((select id from widgets where kind='schedule'))->'items'
    @> '[{"label":"Synthetic Game Center practice"}]'::jsonb
  and not (public.boss_engage_widget_public((select id from widgets where kind='schedule'))->'items'
    @> '[{"label":"Synthetic Game Center internal"}]'::jsonb));
select pg_temp.check('standings widget publishes public-team win loss totals','WIDGET STANDINGS',
  public.boss_engage_widget_public((select id from widgets where kind='standings'))->'items'
    @> '[{"rank":1,"label":"Synthetic Falcons","wins":1,"losses":0,"ties":0}]'::jsonb);
select pg_temp.check('registration widget projects title and offering with no applicant fields','WIDGET REGISTRATION',
  public.boss_engage_widget_public((select id from widgets where kind='registration'))->'items'
    @> jsonb_build_array(jsonb_build_object('label','Synthetic registration','offering_id',pg_temp.f('widget-registration')))
  and not (public.boss_engage_widget_public((select id from widgets where kind='registration'))->'items'->0
    ?| array['person','answers','payment','household','participant']));
select pg_temp.check('anon still lacks private schema usage','WIDGET ISOLATION', not has_schema_privilege('anon','boss_private','usage'));
reset role;

update public.teams set visibility='member' where id=pg_temp.f('wildcats');
set local role anon;
select pg_temp.check('a private entrant hides standings rather than inferring it by rank','WIDGET ISOLATION',
  public.boss_engage_widget_public((select id from widgets where kind='standings'))->'items'='[]'::jsonb);
reset role;

set local role authenticated;
select pg_temp.actor('admin');
select public.boss_engage_widget_admin(jsonb_build_object('operation','revoke','organization_id',pg_temp.f('org'),
  'widget_id',(select id from widgets where kind='schedule')));
set local role anon;
select pg_temp.check('revoked schedule widget disappears immediately','WIDGET ISOLATION',
  public.boss_engage_widget_public((select id from widgets where kind='schedule')) is null);
reset role;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
