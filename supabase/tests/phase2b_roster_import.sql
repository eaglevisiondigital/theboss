begin;
create temp table roster_results(label text primary key,result jsonb) on commit drop;
create temp table roster_assertions(label text primary key) on commit drop;
grant select, insert on roster_results, roster_assertions to authenticated,anon;

create function pg_temp.roster_id(label text) returns uuid language sql immutable as $$
  select md5('wave2-roster:' || label)::uuid
$$;
create function pg_temp.roster_assert(label text,ok boolean) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'Roster assertion failed: %',label; end if;
  insert into pg_temp.roster_assertions values(label);
end;
$$;
create function pg_temp.roster_as(person text) returns void language sql as $$
  select set_config('request.jwt.claims',jsonb_build_object('sub',pg_temp.roster_id(person || '-auth'),
    'role','authenticated','session_id',pg_temp.roster_id(person || '-session'))::text,true)::text
$$;
create function pg_temp.roster_cmd(label text,input jsonb,request_label text default null) returns void language plpgsql as $$
declare response jsonb;
begin
  response := public.boss_roster_mutate(input,pg_temp.roster_id(coalesce(request_label,label)));
  perform pg_temp.roster_assert(label,response->>'request_id' = pg_temp.roster_id(coalesce(request_label,label))::text
    and (response->>'resource_id')::uuid is not null);
  insert into pg_temp.roster_results values(label,response);
end;
$$;
create function pg_temp.roster_deny(label text,input jsonb,expected text,request_label text default null) returns void language plpgsql as $$
begin
  begin
    perform public.boss_roster_mutate(input,pg_temp.roster_id(coalesce(request_label,label)));
  exception when others then
    if sqlstate <> expected then raise exception '% expected %, received % %',label,expected,sqlstate,sqlerrm; end if;
    perform pg_temp.roster_assert(label,true);
    return;
  end;
  raise exception 'Roster denial missing: %',label;
end;
$$;
create function pg_temp.roster_proposal(batch text, row_reference text default null) returns uuid language sql stable as $$
  select (r->>'id')::uuid
  from pg_temp.roster_results x
  cross join lateral jsonb_each(x.result) as e(k,v)
  cross join lateral jsonb_array_elements(case when jsonb_typeof(e.v) = 'array' then e.v else '[]'::jsonb end) r
  where x.label = batch and (row_reference is null or r->>'import_reference' = row_reference)
  limit 1
$$;
create function pg_temp.roster_review(id uuid,decision text default 'approved') returns jsonb language sql immutable as $$
  select jsonb_build_object('operation','review','proposal_id',id,'decision',decision)
$$;
create function pg_temp.roster_import(team text, ref text, display_name text, birth_date date, email text default null) returns jsonb
language sql stable as $$
  select jsonb_build_object('operation','import','team_id',pg_temp.roster_id(team),'rows',jsonb_build_array(
    jsonb_build_object('reference',ref,'display_name',display_name,'birth_date',birth_date,'guardian_email',email,
      'jersey_number','09','position_label','Forward')))
$$;
create function pg_temp.roster_read(label text,org text,team text) returns void language sql as $$
  insert into pg_temp.roster_results values(label,public.boss_roster_read(pg_temp.roster_id(org),pg_temp.roster_id(team),0))
$$;

grant execute on function pg_temp.roster_id(text),pg_temp.roster_assert(text,boolean),pg_temp.roster_as(text),
  pg_temp.roster_cmd(text,jsonb,text),pg_temp.roster_deny(text,jsonb,text,text),pg_temp.roster_proposal(text,text),
  pg_temp.roster_review(uuid,text),pg_temp.roster_import(text,text,text,date,text),pg_temp.roster_read(text,text,text)
  to authenticated,anon;

insert into auth.users(id,email,email_confirmed_at)
select pg_temp.roster_id(x || '-auth'),x || '@roster.example.invalid',now() from unnest(array['staff','staff-b','merchant','coach']) x;
insert into auth.sessions(id,user_id)
select pg_temp.roster_id(x || '-session'),pg_temp.roster_id(x || '-auth') from unnest(array['staff','staff-b','merchant','coach']) x;
insert into public.people(id,display_name,date_of_birth)
select pg_temp.roster_id(x),x,(current_date - interval '14 years')::date from unnest(array['staff','staff-b','merchant','coach','legacy']) x;
insert into public.user_accounts(auth_user_id,person_id,account_status)
select pg_temp.roster_id(x || '-auth'),pg_temp.roster_id(x),'active' from unnest(array['staff','staff-b','merchant','coach']) x;

insert into public.organizations(id,name,slug) values
 (pg_temp.roster_id('org-a'),'Roster A','roster-a'), (pg_temp.roster_id('org-b'),'Roster B','roster-b');
