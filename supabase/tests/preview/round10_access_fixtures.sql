-- Dedicated synthetic preview project only. Auth creates the nine identities.
-- This fixture has no provider credentials, financial transactions, or signing keys.
\set ON_ERROR_STOP on
begin;
do $$
begin
  if current_setting('boss.preview_environment', true) is distinct from 'round10-throwaway' then
    raise exception 'Only the designated disposable synthetic database may be seeded';
  end if;
  if (select count(*) from auth.users) <> 9
    or exists (select 1 from auth.users
      where email is null or email_confirmed_at is null or is_anonymous
        or deleted_at is not null or banned_until > now() or email not in (
        'org-a@r10-preview.example.invalid', 'org-b@r10-preview.example.invalid',
        'dual-org@r10-preview.example.invalid', 'merchant@r10-preview.example.invalid',
        'guardian@r10-preview.example.invalid', 'youth@r10-preview.example.invalid',
        'outsider@r10-preview.example.invalid', 'member-a@r10-preview.example.invalid',
        'member-b@r10-preview.example.invalid'
      ))
    or exists (select 1 from public.people)
    or exists (select 1 from public.organizations) then
    raise exception 'Expected nine confirmed, active synthetic Auth personas and a pristine data set';
  end if;
end
$$;

create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('r10-signed-preview:' || label)::uuid
$$;

insert into public.people(id, display_name, date_of_birth)
select pg_temp.id(split_part(email, '@', 1)), split_part(email, '@', 1),
       case when email like 'youth@%' then current_date - interval '12 years' else date '1980-01-01' end
from auth.users where email like '%@r10-preview.example.invalid';

insert into public.user_accounts(auth_user_id, person_id, account_status)
select id, pg_temp.id(split_part(email, '@', 1)), 'active'
from auth.users where email like '%@r10-preview.example.invalid';

insert into public.organizations(id, name, slug)
values (pg_temp.id('org-A'), 'Synthetic Org A', 'r10-org-a'),
       (pg_temp.id('org-B'), 'Synthetic Org B', 'r10-org-b');

insert into public.organization_memberships(organization_id, person_id, starts_at)
select pg_temp.id(organization), pg_temp.id(person), now() - interval '1 day'
from (values ('org-A','org-a'), ('org-B','org-b'), ('org-A','dual-org'), ('org-B','dual-org'),
             ('org-A','guardian'), ('org-A','youth'), ('org-A','member-a'), ('org-B','member-b')) membership(organization,person);

insert into public.role_assignments(person_id, role_id, scope_type, starts_at)
select pg_temp.id('merchant'), id, 'platform', now() - interval '1 day'
from public.roles where key = 'merchant_network_staff';

insert into public.households(id, name) values (pg_temp.id('household'), 'Synthetic household');
insert into public.household_memberships(household_id, person_id, starts_at, is_primary_contact)
values (pg_temp.id('household'), pg_temp.id('guardian'), now() - interval '1 day', true),
       (pg_temp.id('household'), pg_temp.id('youth'), now() - interval '1 day', false);
insert into public.guardian_relationships(id, guardian_person_id, dependent_person_id,
  authority_status, verified_at, starts_at, can_manage_profile)
values (pg_temp.id('guardianship'), pg_temp.id('guardian'), pg_temp.id('youth'),
        'active', now() - interval '1 day', now() - interval '1 day', true);
insert into public.participants(id, person_id, participant_type)
values (pg_temp.id('participant'), pg_temp.id('youth'), 'athlete');

commit;
