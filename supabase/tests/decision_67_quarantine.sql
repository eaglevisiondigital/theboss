\echo Decision 67 guardianship quarantine
begin;

create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('decision-67:' || label)::uuid
$$;

create function pg_temp.act(label text) returns void language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object(
    'sub', pg_temp.id('auth-' || label), 'role', 'authenticated',
    'is_anonymous', false, 'session_id', pg_temp.id('session-' || label))::text, true)
$$;

create temp table assertions(label text primary key);
grant select, insert on assertions to authenticated;

create function pg_temp.check(label text, passed boolean) returns text language plpgsql as $$
begin
  if passed is distinct from true then raise exception 'FAIL %', label; end if;
  insert into pg_temp.assertions values (label);
  return 'PASS ' || label;
end
$$;

create function pg_temp.deny(label text, command text, expected text default 'PT403')
returns text language plpgsql as $$
begin
  begin
    execute command;
  exception when others then
    if sqlstate = expected then return pg_temp.check(label, true); end if;
    raise exception 'FAIL %: got % (%) instead of %', label, sqlstate, sqlerrm, expected;
  end;
  raise exception 'FAIL %: command succeeded', label;
end
$$;

create function pg_temp.command(operation text, input jsonb) returns jsonb language sql as $$
  select jsonb_build_object('operation', operation, 'input', input)
$$;

create temp table resources(label text primary key, id uuid not null);
grant select, insert on resources to authenticated;
create function pg_temp.resource(p_label text) returns uuid language sql as $$
  select id from pg_temp.resources where label = p_label
$$;

grant execute on function pg_temp.id(text), pg_temp.act(text), pg_temp.check(text,boolean),
  pg_temp.deny(text,text,text), pg_temp.command(text,jsonb), pg_temp.resource(text) to authenticated;
grant execute on function pg_temp.id(text) to service_role;

insert into auth.users(id,email,email_confirmed_at,is_anonymous)
select pg_temp.id('auth-' || p), p || '@quarantine.example.invalid', now(), false
from unnest(array['admin','reviewer','guardian','representative','child','sibling','merchant']) p;
insert into auth.sessions(id,user_id)
select pg_temp.id('session-' || p), pg_temp.id('auth-' || p)
from unnest(array['admin','reviewer','guardian','representative','child','sibling','merchant']) p;
insert into public.people(id,display_name,date_of_birth)
select pg_temp.id(p), p, case when p in ('child','sibling') then current_date - interval '12 years' else date '1980-01-01' end
from unnest(array['admin','reviewer','guardian','representative','child','sibling','merchant']) p;
insert into public.user_accounts(auth_user_id,person_id,account_status)
select pg_temp.id('auth-' || p), pg_temp.id(p), 'active'
from unnest(array['admin','reviewer','guardian','representative','child','sibling','merchant']) p;
insert into public.role_assignments(person_id,role_id,scope_type,starts_at)
select pg_temp.id(p), r.id, 'platform', now() - interval '1 day'
from (values ('admin','platform_administrator'), ('reviewer','platform_administrator'),
  ('merchant','merchant_network_staff')) v(p,role)
join public.roles r on r.key = v.role;

insert into public.organizations(id,name,slug) values (pg_temp.id('org'),'Synthetic organization','decision-67');
insert into public.teams(id,organization_id,name,slug,status)
values (pg_temp.id('team'),pg_temp.id('org'),'Synthetic team','decision-67','active');
insert into public.organization_memberships(organization_id,person_id,starts_at)
select pg_temp.id('org'),pg_temp.id(p),now() - interval '1 day'
from unnest(array['guardian','representative','child','sibling']) p;
insert into public.participants(id,person_id,participant_type) values
  (pg_temp.id('participant'),pg_temp.id('child'),'athlete'),
  (pg_temp.id('sibling_participant'),pg_temp.id('sibling'),'athlete');
insert into public.team_memberships(organization_id,team_id,person_id,participant_id,membership_type,starts_at)
values (pg_temp.id('org'),pg_temp.id('team'),pg_temp.id('child'),pg_temp.id('participant'),'athlete',now() - interval '1 day');

