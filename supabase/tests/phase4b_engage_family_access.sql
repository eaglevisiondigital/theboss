-- Synthetic viewer and commercial-role isolation. All rows roll back.
begin;
create temp table e5_checks (label text primary key) on commit drop;
create temp table e5_invites (label text primary key, id uuid not null) on commit drop;
grant select, insert on e5_checks, e5_invites to authenticated;

create function pg_temp.e5(label text) returns uuid language sql immutable as $$ select md5('wave2-e5:' || label)::uuid $$;
create function pg_temp.actor(label text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.e5('auth-' || label),
    'role', 'authenticated', 'is_anonymous', false, 'session_id', pg_temp.e5('session-' || label))::text, true)
$$;
create function pg_temp.expect(label text, passed boolean) returns void language plpgsql as $$
begin
  if passed is distinct from true then raise exception 'FAIL: %', label; end if;
  insert into pg_temp.e5_checks values (label);
end $$;
create function pg_temp.denied(label text, command text, state text default 'PT403') returns void language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate <> state then raise; end if;
    perform pg_temp.expect(label, true);
    return;
  end;
  raise exception 'FAIL: %', label;
end $$;
create function pg_temp.invite(label text) returns uuid language sql stable as $$
  select id from pg_temp.e5_invites where e5_invites.label = $1
$$;
grant execute on function pg_temp.e5(text), pg_temp.actor(text), pg_temp.expect(text,boolean),
  pg_temp.denied(text,text,text), pg_temp.invite(text) to authenticated;

insert into public.people(id, display_name, date_of_birth)
select pg_temp.e5(label), 'Synthetic ' || label,
  case label when 'unknown' then null when 'child' then current_date - 3650 else date '1970-01-01' end
from unnest(array['guardian','child','grandparent','family','outsider','merchant','network','unknown','staff']) label;
insert into auth.users(id,email,email_confirmed_at)
select pg_temp.e5('auth-' || label), label || '@viewer.example.invalid', now() - interval '2 days'
from unnest(array['guardian','grandparent','family','outsider','merchant','network','unknown','staff']) label;
insert into auth.sessions(id,user_id)
select pg_temp.e5('session-' || label), pg_temp.e5('auth-' || label)
from unnest(array['guardian','grandparent','family','outsider','merchant','network','unknown','staff']) label;
insert into public.user_accounts(auth_user_id,person_id,account_status)
select pg_temp.e5('auth-' || label), pg_temp.e5(label), 'active'
from unnest(array['guardian','grandparent','family','outsider','merchant','network','unknown','staff']) label;

insert into public.households(id,name) values (pg_temp.e5('home'),'Synthetic Family'), (pg_temp.e5('elsewhere'),'Synthetic Other');
insert into public.household_memberships(id,household_id,person_id,relationship_type,starts_at)
select pg_temp.e5('member-' || label), pg_temp.e5(household), pg_temp.e5(label), relationship, now() - interval '2 days'
from (values ('home','guardian','guardian'), ('home','child','child'), ('home','grandparent','grandparent'),
  ('home','family','member'), ('home','merchant','member'), ('home','network','member'),
  ('home','unknown','member'), ('elsewhere','outsider','member'))
  as household_people(household,label,relationship);
insert into public.guardian_relationships(id,guardian_person_id,dependent_person_id,authority_status,
  can_manage_profile,can_receive_communications,verified_at,starts_at)
values (pg_temp.e5('authority'),pg_temp.e5('guardian'),pg_temp.e5('child'),'active',true,true,now() - interval '1 day',now() - interval '2 days');

insert into public.merchant_markets(id,country,region,market)
values (pg_temp.e5('market'),'US','Synthetic','E5 fixture');
insert into public.merchants(id,name,category,primary_market_id,created_by)
values (pg_temp.e5('business'),'Synthetic business','retail',pg_temp.e5('market'),pg_temp.e5('merchant'));
insert into public.merchant_access_assignments(merchant_id,person_id,role_id,starts_at,granted_by)
select pg_temp.e5('business'),pg_temp.e5('merchant'),r.id,now() - interval '2 days',pg_temp.e5('merchant')
from public.roles r where r.key = 'merchant_owner';
insert into public.role_assignments(person_id,role_id,scope_type,starts_at)
select pg_temp.e5('network'),r.id,'platform',now() - interval '2 days'
from public.roles r where r.key = 'merchant_network_staff';

