-- Apply the frozen USD price at order creation, before a checkout can exist.
create function boss_private.fundraising_card_price_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  product_kind text;
  revision_price bigint;
  revision_currency text;
begin
  if new.channel <> 'fundraising' then
    return new;
  end if;

  select p.kind, r.price_minor, r.currency
    into product_kind, revision_price, revision_currency
  from public.discount_product_revisions r
  join public.discount_products p on p.id = r.product_id
  where r.id = new.revision_id;

  if product_kind in ('digital', 'physical') and (
    revision_price is distinct from 2500
    or revision_currency is distinct from 'USD'
    or new.currency is distinct from 'USD'
    or new.total_minor is distinct from 2500::bigint * new.quantity
  ) then
    raise exception 'Fundraising cards require a USD 25.00 unit price' using errcode = 'PT422';
  end if;

  return new;
end;
$$;

create trigger fundraising_card_price_guard
before insert on public.discount_orders
for each row execute function boss_private.fundraising_card_price_guard();

-- A campaign has no quote until the contracted method and all five lower
-- thresholds have been recorded. These tables have no application write grant.
create table boss_private.fundraising_card_terms (
  campaign_id uuid primary key references public.fundraising_campaigns(id),
  tier_method text not null check (tier_method in ('progressive', 'retroactive')),
  tier_min_cards bigint[] not null check (
    array_ndims(tier_min_cards) = 1
    and array_lower(tier_min_cards, 1) = 1
    and cardinality(tier_min_cards) = 5
    and array_position(tier_min_cards, null) is null
    and tier_min_cards[1] = 1
    and tier_min_cards[1] < tier_min_cards[2]
    and tier_min_cards[2] < tier_min_cards[3]
    and tier_min_cards[3] < tier_min_cards[4]
    and tier_min_cards[4] < tier_min_cards[5]
  ),
  contract_reference text not null check (char_length(btrim(contract_reference)) between 1 and 100),
  recorded_by uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp()
);

create table boss_private.fundraising_card_payout_approvals (
  campaign_id uuid not null references boss_private.fundraising_card_terms(campaign_id),
  team_id uuid not null references public.teams(id),
  source_digest text not null check (source_digest ~ '^[a-f0-9]{64}$'),
  approved_by uuid not null references public.people(id),
  created_at timestamptz not null default clock_timestamp(),
  primary key (campaign_id, team_id, source_digest)
);

alter table boss_private.fundraising_card_terms enable row level security;
alter table boss_private.fundraising_card_payout_approvals enable row level security;
revoke all on boss_private.fundraising_card_terms, boss_private.fundraising_card_payout_approvals
  from public, anon, authenticated, service_role, boss_payment_worker;

create trigger immutable_fundraising_card_terms
before update or delete on boss_private.fundraising_card_terms
for each row execute function boss_private.reject_audit_rewrite();
create trigger immutable_truncate_fundraising_card_terms
before truncate on boss_private.fundraising_card_terms
for each statement execute function boss_private.reject_audit_rewrite();
create trigger immutable_fundraising_card_payout_approvals
before update or delete on boss_private.fundraising_card_payout_approvals
for each row execute function boss_private.reject_audit_rewrite();
create trigger immutable_truncate_fundraising_card_payout_approvals
before truncate on boss_private.fundraising_card_payout_approvals
for each statement execute function boss_private.reject_audit_rewrite();

create function boss_private.fundraising_card_team_proceeds(
  card_count bigint, tier_method text, tier_min_cards bigint[]
) returns bigint
language sql immutable set search_path = '' as $$
  with tiers as (
    select min_cards, rate_minor,
      lead(min_cards) over (order by min_cards) as next_min
    from unnest(tier_min_cards, array[1000, 1200, 1400, 1600, 1800]::bigint[])
      as t(min_cards, rate_minor)
  )
  select case tier_method
    when 'progressive' then coalesce(sum(
      greatest(0, least(card_count, coalesce(next_min - 1, card_count)) - min_cards + 1)
      * rate_minor
    ), 0)::bigint
    when 'retroactive' then card_count * coalesce(
      (select rate_minor from tiers where min_cards <= card_count order by min_cards desc limit 1),
      0)
  end
  from tiers
$$;

-- Reporting is limited to verified sandbox tenders. Each row represents one
-- captured card item. Settlement and reconciliation identify the same event.
-- Corrections change the fingerprint and invalidate approvals of the old set.
create function boss_private.fundraising_card_quote(campaign uuid, team uuid) returns jsonb
language plpgsql stable set search_path = '' as $$
declare
  terms boss_private.fundraising_card_terms;
  organization uuid;
  gross_cards bigint;
  net_cards bigint;
  refund_minor bigint;
  team_minor bigint;
  sales_rep_minor bigint;
  regional_manager_minor bigint;
  verified_settlement boolean;
  reconciled boolean;
  quote_digest text;
  approved boolean;