insert into public.organization_units(id,organization_id,unit_type,name,slug) values
 (pg_temp.roster_id('program-a'),pg_temp.roster_id('org-a'),'program','Program A','roster-a'),
 (pg_temp.roster_id('program-a2'),pg_temp.roster_id('org-a'),'program','Program A2','roster-a2'),
 (pg_temp.roster_id('program-b'),pg_temp.roster_id('org-b'),'program','Program B','roster-b');
insert into public.teams(id,organization_id,parent_unit_id,name,slug,status) values
 (pg_temp.roster_id('team-a'),pg_temp.roster_id('org-a'),pg_temp.roster_id('program-a'),'Team A','roster-a','active'),
 (pg_temp.roster_id('team-a2'),pg_temp.roster_id('org-a'),pg_temp.roster_id('program-a2'),'Team A2','roster-a2','active'),
 (pg_temp.roster_id('team-b'),pg_temp.roster_id('org-b'),pg_temp.roster_id('program-b'),'Team B','roster-b','active');
insert into public.role_assignments(person_id,role_id,scope_type,scope_id,organization_id,starts_at)
select pg_temp.roster_id(x.actor),r.id,x.scope_type,pg_temp.roster_id(x.scope_id),pg_temp.roster_id(x.org),now()-interval '1 day'
from (values
  ('staff','organization_administrator','organization','org-a','org-a'),
  ('staff','organization_administrator','organization','org-b','org-b'),
  ('staff-b','organization_administrator','organization','org-b','org-b'),
  ('merchant','merchant_network_staff','platform',null,null),
  ('coach','head_coach','team','team-a','org-a')
) x(actor,role,scope_type,scope_id,org) join public.roles r on r.key = x.role;
insert into public.organization_memberships(organization_id,person_id,starts_at) values
 (pg_temp.roster_id('org-a'),pg_temp.roster_id('legacy'),now()-interval '2 days');
insert into public.participants(id,person_id,participant_type) values
 (pg_temp.roster_id('legacy-participant'),pg_temp.roster_id('legacy'),'athlete');
insert into public.team_memberships(id,organization_id,team_id,person_id,participant_id,membership_type,jersey_number,starts_at)
values (pg_temp.roster_id('legacy-membership'),pg_temp.roster_id('org-a'),pg_temp.roster_id('team-a'),pg_temp.roster_id('legacy'),
  pg_temp.roster_id('legacy-participant'),'athlete','10',now()-interval '2 days');

select pg_temp.roster_assert('private staging has RLS and signed role cannot read raw records',
  (select c.relrowsecurity from pg_class c where c.oid='boss_private.roster_proposals'::regclass)
  and not has_table_privilege('authenticated','boss_private.roster_proposals','select')
  and not has_table_privilege('authenticated','boss_private.roster_batches','insert')
  and not has_function_privilege('anon','public.boss_roster_read(uuid,uuid,integer)','execute'));
set local role authenticated;
select pg_temp.roster_as('merchant');
select pg_temp.roster_deny('merchant cannot import',pg_temp.roster_import('team-a','roster-1','Player',current_date),'PT403');
do $$
begin
  begin
    perform public.boss_roster_read(pg_temp.roster_id('org-a'),pg_temp.roster_id('team-a'),0);
    raise exception 'Merchant received roster data';
  exception when sqlstate 'PT403' then
    perform pg_temp.roster_assert('merchant cannot read rosters',true);
  end;
end;
$$;
select pg_temp.roster_as('coach');
select pg_temp.roster_deny('coach lacks organization assignment authority',
  pg_temp.roster_import('team-a','roster-1','Player',current_date),'PT403');

select pg_temp.roster_as('staff');
select pg_temp.roster_cmd('initial stage',pg_temp.roster_import('team-a','roster-1','First Player',
  (current_date-interval '14 years')::date,'roster-guardian@example.invalid'));
select pg_temp.roster_cmd('identical retry',pg_temp.roster_import('team-a','roster-1','First Player',
  (current_date-interval '14 years')::date,'roster-guardian@example.invalid'),'initial stage');
select pg_temp.roster_assert('import retry returns original receipt',
  (select result from roster_results where label='initial stage') = (select result from roster_results where label='identical retry'));
select pg_temp.roster_deny('changed request cannot replay',pg_temp.roster_import('team-a','roster-1','Changed',current_date),'PT409','initial stage');
select pg_temp.roster_read('initial read','org-a','team-a');
select pg_temp.roster_assert('pending import is visible without contact or raw birth date',
  (select result #>> '{proposals,0,state}' = 'pending' and result #>> '{proposals,0,age_known}' = 'true'
    and result::text not like '%roster-guardian@example.invalid%' and result::text not like '%birth_date%'
    from roster_results where label='initial read'));
