-- Each 10,000-tile generation batch used to check every previously inserted
-- tile for a provider hold (450,000 rails_tile_pending calls for 100,000 tiles).
-- Match the same direct and grouped paths across all generations of this board.
create function boss_private.money_board_has_pending_checkout(target_board uuid)
returns boolean language sql volatile security invoker set search_path = '' as $$
  with board_intents as (
    select i.id as intent_id
    from public.money_board_tiles t
    join public.fundraising_intents i on i.tile_id = t.id
    where t.board_id = target_board
    union all
    select p.intent_id
    from public.money_board_tiles t
    join public.money_board_group_items l on l.tile_id = t.id
    join public.money_board_checkout_preparations p on p.group_id = l.group_id
    where t.board_id = target_board
  ), candidates as materialized (
    -- Evaluate the volatile hold check once per matching checkout, even if
    -- several tiles belong to that same group. Ready reservations stay separate.
    select distinct c.id
    from board_intents i
    join public.payment_checkouts c on c.intent_id = i.intent_id
    where c.state <> 'ready'
  )
  select exists (select 1 from candidates where boss_private.rails_hold(id))
$$;
revoke all on function boss_private.money_board_has_pending_checkout(uuid)
  from public, anon, authenticated, service_role, boss_payment_worker;

-- Replace only the board-wide predicate. Preserve the existing row locks,
-- claims, reservation checks, authorization, audit and bounded batch inserts.
do $$
declare
  signature regprocedure;
  board_key text;
  definition text;
  predicate text;
begin
  for signature, board_key in values
    ('boss_private.fundraising_mutate(jsonb)'::regprocedure, 'b.id'),
    ('boss_private.money_board_generation_guard()'::regprocedure, 'new.board_id'),
    ('boss_private.money_board_board_guard()'::regprocedure, 'old.id')
  loop
    definition := pg_get_functiondef(signature);
    predicate := format('exists(select 1 from public.money_board_tiles t where t.board_id=%s and boss_private.rails_tile_pending(t.id))', board_key);
    if cardinality(string_to_array(definition, predicate)) <> 2 then
      raise exception 'Expected exactly one board hold predicate in %', signature;
    end if;
    execute replace(definition, predicate, format('boss_private.money_board_has_pending_checkout(%s)', board_key));
  end loop;
end
$$;
