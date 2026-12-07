begin;

create temp table wave_proofs (name text primary key) on commit drop;
create temp table wave_values (name text primary key, id uuid not null) on commit drop;
grant insert on wave_proofs to authenticated, anon;
grant select, insert on wave_values to authenticated;
create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('wave-invites:' || label)::uuid
$$;
create function pg_temp.sign_in(label text) returns text language sql as $$
  select set_config('request.jwt.claims', jsonb_build_object('sub', pg_temp.id('auth-' || label),
    'role', 'authenticated', 'is_anonymous', false, 'session_id', pg_temp.id('session-' || label))::text, true)
$$;
create function pg_temp.proof(label text, ok boolean) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL %', label; end if;
  insert into wave_proofs values (label);
  raise notice 'PASS %', label;
end
$$;
create function pg_temp.denied(label text, statement text, expected_error text) returns void language plpgsql as $$
begin
  begin execute statement;
  exception when others then
    if sqlstate <> expected_error then raise; end if;
    perform pg_temp.proof(label, true);
    return;
  end;
  raise exception 'FAIL % unexpectedly permitted', label;
end
$$;

grant execute on function pg_temp.id(text), pg_temp.sign_in(text), pg_temp.proof(text,boolean),
  pg_temp.denied(text,text,text) to authenticated, anon;

insert into public.people (id, display_name, date_of_birth)
select pg_temp.id(label), 'Synthetic ' || label,
  case when label = 'child' then current_date - interval '8 years'
    when label = 'unknown' then null else current_date - interval '30 years' end
from unnest(array['guardian','child','unknown','merchant','owner','recipient','other','unverified']) label;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id('auth-' || label), label || '@wave.example.invalid',
  case when label <> 'unverified' then now() end
from unnest(array['guardian','child','unknown','merchant','owner','recipient','other','unverified']) label;
insert into auth.sessions (id, user_id)
select pg_temp.id('session-' || label), pg_temp.id('auth-' || label)
from unnest(array['guardian','child','unknown','merchant','owner','recipient','other','unverified']) label;
insert into public.user_accounts (person_id, auth_user_id, account_status)
select pg_temp.id(label), pg_temp.id('auth-' || label), 'active'
from unnest(array['guardian','child','unknown','merchant','owner','recipient','other','unverified']) label;
insert into public.organizations (id, name, slug)
values (pg_temp.id('org'), 'Synthetic organization', 'wave-invites-org'),
  (pg_temp.id('other-org'), 'Synthetic other organization', 'wave-invites-other-org');