insert into public.guardian_relationships(id,guardian_person_id,dependent_person_id,authority_status,
  verified_at,starts_at,can_manage_profile,can_register,can_sign_waivers,can_view_documents,
  can_receive_communications,can_send_communications,can_manage_payments)
select pg_temp.id(p || '-' || child), pg_temp.id(p), pg_temp.id(child), 'active',
  now() - interval '1 day',now() - interval '1 day',true,true,true,true,true,true,true
from (values ('guardian','child'),('representative','child'),('guardian','sibling')) v(p,child);
insert into public.households(id,name) values (pg_temp.id('household'),'Synthetic household');
insert into public.household_memberships(household_id,person_id,starts_at,is_primary_contact)
select pg_temp.id('household'),pg_temp.id(p),now() - interval '1 day',p = 'representative'
from unnest(array['guardian','representative','child']) p;

insert into public.organization_modules(organization_id,module_id,status,starts_at,configuration)
select pg_temp.id('org'),m.id,'active',now() - interval '1 day',v.configuration
from (values
  ('registration','{"registration":true,"waivers":true,"documents":true}'::jsonb),
  ('messaging','{"communications":true,"direct_messaging":true,"participant_messaging":true,"minor_groups":true,"guardian_visibility":true,"minimum_participant_age":10}'::jsonb)
) v(module_key,configuration) join public.modules m on m.key = v.module_key;
insert into public.registration_offerings(id,organization_id,title,scope_type,scope_id,participant_type,
  status,created_by_person_id,updated_by_person_id)
select pg_temp.id(o),pg_temp.id('org'),o,'organization',pg_temp.id('org'),'athlete','published',
  pg_temp.id('admin'),pg_temp.id('admin') from unnest(array['offering','new-offering']) o;
insert into public.registration_waiver_versions(id,organization_id,waiver_key,title,version_number,body,published_by_person_id)
values (pg_temp.id('waiver'),pg_temp.id('org'),'consent','Consent',1,'Synthetic consent',pg_temp.id('admin'));
insert into public.registration_offering_waivers(organization_id,offering_id,waiver_version_id)
values (pg_temp.id('org'),pg_temp.id('offering'),pg_temp.id('waiver'));

set local role authenticated;
select pg_temp.act('guardian');
insert into resources values ('registration', (public.boss_registration_mutate(pg_temp.id('start'),
  pg_temp.command('registration.start',jsonb_build_object('offering_id',pg_temp.id('offering'),
    'participant_id',pg_temp.id('participant'),'household_id',pg_temp.id('household'))))->>'resource_id')::uuid);
insert into resources values ('thread', (public.boss_communications_mutate(pg_temp.id('create-thread'),
  pg_temp.command('thread.create',jsonb_build_object('organization_id',pg_temp.id('org'),'title','Synthetic family',
    'kind','family','scope_type','organization','scope_id',pg_temp.id('org'),'household_id',pg_temp.id('household'),
    'members',jsonb_build_array(pg_temp.id('child'),pg_temp.id('representative')))))->>'resource_id')::uuid);
select pg_temp.check('guardian can read child and family thread before set',
  exists(select 1 from public.people where id = pg_temp.id('child'))
    and public.boss_communications_read(jsonb_build_object('thread_id',pg_temp.resource('thread')))
        ->'detail'->'thread'->>'id' = pg_temp.resource('thread')::text);
select pg_temp.check('child and co-guardian are discoverable as messaging contacts before set',
  (select count(*) = 2 from jsonb_array_elements(
    public.boss_communications_read(jsonb_build_object('organization_id',pg_temp.id('org')))->'candidates'
  ) candidate where candidate->>'id' in (pg_temp.id('child')::text,pg_temp.id('representative')::text)));
select pg_temp.deny('guardian cannot set quarantine', $$
  select public.boss_guardianship_quarantine(pg_temp.id('guardian'),pg_temp.id('participant'),null,'Unauthorized')
$$);

