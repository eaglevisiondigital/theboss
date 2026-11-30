-- Disposable local PostgreSQL only. Auth placeholders come from local-bootstrap.sql.
\set ON_ERROR_STOP on
create function pg_temp.preview_id(label text) returns uuid language sql immutable as $$
  select md5('r10-signed-preview:' || label)::uuid
$$;
create function pg_temp.auth_id(label text) returns uuid language sql immutable as $$
  select md5('local-preview-auth:' || label)::uuid
$$;

insert into auth.users (id, email, email_confirmed_at)
select pg_temp.auth_id(persona), persona || '@r10-preview.example.invalid', now()
from unnest(array['org-a', 'org-b', 'dual-org', 'merchant', 'guardian',
  'youth', 'outsider', 'member-a', 'member-b']) as persona;

set boss.preview_environment = 'round10-throwaway';
\ir round10_access_fixtures.sql
reset boss.preview_environment;

begin;
create temp table preview_fixture_checks (label text primary key, passed boolean not null check (passed));
grant insert on preview_fixture_checks to authenticated;
grant execute on function pg_temp.preview_id(text), pg_temp.auth_id(text) to authenticated;

insert into preview_fixture_checks values ('confirmed Auth personas map to nine active people', (
  select count(*) = 9 and bool_and(a.account_status = 'active' and u.email_confirmed_at is not null
    and a.person_id = pg_temp.preview_id(split_part(u.email, '@', 1)))
  from public.user_accounts a join auth.users u on u.id = a.auth_user_id
));
insert into preview_fixture_checks values ('both synthetic organizations and their memberships exist',
  (select count(*) = 2 from public.organizations where id in (
    pg_temp.preview_id('org-A'), pg_temp.preview_id('org-B')))
  and (select count(*) = 8 from public.organization_memberships where organization_id in (
    pg_temp.preview_id('org-A'), pg_temp.preview_id('org-B')))
);
insert into preview_fixture_checks values ('synthetic guardian, youth and participant are linked',
  exists (select from public.guardian_relationships where id = pg_temp.preview_id('guardianship')
    and guardian_person_id = pg_temp.preview_id('guardian')
    and dependent_person_id = pg_temp.preview_id('youth'))
  and exists (select from public.participants where id = pg_temp.preview_id('participant')
    and person_id = pg_temp.preview_id('youth'))
);

-- The local SQL shim checks the policies with a synthetic request subject.
-- It cannot issue or verify managed Auth browser sessions.
set local role authenticated;
select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.auth_id('org-a'),
  'role', 'authenticated')::text, true) as request_claims \gset
insert into preview_fixture_checks values ('Org A can select its own row and cannot select Org B',
  exists (select from public.organizations where id = pg_temp.preview_id('org-A'))
  and not exists (select from public.organizations where id = pg_temp.preview_id('org-B'))
);

select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.auth_id('guardian'),
  'role', 'authenticated')::text, true) as request_claims \gset
insert into preview_fixture_checks values ('guardian sees the synthetic family rows',
  exists (select from public.people where id = pg_temp.preview_id('youth'))
  and exists (select from public.households where id = pg_temp.preview_id('household'))
  and exists (select from public.guardian_relationships where id = pg_temp.preview_id('guardianship'))
);

select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.auth_id('merchant'),
  'role', 'authenticated')::text, true) as request_claims \gset
insert into preview_fixture_checks values ('merchant has no access to the synthetic family rows',
  not exists (select from public.people where id in (pg_temp.preview_id('guardian'), pg_temp.preview_id('youth')))
  and not exists (select from public.households where id = pg_temp.preview_id('household'))
  and not exists (select from public.guardian_relationships where id = pg_temp.preview_id('guardianship'))
  and not exists (select from public.participants where id = pg_temp.preview_id('participant'))
);

reset role;
select count(*) as passed_assertions from preview_fixture_checks;
select label as passed_behavior from preview_fixture_checks order by label;
rollback;
