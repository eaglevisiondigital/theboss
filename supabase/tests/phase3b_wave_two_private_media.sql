begin;

create temp table wave_proofs (name text primary key) on commit drop;
create temp table wave_values (name text primary key, id uuid not null) on commit drop;
grant insert on wave_proofs to authenticated, anon;
grant select, insert on wave_values to authenticated;
create function pg_temp.id(label text) returns uuid language sql immutable as $$
  select md5('wave-media:' || label)::uuid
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
    when label = 'unknown' then null when label = 'nonfinite' then '-infinity'::date else current_date - interval '30 years' end
from unnest(array['guardian','child','unknown','nonfinite','merchant','owner','recipient','other','unverified']) label;
insert into auth.users (id, email, email_confirmed_at)
select pg_temp.id('auth-' || label), label || '@wave.example.invalid',
  case when label <> 'unverified' then now() end
from unnest(array['guardian','child','unknown','nonfinite','merchant','owner','recipient','other','unverified']) label;
insert into auth.sessions (id, user_id)
select pg_temp.id('session-' || label), pg_temp.id('auth-' || label)
from unnest(array['guardian','child','unknown','nonfinite','merchant','owner','recipient','other','unverified']) label;
insert into public.user_accounts (person_id, auth_user_id, account_status)
select pg_temp.id(label), pg_temp.id('auth-' || label), 'active'
from unnest(array['guardian','child','unknown','nonfinite','merchant','owner','recipient','other','unverified']) label;
insert into public.organizations (id, name, slug)
values (pg_temp.id('org'), 'Synthetic organization', 'wave-media-org'),
  (pg_temp.id('other-org'), 'Synthetic other organization', 'wave-media-other-org');
insert into public.role_assignments
  (person_id, role_id, scope_type, scope_id, organization_id, starts_at)
select pg_temp.id('owner'), id, 'organization', pg_temp.id('org'), pg_temp.id('org'), now()
from public.roles where key = 'organization_administrator';
insert into public.merchant_markets (id, country, region, market)
values (pg_temp.id('market'), 'US', 'Test', 'wave-media');
insert into public.merchants (id, name, category, primary_market_id, status, created_by)
values (pg_temp.id('store'), 'Synthetic merchant', 'retail', pg_temp.id('market'), 'active', pg_temp.id('merchant'));
insert into public.merchant_access_assignments
  (merchant_id, person_id, role_id, granted_by, starts_at)
select pg_temp.id('store'), pg_temp.id('merchant'), id, pg_temp.id('owner'), now()
from public.roles where key = 'merchant_owner';

insert into public.participants (id, person_id)
values (pg_temp.id('participant'), pg_temp.id('child'));
insert into public.guardian_relationships
  (id, guardian_person_id, dependent_person_id, authority_status, verified_at, can_manage_profile, starts_at)
values (pg_temp.id('relationship'), pg_temp.id('guardian'), pg_temp.id('child'), 'active', now(), true, now());
select pg_temp.proof('media bucket is private',
  (select not public from storage.buckets where id = 'boss-private-media'));

set local role authenticated;
select pg_temp.sign_in('child');
select pg_temp.denied('participant cannot self-authorize when under adult age',
  $$select public.boss_wave2_media('opt_in', pg_temp.id('child'), p_purpose => 'photos_videos')$$, 'PT403');
select pg_temp.sign_in('unknown');
select pg_temp.denied('unknown age fails closed',
  $$select public.boss_wave2_media('opt_in', pg_temp.id('unknown'), p_purpose => 'photos_videos')$$, 'PT403');
select pg_temp.sign_in('nonfinite');
select pg_temp.denied('nonfinite date of birth fails closed',
  $$select public.boss_wave2_media('opt_in', pg_temp.id('nonfinite'), p_purpose => 'photos_videos')$$, 'PT403');
select pg_temp.sign_in('guardian');
select pg_temp.proof('verified guardian sees their dependent with no default consent', exists (
  select 1 from jsonb_array_elements(public.boss_wave2_media_read()->'subjects') subject
  where subject->>'id' = pg_temp.id('child')::text and subject->'consents' = '[]'
));
select pg_temp.proof('promotional permission is a separate opt-in',
  public.boss_wave2_media('opt_in', pg_temp.id('child'), p_purpose => 'promotional_media') = '{"authorized":true}'::jsonb);
select pg_temp.denied('promotional consent cannot authorize private photos',
  $$select public.boss_wave2_media('upload_intent', pg_temp.id('child'), pg_temp.id('image'),
    p_mime => 'image/png', p_size => 24, p_sha256 => repeat('a',64))$$,'PT403');
select pg_temp.proof('a guardian can opt into private photos', public.boss_wave2_media(
  'opt_in', pg_temp.id('child'), p_purpose => 'photos_videos') = '{"authorized":true}'::jsonb);