reset role;
select pg_temp.roster_assert('only the opaque imported contact reference reaches authorized invitation management',
  (select (x.result #>> '{proposals,0,imported_contact_id}')::uuid = c.id
    from roster_results x cross join boss_private.wave2_imported_contacts c
    where x.label = 'initial read' and c.row_id = pg_temp.roster_proposal('initial read','roster-1')));
select pg_temp.roster_assert('staging does not create a canonical person or send an invitation',
  not exists (select 1 from public.people where display_name = 'First Player')
  and exists (select 1 from boss_private.wave2_imported_contacts where email = 'roster-guardian@example.invalid'
    and consent_state = 'unknown' and row_id = pg_temp.roster_proposal('initial read','roster-1'))
  and not exists (select 1 from boss_private.wave2_invitations where recipient_email = 'roster-guardian@example.invalid'));

set local role authenticated;
select pg_temp.roster_cmd('duplicate staged across team and batch',pg_temp.roster_import('team-a2','ROSTER-1','First Player', (current_date-interval '14 years')::date));
select pg_temp.roster_cmd('duplicate staged by normalized name and birth date',pg_temp.roster_import('team-a2','different-ref',' FIRST   PLAYER ', (current_date-interval '14 years')::date));
select pg_temp.roster_read('duplicates','org-a','team-a2');
select pg_temp.roster_assert('both duplicate signals appear', (
  select count(*) = 2 from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') r
  where x.label='duplicates' and r->>'duplicate_detected' = 'true'
));
select pg_temp.roster_as('staff-b');
select pg_temp.roster_deny('other tenant cannot review guessed proposal',pg_temp.roster_review(pg_temp.roster_proposal('initial read','roster-1')),'PT403');

select pg_temp.roster_as('staff');
select pg_temp.roster_cmd('staff approves staged add',pg_temp.roster_review(pg_temp.roster_proposal('initial read','roster-1')));
select pg_temp.roster_cmd('review can replay exact decision',pg_temp.roster_review(pg_temp.roster_proposal('initial read','roster-1')),'staff approves staged add');
select pg_temp.roster_deny('review cannot reuse consumed request for opposite decision',
  pg_temp.roster_review(pg_temp.roster_proposal('initial read','roster-1'),'rejected'),'PT409','staff approves staged add');
select pg_temp.roster_deny('stable reference cannot approve second assignment',pg_temp.roster_review(pg_temp.roster_proposal('duplicates','roster-1')),'PT409');
select pg_temp.roster_deny('normalized identity cannot approve second participant',
  pg_temp.roster_review(pg_temp.roster_proposal('duplicates','different-ref')),'PT409');
select pg_temp.roster_cmd('staff rejects a duplicate',pg_temp.roster_review(pg_temp.roster_proposal('duplicates','different-ref'),'rejected'));
select pg_temp.roster_cmd('same reference in another organization can stage',
  pg_temp.roster_import('team-b','roster-1','Second Player',(current_date-interval '12 years')::date));
select pg_temp.roster_read('other org distinct','org-b','team-b');
select pg_temp.roster_assert('duplicate history stays tenant local',
  (select result #>> '{proposals,0,duplicate_detected}' = 'false' from roster_results where label='other org distinct'));
select pg_temp.roster_cmd('unknown age can stage',pg_temp.roster_import('team-a','unknown','Unknown Player',null));
select pg_temp.roster_read('unknown read','org-a','team-a');
select pg_temp.roster_deny('unknown age cannot activate a new assignment',
  pg_temp.roster_review(pg_temp.roster_proposal('unknown read','unknown')),'PT422');
select pg_temp.roster_deny('arbitrary person contact field rejected',
  jsonb_set(pg_temp.roster_import('team-a2','forged','Forged Player',current_date),'{rows,0,primary_email}','"forged@example.invalid"'),'PT422');
select pg_temp.roster_deny('invalid row rolls back staged batch',
  jsonb_set(pg_temp.roster_import('team-a2','partial','Partial Player',current_date),'{rows,1}',
    '{"reference":"unsafe reference","display_name":"Invalid Player"}'),'PT422');

reset role;
select pg_temp.roster_assert('approved import adds one explicit program-team roster and organization context',
  (select count(*)=1 from public.team_memberships m join public.people p on p.id=m.person_id
    join public.organization_memberships o on o.person_id=p.id and o.organization_id=m.organization_id
    join public.teams t on t.id=m.team_id where p.display_name='First Player' and m.team_id=pg_temp.roster_id('team-a')
    and t.parent_unit_id=pg_temp.roster_id('program-a') and m.jersey_number='09'));
select pg_temp.roster_assert('no account, guardian authority, or canonical contact created',
  (select primary_email is null and not exists(select 1 from public.user_accounts u where u.person_id=p.id)
    and not exists(select 1 from public.guardian_relationships g where g.dependent_person_id=p.id or g.guardian_person_id=p.id)
    from public.people p where p.display_name='First Player'));
select pg_temp.roster_assert('omitted legacy row remains active and invalid batch leaves no staged first row',
  exists(select 1 from public.team_memberships where id=pg_temp.roster_id('legacy-membership') and ends_at is null)
  and not exists(select 1 from boss_private.roster_proposals where import_reference='partial'));

set local role authenticated;
select pg_temp.roster_cmd('known reimport stages metadata correction',
  jsonb_set(pg_temp.roster_import('team-a','roster-1','First Player',(current_date-interval '14 years')::date),'{rows,0,jersey_number}','"25"'));
select pg_temp.roster_read('reimport read','org-a','team-a');
select pg_temp.roster_assert('reimport maps an exact reference and identity to a correction proposal',
  exists(select 1 from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') p
    where x.label='reimport read' and p->>'operation'='correct' and p->>'state'='pending'
      and p->>'import_reference'='roster-1' and p->>'jersey_number'='25'));
select pg_temp.roster_cmd('approve known reimport correction',pg_temp.roster_review((
  select (p->>'id')::uuid from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') p
  where x.label='reimport read' and p->>'operation'='correct' and p->>'import_reference'='roster-1'
)));
reset role;
select pg_temp.roster_assert('approved reimport updates original assignment rather than adding a participant',
  (select count(*)=1 and min(m.jersey_number)='25' from public.team_memberships m
    join public.people p on p.id=m.person_id where p.display_name='First Player'));
set local role authenticated;
select pg_temp.roster_cmd('stage correction',jsonb_build_object('operation','correct','team_id',pg_temp.roster_id('team-a'),
  'source_membership_id',pg_temp.roster_id('legacy-membership'),'jersey_number','22','position_label','Midfield'));
select pg_temp.roster_read('correct read','org-a','team-a');
reset role;
select pg_temp.roster_assert('staging correction does not change active assignment',
  (select jersey_number='10' from public.team_memberships where id=pg_temp.roster_id('legacy-membership')));
set local role authenticated;
select pg_temp.roster_cmd('approve correction',pg_temp.roster_review((
  select (p->>'id')::uuid from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') p
  where x.label='correct read' and p->>'operation'='correct' and p->>'label'='legacy'
)));
select pg_temp.roster_as('staff-b');
select pg_temp.roster_deny('one-sided transfer authority refused',jsonb_build_object('operation','transfer','team_id',pg_temp.roster_id('team-b'),
  'source_membership_id',pg_temp.roster_id('legacy-membership'),'jersey_number','22','position_label','Midfield'),'PT403');
select pg_temp.roster_as('staff');
select pg_temp.roster_cmd('stage cross-organization transfer',jsonb_build_object('operation','transfer','team_id',pg_temp.roster_id('team-b'),
  'source_membership_id',pg_temp.roster_id('legacy-membership'),'jersey_number','22','position_label','Midfield'));
select pg_temp.roster_read('transfer read','org-b','team-b');
select pg_temp.roster_as('staff-b');
select pg_temp.roster_read('transfer filtered','org-b','team-b');
select pg_temp.roster_assert('destination-only staff cannot see a source participant proposal',
  not exists(select 1 from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') p
    where x.label='transfer filtered' and (p->>'operation'='transfer' or p->>'label'='legacy')));
select pg_temp.roster_as('staff');
select pg_temp.roster_cmd('approve cross-organization transfer',pg_temp.roster_review((
  select (p->>'id')::uuid from roster_results x cross join lateral jsonb_array_elements(x.result->'proposals') p
  where x.label='transfer read' and p->>'operation'='transfer'
)));

reset role;
select pg_temp.roster_assert('reviewed transfer preserves the same canonical person and exact completed history',
  exists(select 1 from public.team_memberships old join public.team_memberships new on new.person_id=old.person_id
    where old.id=pg_temp.roster_id('legacy-membership') and new.team_id=pg_temp.roster_id('team-b')
    and new.participant_id=old.participant_id and old.ends_at=new.starts_at and new.ends_at is null
    and old.jersey_number='22' and new.position_label='Midfield'));
select pg_temp.roster_assert('transfer has audit for historic end and destination assignment, without contact details',
  (select count(*)=4 from public.audit_events where request_id=pg_temp.roster_id('approve cross-organization transfer'))
  and not exists(select 1 from public.audit_events where action like 'roster.%' and after_data::text like '%@%'));
select count(*) as passed_assertions from roster_assertions;
rollback;