select pg_temp.act('admin');
select public.boss_admin_mutate(jsonb_build_array(pg_temp.command('guardian.verify',
  jsonb_build_object('id',pg_temp.id('representative-child')))),pg_temp.id('old-verify'));
insert into resources values ('dispute',public.boss_guardianship_quarantine(
  pg_temp.id('guardian'),pg_temp.id('participant'),null,'Dispute received'));
select pg_temp.check('a repeat set records an explicit hold on the same dispute',
  pg_temp.resource('dispute') = public.boss_guardianship_quarantine(
    pg_temp.id('guardian'),pg_temp.id('participant'),null,'Review pending'));
reset role;
-- The harness uses one rollback transaction. Restore the fixture's past
-- verification time so legacy now()-based reads model an already committed verification.
update public.guardian_relationships set verified_at = now() - interval '1 day'
where id = pg_temp.id('representative-child');
insert into resources select 'old-verification',id from public.audit_events where request_id = pg_temp.id('old-verify');
select pg_temp.check('quarantine engages on the exact guardian and child',
  boss_private.guardianship_restricted(pg_temp.id('guardian'),pg_temp.id('child'))
  and not boss_private.guardianship_restricted(pg_temp.id('guardian'),pg_temp.id('sibling')));
select pg_temp.act('guardian');
select pg_temp.check('registration quarantine leaves shared payment capability checks unchanged',
  boss_private.registration_guardian(pg_temp.id('participant'),'can_manage_payments')
  and not boss_private.registration_family_guardian(pg_temp.id('participant'),'can_manage_payments'));
select pg_temp.check('child roster and Engage authority are removed',
  not boss_private.games_team_related(pg_temp.id('guardian'),pg_temp.id('org'),pg_temp.id('team'),pg_temp.id('child'))
  and not boss_private.athlete_guardian(pg_temp.id('guardian'),pg_temp.id('child'),true)
  and boss_private.games_team_related(pg_temp.id('representative'),pg_temp.id('org'),pg_temp.id('team'),pg_temp.id('child')));

set local role authenticated;
select pg_temp.act('guardian');
select pg_temp.check('child records, household and other guardian data are hidden',
  not exists(select 1 from public.people where id in (pg_temp.id('child'),pg_temp.id('representative')))
  and not exists(select 1 from public.participants where id = pg_temp.id('participant'))
  and not exists(select 1 from public.households where id = pg_temp.id('household'))
  and not exists(select 1 from public.guardian_relationships where dependent_person_id = pg_temp.id('child'))
  and exists(select 1 from public.people where id = pg_temp.id('sibling')));
select pg_temp.deny('child profile change denied', $$
  select public.boss_admin_mutate(jsonb_build_array(pg_temp.command('person.update',
    jsonb_build_object('id',pg_temp.id('child'),'display_name','Denied'))),pg_temp.id('profile-update'))
$$);
select pg_temp.deny('child registration detail denied', $$
  select public.boss_registration_read(jsonb_build_object('registration_id',pg_temp.resource('registration')))
$$);
select pg_temp.deny('child registration start denied', $$
  select public.boss_registration_mutate(pg_temp.id('start-denied'),pg_temp.command('registration.start',
    jsonb_build_object('offering_id',pg_temp.id('new-offering'),'participant_id',pg_temp.id('participant'))))
$$);
select pg_temp.deny('child registration change denied', $$
  select public.boss_registration_mutate(pg_temp.id('submit-denied'),pg_temp.command('registration.submit',
    jsonb_build_object('registration_id',pg_temp.resource('registration'),'expected_version',1)))
$$);
select pg_temp.deny('child consent signing denied', $$
  select public.boss_registration_mutate(pg_temp.id('waiver-denied'),pg_temp.command('waiver.sign',
    jsonb_build_object('registration_id',pg_temp.resource('registration'),'waiver_version_id',pg_temp.id('waiver'),
      'name','Synthetic guardian','consent',true)))
$$);
select pg_temp.deny('Engage athlete profile participation denied', $$
  select public.boss_athlete_profile_mutate(jsonb_build_object('action','profile.create',
    'request_id',pg_temp.id('engage-denied'),'input',jsonb_build_object(
      'participant_id',pg_temp.id('participant'),'safe_fields','{}'::jsonb)))
$$);
select pg_temp.check('messaging contact discovery excludes the child and co-guardian',
  not exists (select 1 from jsonb_array_elements(
    public.boss_communications_read(jsonb_build_object('organization_id',pg_temp.id('org')))->'candidates'
  ) candidate where candidate->>'id' in (pg_temp.id('child')::text,pg_temp.id('representative')::text)));
