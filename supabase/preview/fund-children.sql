-- TEST only. Exact household and verified synthetic guardian. Never seed a pooled balance.
do $$
declare
  guardian uuid; household uuid; wallet uuid; acct uuid; item uuid; kid record;
  org constant uuid:='c0ade4ec-596e-3359-404b-0b1c39884e17';
begin
  select a.person_id into strict guardian from public.user_accounts a join auth.users u on u.id=a.auth_user_id
    where u.id='52737581-1a10-464c-99a0-11d5e360afd9' and u.email='guardian@pr100-preview.example.invalid'
      and a.account_status='active' and boss_private.rails_actor_current(a.person_id);
  select h.id into strict household from public.households h where name='PR100 Family'
    and boss_private.bucks_household_member(guardian,h.id);
  if not exists(select 1 from public.organizations where id=org and name='Synthetic Org A') then
    raise exception 'Unexpected TEST organization'; end if;
  insert into public.boss_bucks_wallets(household_id,currency) values(household,'USD') returning id into wallet;
  for kid in select * from (values
    ('9de6a685-30c1-4439-a4c4-4f117c59d54e'::uuid,'PR100 Mia',9500,9501),
    ('44c15bf9-179a-41ff-a0ff-d8a975ee5eab'::uuid,'PR100 Leo',8000,1800)
  ) v(id,label,credit,fee) loop
    if not exists(select 1 from public.people p join public.organization_memberships m on m.person_id=p.id
      where p.id=kid.id and p.display_name=kid.label and m.organization_id=org and m.status='active'
        and boss_private.bucks_household_member(p.id,household)) then raise exception 'Unexpected TEST child'; end if;
    update public.guardian_relationships set can_manage_boss_bucks=true
      where guardian_person_id=guardian and dependent_person_id=kid.id and authority_status='active'
        and verified_at<=now() and starts_at<=now() and (ends_at is null or ends_at>now());
    if not boss_private.bucks_guardian(guardian,kid.id,household) then raise exception 'Guardian scope unavailable'; end if;
    insert into public.boss_bucks_access(wallet_id,person_id,guardian_relationship_id,organization_id,access_kind,starts_at)
      select wallet,guardian,id,org,'manager',now() from boss_private.effective_guardian_relationships
      where guardian_person_id=guardian and dependent_person_id=kid.id and authority_status='active'
        and verified_at<=now() and starts_at<=now() and (ends_at is null or ends_at>now());
    insert into boss_private.review_child_accounts(wallet_id,organization_id,child_id,benefit_from,benefit_until)
      values(wallet,org,kid.id,current_date,(current_date + interval '1 year')::date) returning id into acct;
    if (select count(*) from boss_private.review_child_scope s where s.id=acct)<>1 then raise exception 'Invalid access';end if;
    insert into boss_private.review_child_items(account_id,label,amount_minor) values(acct,'Synthetic team grant',kid.credit) returning id into item;
    insert into boss_private.review_child_entries(account_id,item_id) values(acct,item);
    insert into boss_private.review_child_items(account_id,label,amount_minor) values(acct,'TEST team fee',-kid.fee);
  end loop;
end $$;
