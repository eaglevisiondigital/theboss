\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

select pg_temp.check('expiry delivery uses only the scoped worker role','ACL',
  has_function_privilege('boss_discounts_push_worker','public.boss_discounts_expiry_push_claim(integer)','EXECUTE')
  and not has_function_privilege('authenticated','public.boss_discounts_expiry_push_claim(integer)','EXECUTE')
  and not has_function_privilege('service_role','public.boss_discounts_expiry_push_claim(integer)','EXECUTE')
  and not has_function_privilege('boss_payment_worker','public.boss_discounts_expiry_push_claim(integer)','EXECUTE')
  and not has_function_privilege('authenticated','public.boss_discounts_expiry_push_authorize(uuid,uuid)','EXECUTE')
  and not has_function_privilege('boss_discounts_push_worker','public.boss_discounts_expiry_push_subscription(text,text,text)','EXECUTE')
  and not has_schema_privilege('boss_discounts_push_worker','boss_private','CREATE')
  and not has_table_privilege('boss_discounts_push_worker','public.discount_memberships','UPDATE')
  and not has_table_privilege('boss_discounts_push_worker','boss_private.discounts_expiry_subscriptions','SELECT')
  and not has_schema_privilege('boss_discounts_push_worker','auth','USAGE'));

create temp table expiry_job as select '[]'::jsonb as jobs, null::jsonb as authorized_subscription;
grant select, update on expiry_job to boss_discounts_push_worker;
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.check('subscription requires signed explicit expiry opt-in','REMINDERS',
  public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic',
    repeat('a',87),repeat('b',22)) is false);
select public.boss_discounts_reminder_preference(true);
select pg_temp.check('an opted-in account can attach a trusted browser','REMINDERS',
  public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic',
    repeat('a',87),repeat('b',22)) is true);
select pg_temp.check('other endpoints cannot attach to the reminder worker','REMINDERS',
  public.boss_discounts_expiry_push_subscription('https://push.synthetic.invalid/forged',
    repeat('a',87),repeat('b',22)) is false);
select pg_temp.actor('household-only');
select public.boss_discounts_reminder_preference(true);
select pg_temp.check('another person cannot take over an endpoint','REMINDERS',
  public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic',
    repeat('c',87),repeat('d',22)) is false);
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic');
reset role;

set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
update expiry_job set authorized_subscription = public.boss_discounts_expiry_push_authorize(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid);
reset role;
select pg_temp.check('the worker claims one due delivery for the opted-in member','REMINDERS',
  jsonb_array_length(jobs) = 1 and authorized_subscription->>'endpoint' = 'https://fcm.googleapis.com/synthetic'
  and jobs::text !~ 'membership_id|person_id|recipient|payment|endpoint|secret') from expiry_job;
set local role boss_discounts_push_worker;
update expiry_job set jobs = jobs || public.boss_discounts_expiry_push_claim(10);
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->0->>'id')::uuid, (jobs->0->>'id')::uuid, 'sent'));
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid, 'sent'));
update expiry_job set jobs = jobs || public.boss_discounts_expiry_push_claim(10);
reset role;
select pg_temp.check('claim and completion deduplicate a slot and reject a forged lease','REMINDERS',
  jsonb_array_length(jobs) = 3 and jobs->1 = 'false'::jsonb and jobs->2 = 'true'::jsonb) from expiry_job;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic');
reset role;
select pg_temp.check('device removal clears credentials and preserves its delivered receipt','REMINDERS',
  exists (select 1 from boss_private.discounts_expiry_subscriptions s
    join boss_private.discounts_expiry_deliveries d on d.subscription_id = s.id
    where s.person_id = pg_temp.f('parent') and s.endpoint is null
      and s.public_key is null and s.auth_secret is null and d.status = 'sent'));
set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/synthetic',repeat('a',87),repeat('b',22));
reset role;
set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
reset role;
select pg_temp.check('re-enrolling an endpoint cannot resend its delivered slot','REMINDERS',jobs = '[]') from expiry_job;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/second-device',repeat('a',87),repeat('b',22));
reset role;
set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
reset role;
set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/second-device');
reset role;
set local role boss_discounts_push_worker;
update expiry_job set authorized_subscription = public.boss_discounts_expiry_push_authorize(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid);
reset role;
select pg_temp.check('device removal between claim and authorization suppresses the push','REMINDERS',
  jsonb_array_length(jobs) = 1 and authorized_subscription is null) from expiry_job;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/third-device',repeat('a',87),repeat('b',22));