insert into public.organizations(id,name,slug) values(pg_temp.e5('org'),'Synthetic league','wave2-e5-league');
insert into public.teams(id,organization_id,name,slug,status,visibility)
select pg_temp.e5(label),pg_temp.e5('org'),name,'wave2-e5-' || label,'active',visibility
from (values ('owls','Owls','public'),('private-owls','Private Owls','private'),
  ('unpublished-team','Unpublished','public'),('sibling','Sibling','private')) t(label,name,visibility);
insert into public.participants(id,person_id,participant_type) values (pg_temp.e5('participant'),pg_temp.e5('child'),'athlete');
insert into public.team_memberships(organization_id,team_id,person_id,participant_id,membership_type,starts_at)
select pg_temp.e5('org'),pg_temp.e5(t),pg_temp.e5('child'),pg_temp.e5('participant'),'athlete',now() - interval '2 days'
from unnest(array['owls','private-owls']) t;
insert into public.organization_modules(organization_id,module_id,status,configuration,starts_at)
select pg_temp.e5('org'),id,'active',case when key = 'calendar' then '{"public_schedules":true,"team_calendar":true}'
  else '{"communications":true,"guardian_visibility":true}' end::jsonb, now() - interval '2 days'
from public.modules where key in ('calendar','messaging');
insert into public.role_assignments(person_id,role_id,scope_type,scope_id,organization_id,starts_at)
select pg_temp.e5('staff'),r.id,'organization',pg_temp.e5('org'),pg_temp.e5('org'),now() - interval '2 days'
from public.roles r where r.key = 'organization_administrator';
insert into public.events(id,organization_id,title,instructions,event_type_key,start_at,end_at,status,visibility,
  publication_state,published_at,created_by_person_id,updated_by_person_id)
select pg_temp.e5(event_name),pg_temp.e5('org'),event_name,'Private instructions','practice',date_trunc('second', now()) + interval '2 days',
  date_trunc('second', now()) + interval '2 days 1 hour','scheduled',visibility,publication,
  case when publication = 'published' then now() else null end,pg_temp.e5('staff'),pg_temp.e5('staff')
from (values ('viewer-practice','member','published'), ('public-practice','public','published'),
  ('private-practice','private','published'), ('unpublished-practice','member','unpublished'),
  ('sibling-practice','member','published')) events(event_name,visibility,publication);
insert into public.event_targets(organization_id,event_id,target_type,target_id)
select pg_temp.e5('org'),pg_temp.e5(event_name),'team',pg_temp.e5(team)
from (values ('viewer-practice','private-owls'),('public-practice','owls'),('private-practice','private-owls'),
  ('unpublished-practice','private-owls'),('sibling-practice','sibling')) events(event_name,team);

select pg_temp.expect('anonymous and payment workers have no household viewer RPC access',
  not has_function_privilege('anon','public.boss_engage_family_viewers(text,uuid,uuid,uuid)','EXECUTE')
    and not has_function_privilege('boss_payment_worker','public.boss_engage_family_viewers(text,uuid,uuid,uuid)','EXECUTE'));
set local role authenticated;
select pg_temp.actor('guardian');
select pg_temp.expect('verified guardian sees only the authorized dependent and two known-adult family recipients',
  jsonb_array_length(public.boss_engage_family_viewers('read')->'subjects') = 1 and
  jsonb_array_length(public.boss_engage_family_viewers('read')#>'{subjects,0,recipients}') = 2);
select pg_temp.expect('recipient picker omits contact data',
  public.boss_engage_family_viewers('read')::text !~ '@|email|date_of_birth');
select pg_temp.denied('same last name would not establish an out-of-household relationship',
  $test$select public.boss_engage_family_viewers('issue', null, pg_temp.e5('member-child'), pg_temp.e5('member-outsider'))$test$);
select pg_temp.denied('unknown age fails closed for the viewer pathway',
  $test$select public.boss_engage_family_viewers('issue', null, pg_temp.e5('member-child'), pg_temp.e5('member-unknown'))$test$);
select pg_temp.denied('guardian cannot invite a merchant to the private view even with existing household membership',
  $test$select public.boss_engage_family_viewers('issue', null, pg_temp.e5('member-child'), pg_temp.e5('member-merchant'))$test$);
insert into pg_temp.e5_invites values ('old', (public.boss_engage_family_viewers('issue', null,
  pg_temp.e5('member-child'), pg_temp.e5('member-grandparent'))->>'id')::uuid);
insert into pg_temp.e5_invites values ('grandparent', (public.boss_engage_family_viewers('issue', null,
  pg_temp.e5('member-child'), pg_temp.e5('member-grandparent'))->>'id')::uuid);
insert into pg_temp.e5_invites values ('family', (public.boss_engage_family_viewers('issue', null,
  pg_temp.e5('member-child'), pg_temp.e5('member-family'))->>'id')::uuid);
select pg_temp.expect('issuer can see the pending family invitation and grandparent reissue',
  jsonb_array_length(public.boss_engage_family_viewers('read')->'invitations') = 3
  and public.boss_engage_family_viewers('read')->'invitations' @> '[{"kind":"grandparent","status":"pending"},{"kind":"family","status":"pending"}]');

select pg_temp.actor('family');
select pg_temp.denied('household membership alone cannot issue a viewer invitation',
  $test$select public.boss_engage_family_viewers('issue', null, pg_temp.e5('member-child'), pg_temp.e5('member-grandparent'))$test$);
select pg_temp.denied('a distinct verified account cannot use another recipient code',
  $test$select public.boss_engage_family_viewers('accept', pg_temp.invite('grandparent'))$test$);
select pg_temp.denied('pending code cannot be used directly as a schedule grant',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('family'))$test$);
select pg_temp.expect('verified family member accepts their own invitation',
  public.boss_engage_family_viewers('accept', pg_temp.invite('family'))->>'id' = pg_temp.invite('family')::text);
select pg_temp.expect('viewer can withdraw their own access',
  public.boss_engage_family_viewers('revoke', pg_temp.invite('family'))->>'revoked' = 'true');
select pg_temp.denied('withdrawn viewer access cannot retrieve an event',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('family'))$test$);

