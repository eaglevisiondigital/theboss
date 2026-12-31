-- Isolated empty local PostgreSQL database only. Stub the identity boundary.
begin;
create role anon;
create role authenticated;
create role service_role;
create role boss_payment_worker;
create role boss_discounts_push_worker;
create schema boss_private;
grant usage on schema boss_private to authenticated;
create function boss_private.require_live_auth() returns void language sql as 'select';
create function boss_private.current_person_id() returns uuid language sql as $$
 select current_setting('test.actor')::uuid
$$;
create function boss_private.rails_actor_current(uuid) returns boolean language sql as $$
 select $1 <> '00000000-0000-4000-8000-000000000003'
$$;
create table boss_private.merchant_discount_intake (
 id uuid default gen_random_uuid(), person_id uuid, created_at timestamptz, status text default 'pending', submission jsonb
);
insert into boss_private.merchant_discount_intake(person_id, created_at, submission)
 select '00000000-0000-4000-8000-000000000001', now() + n * interval '1 second',
 jsonb_build_object('name',n::text,'phone','private') from generate_series(1,11) n;
\ir ../migrations/20261230110000_merchant_intake_history.sql
set local role authenticated;
do $$
declare
 receipts jsonb;
begin
 if has_function_privilege('anon','public.boss_my_discount_submissions()','execute') then raise exception 'anonymous access'; end if;
 perform set_config('test.actor','00000000-0000-4000-8000-000000000001',true);
 receipts := public.boss_my_discount_submissions();
 if jsonb_array_length(receipts) <> 10 or receipts->0->>'business' <> '11'
   or receipts::text like '%private%' then raise exception 'summary mismatch'; end if;
 perform set_config('test.actor','00000000-0000-4000-8000-000000000002',true);
 if public.boss_my_discount_submissions() <> '[]' then raise exception 'wrong account'; end if;
 perform set_config('test.actor','00000000-0000-4000-8000-000000000003',true);
 begin
   perform public.boss_my_discount_submissions();
   raise exception 'inactive actor';
 exception when sqlstate 'PT403' then null;
 end;
end
$$;
rollback;
