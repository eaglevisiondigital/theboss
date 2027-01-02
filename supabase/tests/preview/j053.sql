begin;
do $$
declare k uuid := gen_random_uuid(); r jsonb;
begin
  begin
    perform public.boss_j053_support(k,1275,'confirm','test');
    raise exception 'Missing identity accepted';
  exception when sqlstate 'PT403' then null; end;
  begin
    perform boss_private.j053_record(k,0,'confirm');
    raise exception 'Zero accepted';
  exception when sqlstate 'PT422' then null; end;
  r := boss_private.j053_record(k,1275,'confirm');
  if r->>'status'<>'simulated' or r<>boss_private.j053_record(k,1275,'confirm') then raise exception 'Replay failed'; end if;
  begin
    perform boss_private.j053_record(k,1375,'confirm');
    raise exception 'Changed amount accepted';
  exception when sqlstate 'PT409' then null; end;
  if boss_private.j053_record(k,1275,'reverse')->>'status'<>'reversed'
    then raise exception 'Reversal failed'; end if;
  if boss_private.j053_record(k,1275,'confirm')->>'status'<>'reversed'
    then raise exception 'Reopened gift'; end if;
end $$;
select count(*) as reversed_test_gifts, sum(amount_minor) as reversed_cents from boss_private.j053_gifts where reversed_at is not null;
rollback;
