-- Replace only the draft and combined Family Hub projections under a
-- savepoint. Leave the wallet, ledger and all Engage operations unchanged.
create or replace function boss_private.stats_video(p_game_id uuid, p_command jsonb)
returns jsonb language plpgsql set search_path = '' as $$
begin
  raise exception 'Synthetic Stats outage' using errcode = 'PT503';
end $$;

create or replace function boss_private.family_hub_read(
  p_from timestamptz, p_to timestamptz, p_household_id uuid
) returns jsonb language plpgsql set search_path = '' as $$
begin
  raise exception 'Synthetic wallet panel outage' using errcode = 'PT503';
end $$;

select pg_temp.as_actor('guardian');
set local role authenticated;
do $$
begin
  begin
    perform public.boss_stats_video(pg_temp.pilot_id('game'), '{"action":"read"}');
    raise exception 'Expected Stats unavailable';
  exception when sqlstate 'PT503' then
    perform pg_temp.prove(true, 'Stats is down for this pass');
  end;
  begin
    perform public.boss_family_hub_read(now(),now()+interval '7 days',pg_temp.pilot_id('household'));
    raise exception 'Expected combined wallet view unavailable';
  exception when sqlstate 'PT503' then
    perform pg_temp.prove(true, 'Wallet panel is down for this pass');
  end;
end $$;
reset role;
