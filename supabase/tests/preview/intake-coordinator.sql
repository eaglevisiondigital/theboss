-- Optional, isolated Platform Synthetic fixture after round10_access_fixtures.sql.
-- Deliberately separate from migrations. No users, payment roles or cash balances.
do $$
declare
  org constant uuid := md5('r10-signed-preview:org-A')::uuid;
  actor constant uuid := md5('r10-signed-preview:org-a')::uuid;
begin
  if current_setting('boss.preview_environment', true) is distinct from 'round10-throwaway'
      or (select count(*) from auth.users) <> 9
      or exists (select from auth.users where email is null or email not like '%@r10-preview.example.invalid')
      or (select count(*) from public.organizations) <> 2
      or (select count(*) from public.people) <> 9
      or not exists (
        select from public.organizations o
        join public.organization_memberships m on m.organization_id = o.id and m.status = 'active'
        join public.user_accounts a on a.person_id = m.person_id and a.account_status = 'active'
        join auth.users u on u.id = a.auth_user_id and u.email_confirmed_at is not null
        where o.id = org and o.slug = 'r10-org-a' and o.status = 'active'
          and m.person_id = actor and u.email = 'org-a@r10-preview.example.invalid'
      )
      or exists (select from public.role_assignments where person_id = actor)
      or exists (select from public.organization_modules where organization_id = org) then
    raise exception 'Expected the unmodified disposable Org A preview fixture';
  end if;

  insert into public.organization_modules(organization_id, module_id, status, source, configuration)
    select org, id, 'active', 'synthetic intake proof',
      jsonb_build_object('intake_approved', key = 'fundraising') from public.modules
    where key in ('fundraising', 'money_board') and status = 'active';
  insert into public.role_assignments(person_id, role_id, scope_type, scope_id, organization_id)
    select actor, id, 'organization', org, org from public.roles
    where key = 'organization_administrator' and status = 'active';
  if not boss_private.fundraising_role(actor, 'fundraising.publish', org)
      or not boss_private.fundraising_role(actor, 'money_board.manage', org)
      or not boss_private.fundraising_module(org, 'fundraising')
      or not boss_private.fundraising_module(org, 'money_board') then
    raise exception 'Expected active Org A fundraising permissions and modules';
  end if;
end
$$;
