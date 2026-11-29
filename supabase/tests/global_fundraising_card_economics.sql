\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase7e/fixture.sql

create function pg_temp.card_quote() returns jsonb language sql stable as $$
  select boss_private.fundraising_card_quote(pg_temp.fid('campaign'), pg_temp.f('falcons'))
$$;

create function pg_temp.approve_card_quote(actor text) returns void language sql as $$
  insert into boss_private.fundraising_card_payout_approvals(campaign_id, team_id, source_digest, approved_by)
  values (pg_temp.fid('campaign'), pg_temp.f('falcons'), pg_temp.card_quote()->>'source_digest', pg_temp.f(actor))
$$;

create function pg_temp.first_card_item(label text) returns uuid language sql security definer set search_path = '' as $$
  select id from public.discount_order_items
  where order_id = pg_temp.did(label, 'order_id') order by ordinal limit 1
$$;
grant execute on function pg_temp.first_card_item(text) to authenticated;

select pg_temp.check('without recorded campaign contract there is no payout quote',
  'CONTRACT', pg_temp.card_quote() is null);

select pg_temp.denied('campaign terms cannot omit the method', $statement$
  insert into boss_private.fundraising_card_terms
    (campaign_id, tier_method, tier_min_cards, contract_reference, recorded_by)
  values (pg_temp.fid('campaign'), null, array[1,2,3,4,5], 'LOCAL-SYNTHETIC', pg_temp.f('admin'))
$statement$, '23502');

select pg_temp.denied('campaign terms cannot omit thresholds', $statement$
  insert into boss_private.fundraising_card_terms
    (campaign_id, tier_method, tier_min_cards, contract_reference, recorded_by)
  values (pg_temp.fid('campaign'), 'progressive', array[1,2,3,4], 'LOCAL-SYNTHETIC', pg_temp.f('admin'))
$statement$, '23514');

select pg_temp.denied('campaign terms cannot omit the recorded contract', $statement$
  insert into boss_private.fundraising_card_terms
    (campaign_id, tier_method, tier_min_cards, contract_reference, recorded_by)
  values (pg_temp.fid('campaign'), 'progressive', array[1,2,3,4,5], ' ', pg_temp.f('admin'))
$statement$, '23514');

insert into boss_private.fundraising_card_terms
  (campaign_id, tier_method, tier_min_cards, contract_reference, recorded_by)
values (pg_temp.fid('campaign'), 'progressive', array[1,2,3,4,5], 'LOCAL-SYNTHETIC', pg_temp.f('admin'));

select pg_temp.check('tier 1 equals $10.00 per card', 'TIERS',
  boss_private.fundraising_card_team_proceeds(1, 'retroactive', array[1,2,3,4,5]) = 1000);
select pg_temp.check('tier 2 equals $12.00 per card', 'TIERS',
  boss_private.fundraising_card_team_proceeds(2, 'retroactive', array[1,2,3,4,5]) = 2400);
select pg_temp.check('tier 3 equals $14.00 per card', 'TIERS',
  boss_private.fundraising_card_team_proceeds(3, 'retroactive', array[1,2,3,4,5]) = 4200);
select pg_temp.check('tier 4 equals $16.00 per card', 'TIERS',
  boss_private.fundraising_card_team_proceeds(4, 'retroactive', array[1,2,3,4,5]) = 6400);
select pg_temp.check('tier 5 equals $18.00 per card', 'TIERS',
  boss_private.fundraising_card_team_proceeds(5, 'retroactive', array[1,2,3,4,5]) = 9000);
select pg_temp.check('progressive at five cards earns exactly $70.00', 'TIERS',
  boss_private.fundraising_card_team_proceeds(5, 'progressive', array[1,2,3,4,5]) = 7000);
select pg_temp.check('campaign-specific thresholds change the result', 'TIERS',
  boss_private.fundraising_card_team_proceeds(5, 'progressive', array[1,10,20,30,40]) = 5000);
