-- Install only on cfgezlchrknnmpluipjj. Outside the deployment migration chain.
-- One synthetic supporter, one published board, one USD 5 tile. No provider dispatch.
create function boss_private.pr100_test_checkout(p_path text, p_tile uuid, p_mode text)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare
  supporter constant uuid := '52737581-1a10-464c-99a0-11d5e360afd9';
  campaign constant uuid := '41307680-389a-a8a0-c8fc-e46c158c16d0';
  board constant uuid := '8c411be3-2ca8-c393-2d88-e18351f55d93';
  actor uuid; tile public.money_board_tiles; intent uuid; grp uuid; evidence uuid;
  step text; payload jsonb; result jsonb; prep uuid; receipt jsonb;
  cap text := replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
  replay boolean;
begin
  -- PostgREST verifies the project JWT. Never accept project, actor, value or outcome from a caller.
  if p_mode is distinct from 'test' or auth.uid() is distinct from supporter
    or auth.jwt()->>'iss' is distinct from 'https://cfgezlchrknnmpluipjj.supabase.co/auth/v1'
    or auth.jwt()->>'role' is distinct from 'authenticated' then
    raise exception 'TEST scope required' using errcode='PT403';
  end if;
  perform boss_private.games_require_live_auth();
  actor := boss_private.current_person_id();
  if not exists (select 1 from public.user_accounts a join auth.users u on u.id=a.auth_user_id
    where u.id=supporter and u.email='guardian@pr100-preview.example.invalid'
    and a.person_id=actor and a.account_status='active' and boss_private.rails_actor_current(actor))
    then raise exception 'Synthetic supporter required' using errcode='PT403'; end if;
  perform 1 from public.fundraising_campaigns c join public.money_boards b on b.campaign_id=c.id
    where c.id=campaign and c.organization_id='c0ade4ec-596e-3359-404b-0b1c39884e17'
    and c.name='Synthetic Winter Basketball' and c.currency='USD' and boss_private.fundraising_active(c)
    and b.id=board and b.public_path=p_path and b.status='published' and b.visibility='public'
    and b.title='Synthetic Winter Money Board' and b.version=5 and b.fundraiser_id is null
    for update of c,b;
  if not found then raise exception 'TEST board unavailable' using errcode='PT403'; end if;
  select t.* into tile from public.money_board_tiles t
    where t.id=p_tile and t.board_id=board and t.ordinal=5 and t.amount_minor=500
    and t.generation_id=(select id from public.money_board_generations where board_id=board order by generation desc limit 1)
    for update;
  if not found then raise exception 'TEST tile required' using errcode='PT422'; end if;
  select evidence_id into evidence from public.money_board_tile_claims where tile_id=p_tile;
  replay := found;
  if not replay then
    foreach step in array array['open','add','reserve','prepare'] loop
      prep := gen_random_uuid();
      payload := jsonb_build_object('path',p_path) || case step
        when 'add' then jsonb_build_object('tile_id',p_tile)
        when 'prepare' then jsonb_build_object('display_name','PR100 TEST supporter','anonymous',false)
        else '{}'::jsonb end;
      result := public.boss_money_board_cart(jsonb_build_object('action',step,'request_id',prep,'input',payload),cap);
      if result is null or (step='reserve' and result->>'state' is distinct from 'reserved')
        or (step='prepare' and result->>'state' is distinct from 'awaiting_payment')
        then raise exception 'Invalid cart transition' using errcode='PT409'; end if;
    end loop;
    select i.id,g.id into strict intent,grp from public.money_board_checkout_preparations p
      join public.money_board_groups g on g.id=p.group_id
      join public.money_board_carts x on x.id=g.cart_id
      join public.fundraising_intents i on i.id=p.intent_id and i.request_id=p.request_id
      join public.fundraising_donors d on d.id=i.donor_id
      join public.money_board_group_items l on l.group_id=g.id and l.tile_id=p_tile
      join public.money_board_reservations r on r.id=l.reservation_id and r.tile_id=p_tile
      where p.request_id=prep and x.board_id=board and x.campaign_id=campaign
      and x.actor_person_id=actor and x.generation_id=tile.generation_id and x.currency='USD'
      and i.campaign_id=campaign and i.fundraiser_id is null and not i.fee_cover
      and d.display_name='PR100 TEST supporter' and d.email is null and d.mobile is null
      and i.provenance->>'channel'='money_board_group' and i.provenance->>'group_id'=g.id::text
      and i.provenance->>'board_id'=board::text and i.provenance->>'generation_id'=x.generation_id::text
      and g.amount_minor=tile.amount_minor and i.amount_minor=g.amount_minor and l.amount_minor=g.amount_minor
      and i.currency=g.currency and g.currency=x.currency and i.expires_at=g.expires_at
      and r.released_at is null and r.starts_at=g.starts_at and r.expires_at=g.expires_at
      and g.starts_at<=clock_timestamp() and g.expires_at>clock_timestamp()
      and boss_private.money_board_group_state(g.id)='awaiting_payment'
      and not exists(select 1 from public.payment_checkouts where intent_id=i.id)
      and (select bool_and(state='awaiting_payment') from public.fundraising_intent_events where intent_id=i.id)
      and (select count(*) from public.money_board_group_items where group_id=g.id)=1;
    evidence := boss_private.fundraising_ingest_success(intent,'boss_money_board_test',
      'fixture:'||intent::text,tile.amount_minor::bigint,'USD',clock_timestamp());
  end if;
  -- Only the canonical success trigger writes claims. Roll back on any mismatch.
  select jsonb_build_object('mode','test','status','confirmed','replayed',replay,
    'source',e.source_system,'intent',e.intent_id,'evidence',e.id,'group',l.group_id,
    'board',board,'tile',l.tile_id,'ordinal',tile.ordinal,'amount_minor',e.amount_minor,
    'currency',e.currency,'claimed_at',l.claimed_at,'progress',boss_private.money_board_progress_v2(board))
  into strict receipt from public.fundraising_success_evidence e
    join public.money_board_tile_claims l on l.evidence_id=e.id and l.tile_id=p_tile
    join public.money_board_checkout_preparations p on p.intent_id=e.intent_id and p.group_id=l.group_id
    join public.money_board_groups g on g.id=l.group_id
    join public.money_board_carts x on x.id=g.cart_id
    where e.id=evidence and e.source_system='boss_money_board_test' and e.source_reference='fixture:'||e.intent_id::text
    and x.actor_person_id=actor and x.board_id=board and x.campaign_id=campaign
    and e.amount_minor=tile.amount_minor and l.amount_minor=e.amount_minor and e.currency='USD'
    and (replay or (e.intent_id=intent and l.group_id=grp))
    and (select count(*) from public.money_board_tile_claims where evidence_id=e.id)=1;
  return receipt;
end $$;
create function public.boss_pr100_test_checkout(p_path text,p_tile uuid,p_mode text)
returns jsonb language sql volatile security invoker set search_path='' as $$
  select boss_private.pr100_test_checkout(p_path,p_tile,p_mode)
$$;
revoke all on function public.boss_pr100_test_checkout(text,uuid,text),boss_private.pr100_test_checkout(text,uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function public.boss_pr100_test_checkout(text,uuid,text),boss_private.pr100_test_checkout(text,uuid,text)
  to authenticated;