insert into public.role_assignments
  (person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.id('owner'), id, 'organization', pg_temp.id('org'), pg_temp.id('org'), now()
from public.roles where key = 'organization_administrator';
insert into public.merchant_markets (id, country, region, market)
values (pg_temp.id('market'), 'US', 'Test', 'wave-invites');
insert into public.merchants (id, name, category, primary_market_id, status, created_by)
values (pg_temp.id('store'), 'Synthetic merchant', 'retail', pg_temp.id('market'), 'active', pg_temp.id('merchant'));
insert into public.merchant_access_assignments
  (merchant_id, person_id, role_id, granted_by, starts_at)
select pg_temp.id('store'), pg_temp.id('merchant'), id, pg_temp.id('owner'), now()
from public.roles where key = 'merchant_owner';

select pg_temp.sign_in('owner');
insert into wave_values values ('contact', boss_private.wave2_record_imported_contact(
  pg_temp.id('org'), pg_temp.id('batch'), pg_temp.id('row'), '  ReCIpient@wave.example.invalid '));
select pg_temp.proof('import preserves batch and row with unknown consent and no invitation', exists (
  select 1 from boss_private.wave2_imported_contacts where batch_id = pg_temp.id('batch')
    and row_id = pg_temp.id('row') and organization_id = pg_temp.id('org') and source = 'roster_import'
    and consent_state = 'unknown' and email = 'recipient@wave.example.invalid'
) and not exists (select 1 from boss_private.wave2_invitations));
select pg_temp.proof('identical roster retry keeps provenance', boss_private.wave2_record_imported_contact(
  pg_temp.id('org'), pg_temp.id('batch'), pg_temp.id('row'), 'recipient@wave.example.invalid') =
  (select id from wave_values where name = 'contact'));

set local role authenticated;
select pg_temp.proof('staff sees their authorized organizations', jsonb_array_length(
  public.boss_wave2_invitations('preferences')->'organizations') = 1);
select pg_temp.denied('staff cannot issue in sibling organization',
  $$select public.boss_wave2_invitations('issue', pg_temp.id('other-org'), 'recipient@wave.example.invalid')$$,
  'PT403');
select pg_temp.denied('import contact cannot be rebound to a different address',
  $$select public.boss_wave2_invitations('issue', pg_temp.id('org'), 'other@wave.example.invalid',
    (select id from wave_values where name = 'contact'))$$, 'PT403');
insert into wave_values values ('initial',
  (public.boss_wave2_invitations('issue', pg_temp.id('org'), null,
    (select id from wave_values where name = 'contact'))->>'invitation_id')::uuid);
insert into wave_values values ('replacement',
  (public.boss_wave2_invitations('reissue', null, null, null,
    (select id from wave_values where name = 'initial'))->>'invitation_id')::uuid);
select pg_temp.proof('reissue produces a different code',
  (select count(distinct id) from wave_values where name in ('initial','replacement')) = 2);

select pg_temp.sign_in('other');
select pg_temp.denied('another verified address cannot consume',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'replacement'))$$, 'PT403');
select pg_temp.denied('another verified address cannot revoke',
  $$select public.boss_wave2_invitations('revoke', p_invitation =>
    (select id from wave_values where name = 'replacement'))$$, 'PT403');
select pg_temp.sign_in('merchant');
select pg_temp.proof('merchant sees zero organization management options', jsonb_array_length(
  public.boss_wave2_invitations('preferences')->'organizations') = 0);
select pg_temp.denied('merchant cannot reissue organization invitation',
  $$select public.boss_wave2_invitations('reissue', p_invitation =>
    (select id from wave_values where name = 'replacement'))$$, 'PT403');
select pg_temp.denied('merchant has no imported contact read',
  $$select email from boss_private.wave2_imported_contacts$$, '42501');
select pg_temp.denied('merchant cannot read private invitation list',
  $$select recipient_email from boss_private.wave2_invitations$$, '42501');
select pg_temp.denied('private invitation primitive cannot be called by the merchant',
  $$select boss_private.wave2_issue_invitation('org_contact', pg_temp.id('org'), 'recipient@wave.example.invalid')$$,
  '42501');
select pg_temp.sign_in('unverified');
select pg_temp.denied('an unverified email has no signed redemption session',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'replacement'))$$, 'PT401');
select pg_temp.sign_in('recipient');
select pg_temp.denied('original code cannot redeem after reissue',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'initial'))$$, 'PT403');
select pg_temp.proof('matching verified account redeems once', public.boss_wave2_invitations('accept',
  p_invitation => (select id from wave_values where name = 'replacement')) = '{"accepted":true}'::jsonb);
select pg_temp.denied('consumed code cannot replay',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'replacement'))$$, 'PT403');
select pg_temp.proof('current account can pause optional communications',
  public.boss_wave2_invitations('opt_out') = '{"opted_out":true}'::jsonb);

reset role;
select pg_temp.proof('email, app, push and future channels honor global opt-out', not exists (
  select 1 from unnest(array['in_app','email','push','sms']) channel
    where boss_private.notification_preference(pg_temp.id('recipient'), pg_temp.id('org'), null, channel, 'communications', false)
));
select pg_temp.proof('mandatory notices retain intended delivery', boss_private.notification_preference(
  pg_temp.id('recipient'), pg_temp.id('org'), null, 'email', 'security', true));
select pg_temp.proof('redemption does not grant a role, membership or guardian authority',
  not exists (select 1 from public.role_assignments where person_id = pg_temp.id('recipient'))
  and not exists (select 1 from public.organization_memberships where person_id = pg_temp.id('recipient'))
  and not exists (select 1 from public.guardian_relationships where guardian_person_id = pg_temp.id('recipient')));