select pg_temp.check('zero cards earns no proceeds', 'TIERS',
  boss_private.fundraising_card_team_proceeds(0, 'progressive', array[1,2,3,4,5]) = 0
  and boss_private.fundraising_card_team_proceeds(0, 'retroactive', array[1,2,3,4,5]) = 0);

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.revision('digital24', 'digital', '{"price_minor":2400,"platform_retained_minor":650}');
select pg_temp.revision('physical24', 'physical', '{
  "price_minor":2400,"platform_retained_minor":650,"term_days":null,"trial_days":90,
  "gift_enabled":false,"fulfillment_type":"pickup","validity_anchor":"activation","card_validity_days":180
}');
select pg_temp.dm('campaign-digital24', 'campaign.configure', jsonb_build_object(
  'campaign_id', pg_temp.fid('campaign'), 'revision_id', pg_temp.did('digital24', 'revision_id'),
  'trial_enabled', false, 'gift_enabled', false, 'sale_enabled', true
));
select pg_temp.dm('campaign-physical24', 'campaign.configure', jsonb_build_object(
  'campaign_id', pg_temp.fid('campaign'), 'revision_id', pg_temp.did('physical24', 'revision_id'),
  'trial_enabled', false, 'gift_enabled', false, 'sale_enabled', true
));

select pg_temp.actor('parent');
select pg_temp.denied('public $24 digital fundraising order rejected through native checkout', format(
  'select pg_temp.product_order(%L,%L,%L,1,%L::jsonb)', 'underpriced-digital', 'digital24', 'card',
  jsonb_build_object('path', pg_temp.fpath('share'))
), 'PT422');
select pg_temp.denied('public $24 physical fundraising order rejected through native checkout', format(
  'select pg_temp.product_order(%L,%L,%L,1,%L::jsonb)', 'underpriced-physical', 'physical24', 'card',
  jsonb_build_object('path', pg_temp.fpath('share'))
), 'PT422');
select pg_temp.product_order('frozen-card-sale', 'base30', 'card', 2,
  jsonb_build_object('path', pg_temp.fpath('share')));
reset role;

select pg_temp.check('two valid $25 cards create a $50 checkout', 'PRICE',
  (select principal_minor = 5000 and currency = 'USD' from public.payment_checkouts
   where id = pg_temp.did('frozen-card-sale', 'checkout_id'))
  and (select count(*) = 2 and bool_and(price_minor = 2500) from public.discount_order_items
   where order_id = pg_temp.did('frozen-card-sale', 'order_id')));
select pg_temp.check('rejected $24 creates neither order nor checkout', 'PRICE',
  (select count(*) = 1 from public.discount_orders)
  and (select count(*) = 1 from public.payment_checkouts where purpose = 'products'));

create temp table card_economics_baseline as
select (select count(*) from public.achievement_recognitions) as recognitions,
  (select count(*) from public.boss_bucks_grants) as grants;

select boss_private.rails_dispatch(pg_temp.did('frozen-card-sale', 'checkout_id'));
select pg_temp.product_receive('frozen-card-sale', 'captured');
select pg_temp.approve_card_quote('director');
select pg_temp.check('capture and exact approval still require verified settlement', 'GATE',
  (pg_temp.card_quote()->>'approved')::boolean
  and not (pg_temp.card_quote()->>'verified_settlement')::boolean
  and not (pg_temp.card_quote()->>'eligible_for_payout_review')::boolean);

select pg_temp.product_receive('frozen-card-sale', 'settled');
select boss_private.rails_settlement_match(o.payment_id, e.id, 0)
from public.discount_orders o
join public.provider_event_evidence e on e.event_reference = 'frozen-card-sale-settled'
where o.id = pg_temp.did('frozen-card-sale', 'order_id');

select pg_temp.approve_card_quote('director');
select pg_temp.check('verified settlement and exact approval still require reconciliation', 'GATE',
  (pg_temp.card_quote()->>'approved')::boolean
  and (pg_temp.card_quote()->>'verified_settlement')::boolean
  and not (pg_temp.card_quote()->>'reconciled')::boolean
  and not (pg_temp.card_quote()->>'eligible_for_payout_review')::boolean);

select boss_private.rails_reconcile_batch(
  o.account_id, pg_temp.f('card-economics-reconciliation'), clock_timestamp()-interval '1 hour',
  clock_timestamp()+interval '1 minute',
  jsonb_build_array(jsonb_build_object(
    'request_reference', o.provider_request_reference,
    'transaction_reference', e.transaction_reference,
    'event_reference', e.event_reference,
    'state', 'settled',
    'amount_minor', e.amount_minor,
    'currency', e.currency,
    'occurred_at', e.occurred_at,
    'processor_fee_minor', e.safe_metadata->'processor_fee_minor',
    'digest', e.body_digest
  ))
)
from public.provider_operations o
join public.provider_event_evidence e on e.operation_id = o.id
where e.event_reference = 'frozen-card-sale-settled';

