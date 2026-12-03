-- One pending request per shared platform Auth subject. Withdrawal preserves the
-- intake record. No commands act on accounts, memberships or retained records.
create table boss_private.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null,
  requested_at timestamptz not null default now(),
  withdrawn_at timestamptz check (withdrawn_at >= requested_at)
);
create unique index account_deletion_requests_pending_uidx
  on boss_private.account_deletion_requests(auth_user_id) where withdrawn_at is null;
create index account_deletion_requests_history_idx
  on boss_private.account_deletion_requests(auth_user_id, requested_at desc, id desc);
alter table boss_private.account_deletion_requests enable row level security;
revoke all on boss_private.account_deletion_requests
  from public, anon, authenticated, service_role, boss_payment_worker;

create function boss_private.account_deletion_request(p_action text, p_request uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  actor uuid := boss_private.require_live_auth();
  record boss_private.account_deletion_requests;
begin
  if p_action is null or p_action not in ('read', 'request', 'withdraw')
    or ((p_action = 'withdraw') <> (p_request is not null)) then
    raise exception 'Invalid request action' using errcode = 'PT422';
  end if;

  if p_action <> 'read' then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('account_deletion:' || actor::text, 0));
    -- A racing request may have waited; use the time after obtaining its lock.
    if p_action = 'request' then
      insert into boss_private.account_deletion_requests(auth_user_id, requested_at)
      values (actor, clock_timestamp())
      on conflict (auth_user_id) where withdrawn_at is null do nothing;
    else
      update boss_private.account_deletion_requests r
      set withdrawn_at = coalesce(r.withdrawn_at, clock_timestamp())
      where r.auth_user_id = actor and r.id = p_request;
      if not found then raise exception 'Request unavailable' using errcode = 'PT403'; end if;
    end if;
  end if;

  select * into record from boss_private.account_deletion_requests r
  where r.auth_user_id = actor order by r.requested_at desc, r.id desc limit 1;
  return jsonb_build_object('request', case when record.id is null then null else
    jsonb_build_object('id', record.id, 'requested_at', record.requested_at,
      'status', case when record.withdrawn_at is null then 'requested' else 'withdrawn' end)
  end);
end $$;

create function public.boss_account_deletion_request(p_action text, p_request uuid default null)
returns jsonb language sql volatile security invoker set search_path = '' as $$
  select boss_private.account_deletion_request(p_action, p_request)
$$;
revoke all on function boss_private.account_deletion_request(text,uuid),
  public.boss_account_deletion_request(text,uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.account_deletion_request(text,uuid),
  public.boss_account_deletion_request(text,uuid) to authenticated;
