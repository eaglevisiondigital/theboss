-- Only for cfgezlchrknnmpluipjj. No grants to app clients or production queue access.
create table boss_private.j116_queue (
  id uuid primary key default gen_random_uuid(),
  audience text not null check (audience in ('synthetic-adult','excluded')),
  opted_in boolean not null default false,
  due timestamptz not null default clock_timestamp(),
  status text not null default 'queued' check(status in ('queued','sent','suppressed','delivered','bounced')),
  reason text check(reason in ('authority_removed','preference')),
  checked_at timestamptz
);
create table boss_private.j116_sink (
  delivery_id uuid primary key references boss_private.j116_queue,
  destination text not null check(destination='inbox@boss.example.invalid'),
  subject text not null check(subject='BOSS test reminder'),
  body text not null check(length(body) between 1 and 8000),
  provider_ref uuid not null unique default gen_random_uuid(),
  accepted_at timestamptz not null default clock_timestamp(),
  received_at timestamptz,
  outcome text check(outcome in ('delivered','bounced')),
  check ((received_at is null) = (outcome is null))
);
alter table boss_private.j116_queue enable row level security;
alter table boss_private.j116_sink enable row level security;
revoke all on boss_private.j116_queue,boss_private.j116_sink from public,anon,authenticated,service_role;

-- One transaction per item. Concurrent workers skip locked rows. An aborted
-- transaction leaves no acceptance and the item remains eligible.
create function boss_private.j116_dispatch(k uuid, dest text, title text, content text)
returns text language plpgsql set search_path='' as $$
declare job boss_private.j116_queue; failure text;
begin
  select * into job from boss_private.j116_queue where id=k and status='queued'
    and due<=clock_timestamp() for update skip locked;
  if not found then return 'skipped'; end if;
  failure := case when job.audience<>'synthetic-adult' then 'authority_removed'
                  when not job.opted_in then 'preference' end;
  if failure is null then
    insert into boss_private.j116_sink(delivery_id,destination,subject,body)
      values(k,dest,title,content);
  end if;
  update boss_private.j116_queue set checked_at=clock_timestamp(),reason=failure,
    status=case when failure is null then 'sent' else 'suppressed' end
    where id=k returning status into job.status;
  return job.status;
end $$;

-- A distinct inbox observation must match the accepted envelope.
create function boss_private.j116_receive(k uuid, ref uuid, result text)
returns boolean language plpgsql set search_path='' as $$
begin
  if result is null or result not in ('delivered','bounced') then return false; end if;
  perform 1 from boss_private.j116_queue where id=k and status='sent' for update;
  if not found then return false; end if;
  update boss_private.j116_sink set received_at=clock_timestamp(), outcome=result
    where delivery_id=k and provider_ref=ref and received_at is null;
  if not found then return false; end if;
  update boss_private.j116_queue set status=result where id=k;
  return true;
end $$;
revoke all on function boss_private.j116_dispatch(uuid,text,text,text),boss_private.j116_receive(uuid,uuid,text)
 from public,anon,authenticated,service_role;