select pg_temp.actor('guardian');
insert into pg_temp.e5_invites values ('expired', (public.boss_engage_family_viewers('issue', null,
  pg_temp.e5('member-child'), pg_temp.e5('member-family'))->>'id')::uuid);
reset role;
select pg_temp.expect('household viewer invitations last 15 minutes',
  (select count(*) = 4 and bool_and(expires_at = issued_at + interval '15 minutes')
   from boss_private.wave2_invitations where kind = 'household_viewer'));
update boss_private.wave2_invitations
set issued_at = issued_at - interval '15 minutes', expires_at = issued_at
where id = pg_temp.invite('expired');
set local role authenticated;
select pg_temp.actor('guardian');
select pg_temp.expect('issuer sees the expired status for the unredeemed invitation',
  public.boss_engage_family_viewers('read')->'invitations' @> jsonb_build_array(
    jsonb_build_object('id', pg_temp.invite('expired'), 'status', 'expired')));
select pg_temp.actor('family');
select pg_temp.denied('verified family member cannot accept an expired viewer invitation',
  $test$select public.boss_engage_family_viewers('accept', pg_temp.invite('expired'))$test$);

select pg_temp.actor('grandparent');
select pg_temp.denied('reissue invalidates the prior code',
  $test$select public.boss_engage_family_viewers('accept', pg_temp.invite('old'))$test$);
select pg_temp.expect('verified grandparent accepts their own invitation',
  public.boss_engage_family_viewers('accept', pg_temp.invite('grandparent'))->>'id' = pg_temp.invite('grandparent')::text);
select pg_temp.denied('accepted code cannot be replayed',
  $test$select public.boss_engage_family_viewers('accept', pg_temp.invite('grandparent'))$test$);
reset role;
update boss_private.wave2_invitations
set issued_at = issued_at - interval '15 minutes', expires_at = issued_at
where id = pg_temp.invite('grandparent');
set local role authenticated;
select pg_temp.expect('viewer sees accepted access after the invitation expiration',
  public.boss_engage_family_viewers('read')->'invitations' @> jsonb_build_array(
    jsonb_build_object('id', pg_temp.invite('grandparent'), 'status', 'accepted')));
select pg_temp.expect('viewer sees only published events on the exact dependent teams',
  jsonb_array_length(public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))->'events') = 2
  and public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))->'events'
    @> '[{"title":"viewer-practice"},{"title":"public-practice"}]');
select pg_temp.expect('viewer schedule excludes private content, instructions and identities',
  public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))::text
    !~ 'instructions|Private instructions|person_id|participant_id|guardian|wallet|sibling-practice|private-practice|unpublished-practice');
select pg_temp.denied('accepted viewer has no native team photos or polls access',
  $test$select public.boss_engage_team_read(pg_temp.e5('private-owls'))$test$);
select pg_temp.denied('accepted grandparent role grants no gear view authority',
  $test$select public.boss_engage_team_follow('gear', pg_temp.e5('private-owls'))$test$);

select pg_temp.actor('merchant');
select pg_temp.denied('merchant with verified household membership still cannot receive family metadata',
  $test$select public.boss_engage_family_viewers('read')$test$);