select pg_temp.proof('invite audit contains no raw email or imported data',
  (select count(*) from public.audit_events where resource_type = 'invitation') = 4
  and not exists (select 1 from public.audit_events where resource_type = 'invitation'
    and after_data is distinct from '{"kind":"org_contact"}'::jsonb));
select pg_temp.proof('issued and reissued organization invitations each last 15 minutes',
  (select count(*) = 2 and bool_and(expires_at = issued_at + interval '15 minutes')
   from boss_private.wave2_invitations where id in (select id from wave_values)));

set local role authenticated;
select pg_temp.proof('recipient can resume eligible optional communication',
  public.boss_wave2_invitations('resume') = '{"opted_out":false}'::jsonb);
select pg_temp.sign_in('owner');
insert into wave_values values ('revoked',
  (public.boss_wave2_invitations('issue', pg_temp.id('org'), 'recipient@wave.example.invalid')->>'invitation_id')::uuid);
select pg_temp.proof('staff can revoke active code', public.boss_wave2_invitations('revoke',
  p_invitation => (select id from wave_values where name = 'revoked')) = '{"revoked":true}'::jsonb);
select pg_temp.sign_in('recipient');
select pg_temp.denied('revoked code cannot redeem',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'revoked'))$$, 'PT403');
select pg_temp.sign_in('owner');
insert into wave_values values ('expired',
  (public.boss_wave2_invitations('issue', pg_temp.id('org'), 'recipient@wave.example.invalid')->>'invitation_id')::uuid);
reset role;
update boss_private.wave2_invitations
set issued_at = issued_at - interval '15 minutes', expires_at = issued_at
where id = (select id from wave_values where name = 'expired');

set local role authenticated;
select pg_temp.sign_in('recipient');
select pg_temp.denied('matching verified account cannot redeem an expired organization code',
  $$select public.boss_wave2_invitations('accept', p_invitation =>
    (select id from wave_values where name = 'expired'))$$, 'PT403');
select pg_temp.sign_in('owner');
insert into wave_values values ('reissued_expired',
  (public.boss_wave2_invitations('reissue', p_invitation =>
    (select id from wave_values where name = 'expired'))->>'invitation_id')::uuid);
reset role;
select pg_temp.proof('expiry preserves the record and reissue invalidates the old code', exists (
  select 1 from boss_private.wave2_invitations where id = (select id from wave_values where name = 'expired')
    and consumed_at is null and revoked_at is not null and expires_at <= clock_timestamp()
));
select pg_temp.proof('reissue after expiry starts a fresh 15-minute window', exists (
  select 1 from boss_private.wave2_invitations where id = (select id from wave_values where name = 'reissued_expired')
    and expires_at = issued_at + interval '15 minutes' and expires_at > clock_timestamp()
));
set local role authenticated;
select pg_temp.sign_in('owner');
select pg_temp.proof('signed issue and reissue receipts expose an expiration timestamp',
  (public.boss_wave2_invitations('issue', pg_temp.id('org'), 'other@wave.example.invalid')->>'expires_at')::timestamptz > clock_timestamp()
  and (public.boss_wave2_invitations('reissue', p_invitation =>
    (select id from wave_values where name = 'reissued_expired'))->>'expires_at')::timestamptz > clock_timestamp());
insert into wave_values values ('fresh', (public.boss_wave2_invitations('reissue', p_invitation =>
  (select id from wave_values where name = 'reissued_expired'))->>'invitation_id')::uuid);
select pg_temp.sign_in('recipient');
select pg_temp.proof('matching verified account can redeem the fresh reissue', public.boss_wave2_invitations('accept',
  p_invitation => (select id from wave_values where name = 'fresh')) = '{"accepted":true}'::jsonb);
set local role anon;
select pg_temp.denied('anonymous cannot redeem a code',
  $$select public.boss_wave2_invitations('accept', p_invitation => pg_temp.id('invite'))$$, '42501');
reset role;

select count(*) as passed_assertions from wave_proofs;
rollback;