begin
  select * into terms
  from boss_private.fundraising_card_terms
  where campaign_id = campaign;

  if terms.campaign_id is null or team is null then
    return null;
  end if;

  select organization_id into organization
  from public.fundraising_campaigns
  where id = campaign and currency = 'USD';

  with card_items as (
    select i.id, i.price_minor, o.state,
      se.provider_event_id as settled_event,
      case when latest.state = 'matched' and latest.event_id = se.provider_event_id
        then latest.id end as reconciliation,
      correction.id as correction
    from public.fundraising_checkout_snapshots x
    join public.discount_orders o on o.id = x.product_order_id
    join public.discount_order_items i on i.order_id = o.id
    join public.external_payment_tenders t on t.payment_id = o.payment_id
      and t.checkout_id = x.checkout_id and t.purpose = 'products' and t.original_payment_id is null
    join public.settlement_sources s on s.payment_id = t.payment_id
    join public.processing_accounts a on a.id = s.account_id and a.environment = 'sandbox'
    left join public.settlement_events se on se.payment_id = s.payment_id and se.kind = 'settled'
    left join lateral (
      select r.id, r.state, r.event_id
      from public.payment_reconciliation_items r
      join public.payment_reconciliation_runs batch on batch.id = r.run_id and batch.account_id = a.id
      where r.operation_id = t.operation_id
      order by r.created_at desc, r.id desc
      limit 1
    ) latest on true
    left join lateral (
      select h.id
      from public.discount_order_history h
      where h.item_id = i.id and h.kind in ('refunded', 'chargeback')
      order by h.created_at, h.id
      limit 1
    ) correction on true
    where x.organization_id = organization and x.campaign_id = campaign and x.team_id = team
      and x.currency = 'USD'
      and x.channel in ('digital_card', 'physical_card')
      and i.kind in ('digital', 'physical')
  )
  select count(*),
    count(*) filter (where settled_event is not null and correction is null and price_minor = 2500 and state <> 'review'),
    coalesce(sum(price_minor) filter (where correction is not null), 0)::bigint,
    coalesce(bool_and(settled_event is not null and price_minor = 2500 and state <> 'review'), false),
    coalesce(bool_and(reconciliation is not null), false),
    encode(sha256(convert_to(coalesce(jsonb_agg(
      jsonb_build_array(id, price_minor, state, settled_event, reconciliation, correction)
      order by id
    ), '[]'::jsonb)::text, 'UTF8')), 'hex')
  into gross_cards, net_cards, refund_minor, verified_settlement, reconciled, quote_digest
  from card_items;

  team_minor := boss_private.fundraising_card_team_proceeds(net_cards, terms.tier_method, terms.tier_min_cards);
  sales_rep_minor := net_cards * 100;
  regional_manager_minor := net_cards * 50;

  select exists (
    select 1 from boss_private.fundraising_card_payout_approvals p
    where p.campaign_id = campaign and p.team_id = team
      and p.source_digest = quote_digest
  ) into approved;

  -- These are separate review balances. The quote does not post any journal,
  -- recognize a reward, issue Wallet value, or schedule a disbursement.
  return jsonb_build_object(
    'tier_method', terms.tier_method,
    'card_price_minor', 2500,
    'captured_cards', gross_cards,
    'settled_net_cards', net_cards,
    'team_proceeds_minor', team_minor,
    'sales_rep_commission_minor', sales_rep_minor,
    'regional_manager_commission_minor', regional_manager_minor,
    'platform_revenue_before_costs_minor', net_cards * 2500 - team_minor - sales_rep_minor - regional_manager_minor,
    'confirmed_refunds_minor', refund_minor,
    'recognition_issued', false,
    'wallet_value_issued_minor', 0,
    'verified_settlement', verified_settlement,
    'reconciled', reconciled,
    'contract_recorded', true,
    'approved', approved,
    'eligible_for_payout_review', net_cards > 0 and verified_settlement and reconciled and approved,
    'source_digest', quote_digest
  );
end;
$$;

-- Reuse the existing campaign/team authorization before returning a quote.
alter function boss_private.fundraising_allocation_read(jsonb)
  rename to fundraising_allocation_read_before_card_economics;
create function boss_private.fundraising_allocation_read(query jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  report jsonb;
  quote jsonb;
begin
  report := boss_private.fundraising_allocation_read_before_card_economics(query);
  if report->>'currency' = 'USD' and query ? 'team_id' then
    quote := boss_private.fundraising_card_quote(
      (report->>'campaign_id')::uuid, (query->>'team_id')::uuid
    );
    if quote is not null then
      report := report || jsonb_build_object('sandbox_card_economics',
        boss_private.bucks_safe_money_json(quote - 'source_digest'));
    end if;
  end if;
  return report;
end;
$$;

revoke all on function boss_private.fundraising_card_price_guard(),
  boss_private.fundraising_card_team_proceeds(bigint, text, bigint[]),
  boss_private.fundraising_card_quote(uuid, uuid),
  boss_private.fundraising_allocation_read_before_card_economics(jsonb),
  boss_private.fundraising_allocation_read(jsonb)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.fundraising_allocation_read(jsonb) to authenticated;