select pg_temp.deny('existing family thread read denied', $$
  select public.boss_communications_read(jsonb_build_object('thread_id',pg_temp.resource('thread')))
$$);
select pg_temp.deny('existing family thread send denied', $$
  select public.boss_communications_mutate(pg_temp.id('send-denied'),pg_temp.command('message.send',
    jsonb_build_object('thread_id',pg_temp.resource('thread'),'body','Denied')))
$$);
select pg_temp.deny('new group involving child denied', $$
  select public.boss_communications_mutate(pg_temp.id('group-denied'),pg_temp.command('thread.create',
    jsonb_build_object('organization_id',pg_temp.id('org'),'title','Denied','kind','group','scope_type','organization',
      'scope_id',pg_temp.id('org'),'members',jsonb_build_array(pg_temp.id('child'),pg_temp.id('representative')))))
$$);
select pg_temp.deny('private dispute table cannot be edited directly', $$
  update boss_private.guardianship_disputes set released_at = now()
$$, '42501');

select pg_temp.act('representative');
select pg_temp.check('independent guardian can still read child, registration and thread',
  exists(select 1 from public.people where id = pg_temp.id('child'))
  and public.boss_registration_read(jsonb_build_object('registration_id',pg_temp.resource('registration')))
      ->'detail' is distinct from 'null'::jsonb
  and public.boss_communications_read(jsonb_build_object('thread_id',pg_temp.resource('thread')))
      ->'detail'->'thread'->>'id' = pg_temp.resource('thread')::text);

select pg_temp.act('merchant');
select pg_temp.check('merchant role receives no youth, household or guardian records',
  not exists(select 1 from public.people where id in (pg_temp.id('child'),pg_temp.id('guardian'),pg_temp.id('representative')))
  and not exists(select 1 from public.participants where id = pg_temp.id('participant'))
  and not exists(select 1 from public.households where id = pg_temp.id('household'))
  and not exists(select 1 from public.guardian_relationships where dependent_person_id = pg_temp.id('child')));
select pg_temp.deny('merchant role cannot approve', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('old-verification'),'Denied')
$$);

reset role;
set local role service_role;
insert into public.audit_events(id,actor_person_id,actor_auth_user_id,action,resource_type,resource_id,created_at)
values (pg_temp.id('forged-verification'),pg_temp.id('admin'),pg_temp.id('auth-admin'),
  'guardian.verify','guardian_relationship',pg_temp.id('representative-child'),clock_timestamp());
reset role;
set local role authenticated;
select pg_temp.act('reviewer');
select pg_temp.deny('a standalone audit event cannot act as verification', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.id('forged-verification'),'Denied')
$$);
select pg_temp.deny('approval cannot use a verification from before the dispute', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('old-verification'),'Denied')
$$);
select pg_temp.act('admin');
select public.boss_admin_mutate(jsonb_build_array(pg_temp.command('guardian.verify',
  jsonb_build_object('id',pg_temp.id('guardian-sibling')))),pg_temp.id('wrong-verify'));
insert into resources select 'wrong-verification',id from public.audit_events where request_id = pg_temp.id('wrong-verify');
select pg_temp.act('reviewer');
select pg_temp.deny('verification of another child cannot release quarantine', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('wrong-verification'),'Denied')
$$);
select pg_temp.act('admin');
select public.boss_admin_mutate(jsonb_build_array(pg_temp.command('guardian.verify',
  jsonb_build_object('id',pg_temp.id('representative-child')))),pg_temp.id('fresh-verify'));
