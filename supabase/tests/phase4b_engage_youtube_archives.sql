begin;
\ir phase5a/fixture.sql

insert into public.organization_modules (organization_id, module_id, status, starts_at)
select pg_temp.f('org'), id, 'active', now() - interval '1 day' from public.modules where key = 'engage';
insert into public.team_memberships (organization_id, team_id, person_id, membership_type, starts_at)
values (pg_temp.f('org'), pg_temp.f('falcons'), pg_temp.f('parent'), 'guardian', now() - interval '1 day');

insert into public.people (id, display_name) values (pg_temp.f('merchant'), 'Synthetic Archive Merchant');
insert into auth.users (id, email, email_confirmed_at)
values (pg_temp.f('auth-merchant'), 'archive-merchant@phase5a.example.invalid', now() - interval '1 day');
insert into auth.sessions (id, user_id) values (pg_temp.f('session-merchant'), pg_temp.f('auth-merchant'));
insert into public.user_accounts (person_id, auth_user_id, account_status)
values (pg_temp.f('merchant'), pg_temp.f('auth-merchant'), 'active');
insert into public.merchant_markets (id, country, region, market)
values (pg_temp.f('archive-market'), 'US', 'Synthetic archive region', 'Synthetic archive market');
insert into public.merchants (id, name, category, primary_market_id, created_by)
values (pg_temp.f('archive-merchant'), 'Synthetic Archive Merchant', 'services', pg_temp.f('archive-market'), pg_temp.f('merchant'));
insert into public.merchant_access_assignments (merchant_id, person_id, role_id, granted_by, starts_at)
select pg_temp.f('archive-merchant'), pg_temp.f('merchant'), id, pg_temp.f('merchant'), now() - interval '1 day'
from public.roles where key = 'merchant_owner';

select pg_temp.check('private channel and archive rows have no API grants', 'acl',
  not has_table_privilege('authenticated', 'boss_private.engage_youtube_channels', 'select,insert,update,delete')
  and not has_table_privilege('authenticated', 'boss_private.engage_youtube_game_archives', 'select,insert,update,delete')
  and (select count(*) = 2 and bool_and(relrowsecurity) from pg_class where oid in (
    'boss_private.engage_youtube_channels'::regclass, 'boss_private.engage_youtube_game_archives'::regclass)));
select pg_temp.check('anonymous callers cannot read or mutate archives', 'acl',
  not has_function_privilege('anon', 'public.boss_engage_youtube_settings(uuid)', 'execute')
  and not has_function_privilege('anon', 'public.boss_engage_youtube_change(uuid,integer,text,text,uuid)', 'execute')
  and not has_function_privilege('anon', 'public.boss_engage_youtube_team_archives(uuid)', 'execute'));

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.create_game('archive', 'external');
select pg_temp.game_op('game.roster.snapshot', 'archive');
select pg_temp.game_op('game.operator.assign', 'archive', jsonb_build_object(
  'person_id', pg_temp.f('admin'), 'role_assignment_id', pg_temp.f('role-admin'),
  'function_key', 'game_administrator', 'team_id', pg_temp.f('falcons'), 'ends_at', now() + interval '1 hour'));
select pg_temp.game_op('game.start', 'archive');
select pg_temp.game_op('game.finalize', 'archive');
select pg_temp.check('authorized organization staff can connect a YouTube channel', 'channel',
  public.boss_engage_youtube_change(pg_temp.f('org'), 0, 'channel', 'UCabcdefghijklmnopqrstuv') = 1);
select pg_temp.denied('channel setup does not confirm rights', format(
  'select public.boss_engage_youtube_change(%L,1,%L,%L,%L)', pg_temp.f('org'), 'archive', 'OwnedVideo1',
  (select id from phase5a_games where label = 'archive')), 'PT422');
select pg_temp.denied('stale rights review does not change current settings', format(
  'select public.boss_engage_youtube_change(%L,0,%L)', pg_temp.f('org'), 'confirm'), 'PT409');
select pg_temp.check('an authorized confirmation independently advances rights review', 'rights',
  public.boss_engage_youtube_change(pg_temp.f('org'), 1, 'confirm') = 2);
select pg_temp.check('organization staff can associate a completed game with the current channel', 'archive',
  public.boss_engage_youtube_change(pg_temp.f('org'), 2, 'archive', 'OwnedVideo1',
    (select id from phase5a_games where label = 'archive')) = 3);
select pg_temp.actor('parent');
select pg_temp.check('team audience gets only the channel and its own permitted game archive', 'scope',
  public.boss_engage_youtube_team_archives(pg_temp.f('falcons')) =
    '{"channel_id":"UCabcdefghijklmnopqrstuv","games":[{"title":"Synthetic Game Center external","video_id":"OwnedVideo1"}]}'::jsonb);
select pg_temp.check('team membership does not allow rights/settings reads or sibling archive discovery', 'scope',
  public.boss_engage_youtube_settings(pg_temp.f('org')) is null
  and public.boss_engage_youtube_team_archives(pg_temp.f('wildcats')) is null);
select pg_temp.denied('team viewer cannot withdraw organization rights', format(
  'select public.boss_engage_youtube_change(%L,3,%L)', pg_temp.f('org'), 'withdraw'));
select pg_temp.actor('other-admin');
select pg_temp.check('another organization has no archive context by inference', 'scope',
  public.boss_engage_youtube_team_archives(pg_temp.f('falcons')) is null
  and public.boss_engage_youtube_settings(pg_temp.f('org')) is null);
select pg_temp.actor('merchant');
select pg_temp.check('merchant ownership gives no team archive or organization rights context', 'scope',
  public.boss_engage_youtube_team_archives(pg_temp.f('falcons')) is null
  and public.boss_engage_youtube_settings(pg_temp.f('org')) is null);
select pg_temp.actor('admin');
select pg_temp.check('organization rights withdrawal advances the revision', 'rights',
  public.boss_engage_youtube_change(pg_temp.f('org'), 3, 'withdraw') = 4);
select pg_temp.actor('parent');
select pg_temp.check('withdrawal suppresses the channel and archive for viewers', 'rights',
  public.boss_engage_youtube_team_archives(pg_temp.f('falcons')) is null);
select pg_temp.actor('admin');
select pg_temp.check('replacement channel always reopens rights review', 'rights',
  public.boss_engage_youtube_change(pg_temp.f('org'), 4, 'channel', 'UCABCDEFGHIJKLMNOPQRSTUV') = 5);
select pg_temp.check('replacement channel cannot inherit old archive video links', 'archive',
  public.boss_engage_youtube_settings(pg_temp.f('org'))->>'rights_status' = 'pending'
  and public.boss_engage_youtube_settings(pg_temp.f('org'))->'games'->0->'video_id' = 'null'::jsonb);

reset role;
select pg_temp.check('rights review and changes are audited without YouTube locators or youth fields', 'audit', (
  select count(*) = 5 and bool_and(after_data ? 'rights_status' and not (after_data ? 'video_id') and not (after_data ? 'channel_id'))
  from public.audit_events where organization_id = pg_temp.f('org') and action like 'engage.youtube.%'
));
update public.organization_memberships set status = 'inactive'
where organization_id = pg_temp.f('org') and person_id = pg_temp.f('admin');
set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.check('an organization role without its current membership cannot read review settings', 'scope',
  public.boss_engage_youtube_settings(pg_temp.f('org')) is null);
reset role;
select count(*) as passed_assertions from phase5a_assertions;
rollback;