reset role;
set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
reset role;
set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_reminder_preference(false);
reset role;
set local role boss_discounts_push_worker;
update expiry_job set authorized_subscription = public.boss_discounts_expiry_push_authorize(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid);
update expiry_job set jobs = jobs || public.boss_discounts_expiry_push_claim(10);
reset role;
select pg_temp.check('account opt-out suppresses post-claim and future work and clears all browser credentials','REMINDERS',
  jsonb_array_length(jobs) = 1 and authorized_subscription is null and not exists (
    select 1 from boss_private.discounts_expiry_subscriptions
    where person_id = pg_temp.f('parent') and (endpoint is not null or public_key is not null or auth_secret is not null)
  )) from expiry_job;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_reminder_preference(true);
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/retry-device',repeat('a',87),repeat('b',22));
reset role;
set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid, 'retry'));
update expiry_job set jobs = jobs || public.boss_discounts_expiry_push_claim(10);
reset role;
select pg_temp.check('transient delivery failures retain one receipt and wait for the retry delay','REMINDERS',
  jsonb_array_length(jobs) = 2 and jobs->1 = 'true'::jsonb and exists (
    select 1 from boss_private.discounts_expiry_deliveries
    where id = (jobs->0->>'id')::uuid and status = 'retry' and attempts = 1 and lease_id is null
      and due_at = now() + interval '1 minute')
) from expiry_job;

-- Advance the synthetic receipt to the retry limit without waiting for the schedule.
update boss_private.discounts_expiry_deliveries d set attempts = 4, due_at = now() - interval '1 second'
from expiry_job j where d.id = (j.jobs->0->>'id')::uuid;
set local role boss_discounts_push_worker;
update expiry_job set jobs = (jobs - 1) || public.boss_discounts_expiry_push_claim(10);
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid, 'sent'));
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->1->>'id')::uuid, (jobs->1->>'lease_id')::uuid, 'retry'));
update expiry_job set jobs = jobs || public.boss_discounts_expiry_push_claim(10);
reset role;
select pg_temp.check('the final retry rotates the lease and exhausts the existing receipt','REMINDERS',
  jsonb_array_length(jobs) = 4 and jobs->0->>'id' = jobs->1->>'id'
  and jobs->0->>'lease_id' <> jobs->1->>'lease_id' and jobs->2 = 'false'::jsonb and jobs->3 = 'true'::jsonb
  and exists (select 1 from boss_private.discounts_expiry_deliveries
    where id = (jobs->1->>'id')::uuid and status = 'failed' and attempts = 5 and lease_id is null)
) from expiry_job;

set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discounts_expiry_push_subscription('https://fcm.googleapis.com/expired-device',repeat('a',87),repeat('b',22));
reset role;
set local role boss_discounts_push_worker;
update expiry_job set jobs = public.boss_discounts_expiry_push_claim(10);
update expiry_job set jobs = jobs || to_jsonb(public.boss_discounts_expiry_push_finish(
  (jobs->0->>'id')::uuid, (jobs->0->>'lease_id')::uuid, 'expired_subscription'));
reset role;
select pg_temp.check('provider expiration clears that device and keeps the other subscription active','REMINDERS',
  jsonb_array_length(jobs) = 2 and jobs->1 = 'true'::jsonb and exists (
    select 1 from boss_private.discounts_expiry_deliveries d
    join boss_private.discounts_expiry_subscriptions s on s.id = d.subscription_id
    where d.id = (jobs->0->>'id')::uuid and d.status = 'failed'
      and s.endpoint is null and s.public_key is null and s.auth_secret is null)
  and exists (select 1 from boss_private.discounts_expiry_subscriptions
    where person_id = pg_temp.f('parent') and endpoint = 'https://fcm.googleapis.com/retry-device')
) from expiry_job;
select count(*) as passed_assertions from pg_temp.phase5a_assertions;
rollback;