insert into resources select 'verification',id from public.audit_events where request_id = pg_temp.id('fresh-verify');
select pg_temp.deny('verifier cannot self-approve', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('verification'),'Denied')
$$);
select pg_temp.act('guardian');
select pg_temp.check('legacy verification alone leaves quarantine in force',
  not exists(select 1 from public.people where id = pg_temp.id('child')));
select pg_temp.act('reviewer');
select pg_temp.check('independent approval releases the exact dispute',
  public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('verification'),'Verified controlling representative')
    = pg_temp.resource('dispute'));
select pg_temp.deny('repeated approval cannot release a closed dispute', $$
  select public.boss_guardianship_approve(pg_temp.resource('dispute'),pg_temp.resource('verification'),'Duplicate')
$$);
select pg_temp.act('guardian');
select pg_temp.check('release returns the prior valid profile authority',
  exists(select 1 from public.people where id = pg_temp.id('child')));

select pg_temp.act('admin');
insert into resources values ('household-dispute',public.boss_guardianship_quarantine(
  pg_temp.id('guardian'),null,pg_temp.id('household'),'Household dispute received'));
reset role;
update public.guardian_relationships set verified_at = now() - interval '1 day'
where id = pg_temp.id('guardian-sibling');
set local role authenticated;
select pg_temp.act('guardian');
select pg_temp.check('household quarantine also blocks child profile and household reads',
  not exists(select 1 from public.people where id = pg_temp.id('child'))
  and not exists(select 1 from public.households where id = pg_temp.id('household'))
  and exists(select 1 from public.people where id = pg_temp.id('sibling')));
reset role;
update public.household_memberships set status = 'inactive', ends_at = now() - interval '1 hour'
where household_id = pg_temp.id('household') and person_id = pg_temp.id('child');
set local role authenticated;
select pg_temp.check('backdating household membership does not lift an active child quarantine',
  not exists(select 1 from public.people where id = pg_temp.id('child')));
reset role;
update public.household_memberships set status = 'active', ends_at = null
where household_id = pg_temp.id('household') and person_id = pg_temp.id('child');
set local role authenticated;
select pg_temp.act('admin');
select public.boss_admin_mutate(jsonb_build_array(pg_temp.command('guardian.verify',
  jsonb_build_object('id',pg_temp.id('representative-child')))),pg_temp.id('household-verify'));
insert into resources select 'household-verification',id from public.audit_events where request_id = pg_temp.id('household-verify');
select pg_temp.act('reviewer');
select pg_temp.check('independent approval releases a verified primary-contact household case',
  public.boss_guardianship_approve(pg_temp.resource('household-dispute'),pg_temp.resource('household-verification'),'Household controlling representative verified')
    = pg_temp.resource('household-dispute'));
reset role;
select pg_temp.check('set, hold and release record signed actors, time, reason and path',
  (select count(*) = 3 and bool_and(created_at is not null and length(after_data->>'reason') > 0
    and case action when 'guardianship.quarantine.release' then
      actor_person_id = pg_temp.id('reviewer') and actor_auth_user_id = pg_temp.id('auth-reviewer')
      and after_data->>'path' = 'decision_66.independent_approval'
      and after_data->>'verification_event_id' = pg_temp.resource('verification')::text
    else actor_person_id = pg_temp.id('admin') and actor_auth_user_id = pg_temp.id('auth-admin')
      and after_data->>'path' = 'decision_67.admin_quarantine' end)
    and count(distinct action) = 3
   from public.audit_events where resource_type = 'guardianship_dispute' and resource_id = pg_temp.resource('dispute')));
select pg_temp.check('household topology and memberships are preserved',
  (select count(*) = 3 from public.household_memberships where household_id = pg_temp.id('household'))
  and (select count(*) = 1 from public.households where id = pg_temp.id('household')));
select count(*) as passed_assertions from pg_temp.assertions;
select label as passed_behavior from pg_temp.assertions order by label;
rollback;