select pg_temp.denied('unsafe MIME is denied before an intent exists',
  $$select public.boss_wave2_media('upload_intent', pg_temp.id('child'), pg_temp.id('image'),
    p_mime => 'image/svg+xml', p_size => 24, p_sha256 => repeat('a',64))$$, 'PT422');
select pg_temp.proof('exact private upload intent is created', public.boss_wave2_media(
  'upload_intent', pg_temp.id('child'), pg_temp.id('image'), p_mime => 'image/png',
  p_size => 24, p_sha256 => repeat('a',64))->>'status' = 'upload_pending');
select pg_temp.denied('same intent cannot be replayed with changed content',
  $$select public.boss_wave2_media('upload_intent', pg_temp.id('child'), pg_temp.id('image'),
    p_mime => 'image/png', p_size => 24, p_sha256 => repeat('b',64))$$, 'PT409');
select pg_temp.denied('upload cannot complete without backend bytes',
  $$select public.boss_wave2_media('upload_complete', pg_temp.id('child'), pg_temp.id('image'))$$, 'PT422');
select set_config('storage.operation', 'object.upload', true);
select pg_temp.denied('incorrect metadata size fails the exact storage upload policy',
  $$insert into storage.objects (bucket_id, name, metadata) values ('boss-private-media',
    pg_temp.id('child') || '/' || pg_temp.id('image') || '.png', '{"size":25,"mimetype":"image/png"}')$$, '42501');
insert into storage.objects (bucket_id, name, metadata) values ('boss-private-media',
  pg_temp.id('child') || '/' || pg_temp.id('image') || '.png', '{"size":24,"mimetype":"image/png"}');
select pg_temp.proof('stored private bytes await scan interface', public.boss_wave2_media(
  'upload_complete', pg_temp.id('child'), pg_temp.id('image'))->>'status' = 'awaiting_scan');
select pg_temp.denied('unscanned upload cannot obtain an access lease',
  $$select public.boss_wave2_media('access', pg_temp.id('child'), pg_temp.id('image'))$$, 'PT403');
select pg_temp.denied('signed guardian cannot invoke scanner result interface',
  $$select boss_private.wave2_media_scan_result(pg_temp.id('image'), repeat('a',64), 'clean')$$, '42501');

-- Keep two other objects for blocked and racing withdrawal cases. Sharing
-- the digest must never share a lease or a scan transition.
do $$
declare media uuid;
begin
  foreach media in array array[pg_temp.id('blocked'), pg_temp.id('pending')] loop
    perform public.boss_wave2_media('upload_intent', pg_temp.id('child'), media,
      p_mime => 'image/png', p_size => 24, p_sha256 => repeat('a',64));
    insert into storage.objects (bucket_id, name, metadata) values ('boss-private-media',
      pg_temp.id('child') || '/' || media || '.png', '{"size":24,"mimetype":"image/png"}');
    perform public.boss_wave2_media('upload_complete', pg_temp.id('child'), media);
  end loop;
end
$$;
reset role;
select pg_temp.proof('scanner result must match prepared immutable-byte digest',
  not boss_private.wave2_media_scan_result(pg_temp.id('image'), repeat('b',64), 'clean'));
select pg_temp.proof('scanner interface accepts matching digest without worker grants',
  boss_private.wave2_media_scan_result(pg_temp.id('image'), repeat('a',64), 'clean'));
select pg_temp.proof('worker can block one exact object',
  boss_private.wave2_media_scan_result(pg_temp.id('blocked'), repeat('a',64), 'blocked'));
select pg_temp.proof('clean replay cannot reverse a block or duplicate a release',
  not boss_private.wave2_media_scan_result(pg_temp.id('blocked'), repeat('a',64), 'clean')
  and not boss_private.wave2_media_scan_result(pg_temp.id('image'), repeat('a',64), 'clean'));

set local role authenticated;
select pg_temp.sign_in('merchant');
select pg_temp.proof('merchant signed listing exposes no guardian or participant data',
  not exists (select 1 from jsonb_array_elements(public.boss_wave2_media_read()->'subjects') subject
    where subject->>'id' in (pg_temp.id('guardian')::text, pg_temp.id('child')::text)));
select pg_temp.denied('merchant cannot fetch exact dependent media',
  $$select public.boss_wave2_media('access', pg_temp.id('child'), pg_temp.id('image'))$$, 'PT403');
select pg_temp.denied('merchant cannot bypass through private media table',
  $$select object_name from boss_private.wave2_media$$, '42501');
select pg_temp.sign_in('guardian');
select pg_temp.denied('blocked media cannot receive a lease',
  $$select public.boss_wave2_media('access', pg_temp.id('child'), pg_temp.id('blocked'))$$, 'PT403');