select pg_temp.denied('merchant cannot open an accepted viewer schedule',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))$test$);
select pg_temp.denied('merchant cannot get guarded team gear',
  $test$select public.boss_engage_team_follow('gear', pg_temp.e5('private-owls'))$test$);
select pg_temp.denied('merchant cannot directly read private viewer storage',
  $test$select * from boss_private.engage_family_viewer_links$test$, '42501');
select pg_temp.actor('network');
select pg_temp.denied('platform merchant network role cannot read household records even with household membership',
  $test$select public.boss_engage_family_viewers('read')$test$);
select pg_temp.denied('platform merchant network role cannot retrieve another person’s viewer schedule',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))$test$);

select pg_temp.actor('guardian');
insert into pg_temp.e5_invites values ('replacement', (public.boss_engage_family_viewers('issue', null,
  pg_temp.e5('member-child'), pg_temp.e5('member-grandparent'))->>'id')::uuid);
select pg_temp.actor('grandparent');
select pg_temp.expect('a replacement invite preserves existing access until accepted',
  jsonb_array_length(public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))->'events') = 2);
select pg_temp.expect('recipient can accept the replacement invitation',
  public.boss_engage_family_viewers('accept', pg_temp.invite('replacement'))->>'id' = pg_temp.invite('replacement')::text);
select pg_temp.denied('accepting a replacement revokes the earlier same-signer grant',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('grandparent'))$test$);
select pg_temp.actor('guardian');
select pg_temp.expect('issuer can revoke an accepted grant',
  public.boss_engage_family_viewers('revoke', pg_temp.invite('replacement'))->>'revoked' = 'true');
select pg_temp.actor('grandparent');
select pg_temp.denied('revocation cuts off the next schedule read',
  $test$select public.boss_engage_family_viewers('schedule', pg_temp.invite('replacement'))$test$);
select pg_temp.actor('staff');
select pg_temp.expect('authorized team authority opens the catalog with only a display name',
  public.boss_engage_team_follow('gear', pg_temp.e5('private-owls')) = '{"team":"Private Owls"}'::jsonb);

select pg_temp.actor('outsider');
select pg_temp.expect('supporter directory lists public schedule teams only',
  public.boss_engage_team_follow('read')->'teams' = jsonb_build_array(
    jsonb_build_object('id',pg_temp.e5('owls'),'name','Owls','followed',false)));
select pg_temp.denied('supporter cannot follow a private team by UUID',
  $test$select public.boss_engage_team_follow('follow', pg_temp.e5('private-owls'))$test$);
select pg_temp.denied('team classification alone does not permit following without a published schedule',
  $test$select public.boss_engage_team_follow('follow', pg_temp.e5('unpublished-team'))$test$);
select pg_temp.expect('supporter can follow the authorized public team',
  public.boss_engage_team_follow('follow', pg_temp.e5('owls'))->>'followed' = 'true');
select pg_temp.expect('repeat follow is harmless and follows appear for the caller',
  public.boss_engage_team_follow('follow', pg_temp.e5('owls'))->>'followed' = 'true'
    and public.boss_engage_team_follow('read')#>>'{teams,0,followed}' = 'true');
select pg_temp.denied('following alone never opens a team workspace',
  $test$select public.boss_engage_team_read(pg_temp.e5('owls'))$test$);
select pg_temp.actor('staff');
select pg_temp.expect('a separate user cannot see another person follow',
  public.boss_engage_team_follow('read')#>>'{teams,0,followed}' = 'false');
select pg_temp.actor('outsider');
select pg_temp.expect('unfollow removes only the caller interest',
  public.boss_engage_team_follow('unfollow', pg_temp.e5('owls'))->>'followed' = 'false'
    and public.boss_engage_team_follow('read')#>>'{teams,0,followed}' = 'false');
reset role;
select pg_temp.expect('viewer and supporter operations do not create household, guardian, wallet or team membership',
  (select count(*) = 8 from public.household_memberships where household_id in (pg_temp.e5('home'), pg_temp.e5('elsewhere')))
    and not exists (select 1 from public.guardian_relationships where guardian_person_id in (pg_temp.e5('grandparent'), pg_temp.e5('family')))
    and not exists (select 1 from public.boss_bucks_access where person_id in (pg_temp.e5('grandparent'), pg_temp.e5('family'), pg_temp.e5('outsider')))
    and not exists (select 1 from public.team_memberships where person_id in (pg_temp.e5('grandparent'), pg_temp.e5('family'), pg_temp.e5('outsider'))));
select count(*) as passed_assertions, 'Wave 2 Engage family views and supporter following' as suite from pg_temp.e5_checks;
rollback;
