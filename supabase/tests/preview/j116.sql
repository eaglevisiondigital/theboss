begin;
do $proof$
declare
  dest constant text := 'inbox@boss.example.invalid';
  title constant text := 'BOSS test reminder';
  k uuid;
  ref uuid;
  expected text;
  ids uuid[] := '{}';
begin
  foreach expected in array array['preference','authority_removed','delivered','bounced'] loop
    insert into boss_private.j116_queue(audience,opted_in,due)
    values(case when expected='authority_removed' then 'excluded' else 'synthetic-adult' end,
           true,clock_timestamp()+interval '1 day') returning id into k;
    ids := array_append(ids,k);
    if boss_private.j116_dispatch(k,dest,title,'TEST') is distinct from 'skipped' then
      raise exception 'Dispatched early';
    end if;
    update boss_private.j116_queue set due=now(), opted_in=(expected<>'preference') where id=k;
    if expected in ('preference','authority_removed') then
      if boss_private.j116_dispatch(k,dest,title,'TEST') is distinct from 'suppressed' then
        raise exception 'Suppression failed';
      end if;
      if exists(select from boss_private.j116_sink where delivery_id=k)
        or not exists(select from boss_private.j116_queue where id=k and status='suppressed' and reason=expected)
        then raise exception 'Suppression evidence failed'; end if;
      continue;
    end if;
    if boss_private.j116_dispatch(k,dest,title,'TEST') is distinct from 'sent' then
      raise exception 'Acceptance failed';
    end if;
    select provider_ref into strict ref from boss_private.j116_sink
      where delivery_id=k and destination=dest and subject=title and body='TEST'
        and accepted_at is not null and received_at is null and outcome is null;
    if boss_private.j116_dispatch(k,dest,title,'TEST') is distinct from 'skipped'
      then raise exception 'Duplicate acceptance'; end if;
    if boss_private.j116_receive(k,gen_random_uuid(),expected) is distinct from false
      then raise exception 'Unmatched reference accepted'; end if;
    if boss_private.j116_receive(k,ref,expected) is distinct from true
      then raise exception 'Missing receipt'; end if;
    if boss_private.j116_receive(k,ref,expected) is distinct from false
      then raise exception 'Duplicate receipt'; end if;
    if not exists(select from boss_private.j116_queue q join boss_private.j116_sink s on s.delivery_id=q.id
      where q.id=k and q.status=expected and s.outcome=expected and s.received_at>=s.accepted_at)
      then raise exception 'Receipt evidence failed'; end if;
  end loop;
  perform set_config('j116.proof_ids',ids::text,true);
end $proof$;
select q.status,q.reason,s.destination,s.outcome,count(*) as jobs,
  count(s.provider_ref) as accepted,count(s.received_at) as receipts
from boss_private.j116_queue q left join boss_private.j116_sink s on s.delivery_id=q.id
where q.id=any(current_setting('j116.proof_ids')::uuid[])
group by q.status,q.reason,s.destination,s.outcome order by q.status,q.reason;
rollback;