select pg_temp.proof('a guardian may opt into public profile media',
  public.boss_wave2_media('opt_in', pg_temp.id('child'), p_purpose => 'public_profile') = '{"authorized":true}'::jsonb);
select pg_temp.proof('withdrawing public profile media does not withdraw private photos',
  public.boss_wave2_media('withdraw', pg_temp.id('child'), p_purpose => 'public_profile') = '{"authorized":false}'::jsonb);
select pg_temp.proof('verified guardian gains an exact audited private lease', public.boss_wave2_media(
  'access', pg_temp.id('child'), pg_temp.id('image'))->>'object_name' =
  (pg_temp.id('child') || '/' || pg_temp.id('image') || '.png'));
select set_config('storage.operation', 'object.get_authenticated', true);
select pg_temp.proof('lease allows the exact authenticated object access operation',
  (select count(*) from storage.objects where bucket_id = 'boss-private-media') = 1);
select set_config('storage.operation', 'object.get_signed_url', true);
select pg_temp.proof('lease never permits a reusable signed URL',
  (select count(*) from storage.objects where bucket_id = 'boss-private-media') = 0);
select set_config('storage.operation', 'object.get_authenticated', true);
select pg_temp.proof('guardian can withdraw only the photos purpose',
  public.boss_wave2_media('withdraw', pg_temp.id('child'), p_purpose => 'photos_videos') = '{"authorized":false}'::jsonb);
select pg_temp.proof('withdrawal closes an existing Storage lease immediately',
  (select count(*) from storage.objects where bucket_id = 'boss-private-media') = 0);
select pg_temp.proof('withdrawal removes history from signed projections but preserves independent permissions',
  exists (select 1 from jsonb_array_elements(public.boss_wave2_media_read()->'subjects') subject
    where subject->>'id' = pg_temp.id('child')::text and subject->'items' = '[]'
      and subject->'consents' = '["promotional_media"]'::jsonb));
select public.boss_wave2_media('withdraw', pg_temp.id('child'), p_purpose => 'photos_videos');
select public.boss_wave2_media('opt_in', pg_temp.id('child'), p_purpose => 'photos_videos');
reset role;
select pg_temp.proof('a late clean verdict cannot revive a withdrawn upload after renewed consent',
  not boss_private.wave2_media_scan_result(pg_temp.id('pending'), repeat('a',64), 'clean'));
select pg_temp.proof('withdrawal covers available, blocked and pending objects once each',
  (select count(*) = 3 and bool_and(status = 'withdrawn') from boss_private.wave2_media where person_id = pg_temp.id('child'))
  and (select count(*) = 3 and count(distinct resource_id) = 3 from public.audit_events
    where action = 'media.withdraw_item' and scope_id = pg_temp.id('child')));
set local role authenticated;
select pg_temp.denied('old media stays unavailable after renewed consent',
  $$select public.boss_wave2_media('access', pg_temp.id('child'), pg_temp.id('image'))$$, 'PT403');
select pg_temp.proof('renewed consent does not revive the old lease',
  (select count(*) from storage.objects where bucket_id = 'boss-private-media') = 0);
select pg_temp.proof('explicit removal is requestable without opening storage delete',
  public.boss_wave2_media('remove', pg_temp.id('child'), pg_temp.id('image'))->>'status' = 'removed');
select public.boss_wave2_media('remove', pg_temp.id('child'), pg_temp.id('image'));

reset role;
select pg_temp.proof('scan and removal audits are minimal and idempotent',
  (select count(*) = 2 and bool_and(after_data = case resource_id when pg_temp.id('image')
     then '{"result":"clean"}'::jsonb else '{"result":"blocked"}'::jsonb end)
    from public.audit_events where action = 'media.scan_result' and resource_id in (pg_temp.id('image'), pg_temp.id('blocked')))
  and (select count(*) = 1 and bool_and(after_data = '{"purpose":"photos_videos"}'::jsonb)
    from public.audit_events where action = 'media.remove' and resource_id = pg_temp.id('image')));
select pg_temp.proof('sensitive access and withdrawal audit only purpose', exists (
  select 1 from public.audit_events where resource_id = pg_temp.id('image')
    and action = 'media.access' and actor_person_id = pg_temp.id('guardian') and after_data = '{"purpose":"photos_videos"}')
  and exists (select 1 from public.audit_events where resource_id = pg_temp.id('image')
    and action = 'media.withdraw_item' and after_data = '{"purpose":"photos_videos"}'));
select pg_temp.proof('logical removal retains the exact private object while retention policy is pending',
  exists (select 1 from storage.objects where bucket_id = 'boss-private-media'
    and name = pg_temp.id('child') || '/' || pg_temp.id('image') || '.png')
  and not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects'
    and cmd in ('UPDATE','DELETE','ALL') and coalesce(qual,'') like '%wave2_media%'));

select count(*) as passed_assertions from wave_proofs;
rollback;
