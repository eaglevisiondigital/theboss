-- Local PostgreSQL only. Use the synthetic Auth shim from local-bootstrap.sql.
\set ON_ERROR_STOP on
begin;
set local plpgsql.check_asserts = on;
\ir ../../preview/child-ledger.sql
insert into auth.users(id,email,email_confirmed_at) values
 ('52737581-1a10-464c-99a0-11d5e360afd9','guardian@pr100-preview.example.invalid',now());
insert into public.people(id,display_name,date_of_birth) values
 ('52737581-1a10-464c-99a0-11d5e360afd9','PR100 guardian','1980-01-01'),
 ('9de6a685-30c1-4439-a4c4-4f117c59d54e','PR100 Mia','2015-02-01'),
 ('44c15bf9-179a-41ff-a0ff-d8a975ee5eab','PR100 Leo','2015-02-01');
insert into public.user_accounts(auth_user_id,person_id,account_status) select id,id,'active' from public.people where display_name='PR100 guardian';
insert into public.organizations(id,name,slug) values('c0ade4ec-596e-3359-404b-0b1c39884e17','Synthetic Org A','pr100-test');
insert into public.households(name) values('PR100 Family');
insert into public.household_memberships(household_id,person_id,starts_at) select h.id,p.id,now()-interval '1 day' from public.households h cross join public.people p;
insert into public.organization_memberships(organization_id,person_id,starts_at) select 'c0ade4ec-596e-3359-404b-0b1c39884e17',id,now()-interval '1 day' from public.people;
insert into public.guardian_relationships(guardian_person_id,dependent_person_id,authority_status,verified_at,starts_at)
 select '52737581-1a10-464c-99a0-11d5e360afd9',id,'active',now()-interval '1 day',now()-interval '1 day' from public.people where display_name<>'PR100 guardian';
\ir ../../preview/fund-children.sql
set local role authenticated;
set local request.jwt.claims='{"sub":"52737581-1a10-464c-99a0-11d5e360afd9","role":"authenticated"}';
do $$
declare a jsonb; b jsonb; x jsonb; y jsonb; fee jsonb;
begin
  select value-'name'-'organization'||'{"action":"read"}'::jsonb into a from jsonb_array_elements(public.boss_child_ledger('{"action":"list"}')->'accounts') where value->>'name'='PR100 Leo';
  select value-'name'-'organization'||'{"action":"read"}'::jsonb into b from jsonb_array_elements(public.boss_child_ledger('{"action":"list"}')->'accounts') where value->>'name'='PR100 Mia';
  x:=public.boss_child_ledger(a); y:=public.boss_child_ledger(b);
  assert x->>'balance'='8000' and y->>'balance'='9500';
  fee:=jsonb_build_object('action','apply','fee',x#>>'{fees,0,id}');
  begin perform public.boss_child_ledger(b||fee); raise exception 'wrong child accepted'; exception when sqlstate 'PT403' then null;end;
  begin perform public.boss_child_ledger(a||jsonb_build_object('child',b->>'child'));raise exception 'wrong account displayed'; exception when sqlstate 'PT403' then null;end;
  assert public.boss_child_ledger(a||fee)->>'balance'='6200';
  assert public.boss_child_ledger(a||fee)->>'replayed'='true';
  assert public.boss_child_ledger(b)=y;
  begin perform public.boss_child_ledger(b||jsonb_build_object('action','apply','fee',y#>>'{fees,0,id}'));raise exception 'overdraft'; exception when sqlstate 'PT409' then null;end;
  assert public.boss_child_ledger(b)=y and public.boss_child_ledger(a)->>'balance'='6200';
end $$;
reset role;
update public.guardian_relationships set can_manage_boss_bucks=false where dependent_person_id='44c15bf9-179a-41ff-a0ff-d8a975ee5eab';
set local role authenticated;
do $$
begin
  assert jsonb_array_length(public.boss_child_ledger('{"action":"list"}')->'accounts')=1;
  assert public.boss_child_ledger('{"action":"list"}')#>>'{accounts,0,name}'='PR100 Mia';
  assert not has_function_privilege('anon','public.boss_child_ledger(jsonb)','EXECUTE');
  assert not has_table_privilege('authenticated','boss_private.review_child_entries','SELECT,INSERT,UPDATE,DELETE');
end $$;
select count(*) passed_assertions from unnest(array['starting balances','fee scope','child scope','debit',
 'replay','unaffected sibling','overdraft','final balances','revocation','remaining child','anon ACL','direct access ACL']);
rollback;
