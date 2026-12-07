-- Transaction-only synthetic session issuer and RLS replay for the disposable test cluster.
\echo Round 5 signed synthetic session replay
begin;

do $$
begin
  if inet_server_addr() is not null or inet_client_addr() is not null then
    raise exception 'Run only in the disposable PostgreSQL test cluster';
  end if;
end
$$;

create extension if not exists pgcrypto with schema public;

create temp table signing_key (key bytea not null);
insert into signing_key values (public.gen_random_bytes(32));
revoke all on signing_key from public, authenticated;

create temp table assertions (label text primary key);
grant select, insert on assertions to authenticated;

create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('r5-signed-preview:' || label)::uuid
$$;

create function pg_temp.base64url(input bytea) returns text language sql immutable as $$
  select rtrim(translate(encode(input, 'base64'), E'+/\n', '-_'), '=')
$$;

create function pg_temp.decode64(input text) returns bytea language sql immutable as $$
  select decode(translate(input, '-_', '+/') || repeat('=', (4 - length(input) % 4) % 4), 'base64')
$$;

create function pg_temp.issue(label text, lifetime_seconds integer default 300)
returns text language sql as $$
  with token as (
    select pg_temp.base64url(convert_to('{"alg":"HS256","typ":"JWT"}', 'UTF8')) || '.' ||
           pg_temp.base64url(convert_to(jsonb_build_object(
             'iss', 'urn:boss:synthetic-preview', 'aud', 'authenticated', 'role', 'authenticated',
             'is_anonymous', false, 'sub', user_id, 'session_id', id,
             'exp', floor(extract(epoch from clock_timestamp()))::bigint + lifetime_seconds
           )::text, 'UTF8')) as contents
    from auth.sessions where id = pg_temp.id('session-' || label)
  )
  select contents || '.' || pg_temp.base64url(public.hmac(convert_to(contents,'UTF8'), key, 'sha256'))
  from token cross join pg_temp.signing_key
$$;

create function pg_temp.verify(token text) returns jsonb language plpgsql as $$
declare
  parts text[] := string_to_array(token, '.');
  claims jsonb;
begin
  if coalesce(cardinality(parts), 0) <> 3
    or parts[1] <> pg_temp.base64url(convert_to('{"alg":"HS256","typ":"JWT"}', 'UTF8'))
    or parts[3] <> (
      select pg_temp.base64url(public.hmac(convert_to(parts[1] || '.' || parts[2], 'UTF8'), key, 'sha256'))
      from pg_temp.signing_key
    )
  then
    return null;
  end if;
  claims := convert_from(pg_temp.decode64(parts[2]), 'UTF8')::jsonb;
  if claims->>'iss' is distinct from 'urn:boss:synthetic-preview'
    or claims->>'aud' is distinct from 'authenticated'
    or claims->>'role' is distinct from 'authenticated'
    or claims->'is_anonymous' is distinct from 'false'::jsonb
    or not coalesce((claims->>'exp')::bigint > extract(epoch from clock_timestamp()), false)
    or not exists (
      select 1 from auth.sessions s join auth.users u on u.id = s.user_id
      where s.id = (claims->>'session_id')::uuid and s.user_id = (claims->>'sub')::uuid
        and s.not_after > now() and not u.is_anonymous
    )
  then
    return null;
  end if;
  return claims;
end
$$;

revoke all on function pg_temp.issue(text, integer), pg_temp.verify(text) from public, authenticated;

create function pg_temp.expect(label text, passed boolean) returns void language plpgsql as $$
begin
  if passed is distinct from true then raise exception 'FAIL %', label; end if;
  insert into pg_temp.assertions values (label);
end
$$;

insert into auth.users(id, email, is_anonymous)
select pg_temp.id('auth-' || label), label || '@r5.example.invalid', false
from unnest(array['org-a','org-b','dual-org','merchant','guardian','youth','outsider','member-a','member-b']) label;

insert into auth.sessions(id, user_id, not_after)
select pg_temp.id('session-' || split_part(email, '@', 1)), id, now() + interval '10 minutes'
from auth.users where email like '%@r5.example.invalid';

insert into public.people(id, display_name, date_of_birth)
select pg_temp.id(split_part(email, '@', 1)), split_part(email, '@', 1),
       case when email like 'youth@%' then current_date - interval '12 years' else date '1980-01-01' end
from auth.users where email like '%@r5.example.invalid';

insert into public.user_accounts(auth_user_id, person_id, account_status)
select id, pg_temp.id(split_part(email, '@', 1)), 'active'
from auth.users where email like '%@r5.example.invalid';

insert into public.organizations(id, name, slug)
values (pg_temp.id('org-A'), 'Synthetic Org A', 'r5-org-a'),
       (pg_temp.id('org-B'), 'Synthetic Org B', 'r5-org-b');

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

select pg_temp.expect('expired token rejected', pg_temp.verify(pg_temp.issue('org-a', -1)) is null);
select pg_temp.expect('modified signature rejected', pg_temp.verify(pg_temp.issue('org-a') || 'x') is null);

create temp table requests (label text primary key, claims jsonb not null);
insert into requests
select label, pg_temp.verify(pg_temp.issue(label))
from unnest(array['org-a','org-b','dual-org','merchant','guardian','youth','outsider','member-a','member-b']) label;

-- Simulate the Data API boundary after cryptographic verification. Each read uses
-- the same non-bypass role and transaction-local claims contract as the Data API.
grant select on requests to authenticated;
grant execute on function pg_temp.id(text), pg_temp.expect(text, boolean) to authenticated;
set local role authenticated;

do $$
declare
  request record;
  expected_orgs integer;
begin
  for request in select label, claims from pg_temp.requests order by label loop
    perform set_config('request.jwt.claims', request.claims::text, true);
    expected_orgs := case request.label
      when 'dual-org' then 2 when 'merchant' then 0 when 'outsider' then 0 else 1
    end;
    perform pg_temp.expect(request.label || ' signed subject and organization RLS',
      auth.uid() = pg_temp.id('auth-' || request.label) and
      (select count(*) from public.organizations where id in (pg_temp.id('org-A'), pg_temp.id('org-B'))) = expected_orgs);
  end loop;
end
$$;

select set_config('request.jwt.claims', (select claims::text from requests where label = 'org-a'), true) is not null;
select pg_temp.expect('Org A sees its row and Org B is filtered at RLS',
  exists (select 1 from public.organizations where id = pg_temp.id('org-A'))
  and not exists (select 1 from public.organizations where id = pg_temp.id('org-B')));

select set_config('request.jwt.claims', (select claims::text from requests where label = 'guardian'), true) is not null;
select pg_temp.expect('guardian sees synthetic family fixture',
  exists (select 1 from public.people where id = pg_temp.id('youth'))
  and exists (select 1 from public.households where id = pg_temp.id('household'))
  and exists (select 1 from public.guardian_relationships where id = pg_temp.id('guardianship')));

select set_config('request.jwt.claims', (select claims::text from requests where label = 'merchant'), true) is not null;
select pg_temp.expect('merchant is denied youth, participant, household and guardian rows',
  not exists (select 1 from public.people where id in (pg_temp.id('youth'), pg_temp.id('guardian')))
  and not exists (select 1 from public.participants where id = pg_temp.id('participant'))
  and not exists (select 1 from public.households where id = pg_temp.id('household'))
  and not exists (select 1 from public.guardian_relationships where id = pg_temp.id('guardianship')));

select count(*) as passed_assertions from assertions;
select label as passed_behavior from assertions order by label;
rollback;