select pg_temp.check('settlement plus matched reconciliation plus contract cannot bypass approval', 'GATE',
  (pg_temp.card_quote()->>'verified_settlement')::boolean
  and (pg_temp.card_quote()->>'reconciled')::boolean
  and (pg_temp.card_quote()->>'contract_recorded')::boolean
  and not (pg_temp.card_quote()->>'approved')::boolean
  and not (pg_temp.card_quote()->>'eligible_for_payout_review')::boolean);

select pg_temp.approve_card_quote('director');
select pg_temp.check('all four prerequisites permit payout review', 'GATE',
  (pg_temp.card_quote()->>'eligible_for_payout_review')::boolean);

select pg_temp.check('two cards produce $22 team proceeds, $2 sales rep, $1 regional manager and $25 platform before costs',
  'SEPARATION', pg_temp.card_quote() @> '{
    "team_proceeds_minor":2200,"sales_rep_commission_minor":200,"regional_manager_commission_minor":100,
    "platform_revenue_before_costs_minor":2500,"confirmed_refunds_minor":0,
    "recognition_issued":false,"wallet_value_issued_minor":0
  }'::jsonb);

set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.check('authorized allocation report exposes separate synthetic balances', 'REPORT',
  (public.boss_fundraising_allocation_read(jsonb_build_object(
    'campaign_id', pg_temp.fid('campaign'), 'team_id', pg_temp.f('falcons')
  ))->'sandbox_card_economics') @> '{
    "card_price_minor":"2500","team_proceeds_minor":"2200","sales_rep_commission_minor":"200",
    "regional_manager_commission_minor":"100","platform_revenue_before_costs_minor":"2500"
  }'::jsonb);
select pg_temp.check('raw quote and terms are not exposed to authenticated callers', 'ACL',
  not has_function_privilege('boss_private.fundraising_card_quote(uuid,uuid)', 'execute')
  and not has_table_privilege('boss_private.fundraising_card_terms', 'insert')
  and not has_table_privilege('boss_private.fundraising_card_payout_approvals', 'insert'));

select pg_temp.actor('other-admin');
select pg_temp.denied('other organization cannot read team economics', format(
  'select public.boss_fundraising_allocation_read(%L::jsonb)',
  jsonb_build_object('campaign_id', pg_temp.fid('campaign'), 'team_id', pg_temp.f('falcons'))
));

select pg_temp.actor('admin');
select pg_temp.dm('frozen-card-refund', 'order.refund', jsonb_build_object(
  'order_id', pg_temp.did('frozen-card-sale', 'order_id'),
  'item_ids', jsonb_build_array(pg_temp.first_card_item('frozen-card-sale')),
  'reason', 'Synthetic exact original-item refund'
));
reset role;

select boss_private.rails_refund_dispatch(pg_temp.did('frozen-card-refund', 'refund_id'));
select boss_private.rails_refund_receive(
  pg_temp.did('frozen-card-refund', 'refund_id'), 'LOCAL-FROZEN-CARD-REFUND', 'refunded',
  'LOCAL-FROZEN-CARD-REFUND', 2500, 'USD', clock_timestamp(), repeat('f',64)
);

select pg_temp.check('one $25 refund leaves $10 team proceeds, $1 rep, $0.50 manager and $13.50 platform before costs',
  'REFUNDS', pg_temp.card_quote() @> '{
    "captured_cards":2,"settled_net_cards":1,"team_proceeds_minor":1000,"sales_rep_commission_minor":100,
    "regional_manager_commission_minor":50,"platform_revenue_before_costs_minor":1350,"confirmed_refunds_minor":2500
  }'::jsonb);
select pg_temp.check('refund invalidates approval of the original source set', 'GATE',
  not (pg_temp.card_quote()->>'eligible_for_payout_review')::boolean);
select pg_temp.check('card economics neither issues recognition/Wallet value nor moves funds', 'SEPARATION',
  (select count(*) from public.achievement_recognitions) = (select recognitions from card_economics_baseline)
  and (select count(*) from public.boss_bucks_grants) = (select grants from card_economics_baseline)
  and not exists (select 1 from public.settlement_requests)
  and not exists (select 1 from public.settlement_journals where kind = 'remittance'));

set constraints all immediate;
select count(*) passed_assertions, 'Synthetic fundraising card economics' suite from pg_temp.phase5a_assertions;
select pg_temp.card_quote()-'source_digest' as synthetic_card_quote_after_refund;
rollback;
