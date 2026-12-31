\set ON_ERROR_STOP on
begin;
set local statement_timeout = '8s';
\ir phase8a/fixture.sql

-- The fixture gives the parent a reviewed merchant and one local membership.
-- Two clerks have access to location A only. All records roll back together.
create function pg_temp.deals(input jsonb) returns jsonb language sql as $$
  select public.boss_merchant_discounts(jsonb_build_object('request_id', gen_random_uuid()) || input)
$$;
create function pg_temp.reject_deal(reason text, input jsonb, expected text default 'PT422') returns void language sql as $$
  select pg_temp.denied(reason, format('select pg_temp.deals(%L)', input), expected)
$$;
create function pg_temp.use_deal(offer jsonb, place text default 'loc-a') returns jsonb language sql as $$
  select jsonb_build_object('action', 'issue', 'deal_id', offer->'deal_id',
    'version', offer->'version', 'location_id', pg_temp.mid(place))
$$;
create function pg_temp.confirm_code(proof jsonb) returns jsonb language sql as $$
  select jsonb_build_object('action', 'redeem', 'location_id', pg_temp.mid('loc-a'), 'token', proof->'token')
$$;
grant execute on function pg_temp.deals(jsonb), pg_temp.reject_deal(text,jsonb,text),
  pg_temp.use_deal(jsonb,text), pg_temp.confirm_code(jsonb) to authenticated;

select pg_temp.check('only signed users can invoke the intake consent contract', 'ACL', not exists (
  select 1 from (values ('anon'::name), ('authenticated'), ('service_role'), ('boss_payment_worker'),
    ('boss_discounts_push_worker')) as checked(role_name)
  cross join (values ('public.boss_discount_consent(jsonb)'::regprocedure),
    ('boss_private.boss_discount_consent(jsonb)'::regprocedure)) as entry(fn)
  where has_function_privilege(role_name, fn, 'EXECUTE') <> (role_name = 'authenticated')
));
select pg_temp.check('private records deny raw reads and writes', 'ACL', not exists (
  select 1 from pg_class c cross join unnest(array['anon','authenticated','service_role',
    'boss_payment_worker','boss_discounts_push_worker']) r
  where c.relnamespace = 'boss_private'::regnamespace and c.relname like 'merchant_discount_%'
    and c.relkind in ('r','v') and ((c.relkind = 'r' and not c.relrowsecurity)
      or has_table_privilege(r, c.oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'))
));
select pg_temp.check('only the signed entry point opens', 'ACL',
  not has_function_privilege('anon','public.boss_merchant_discounts(jsonb)','EXECUTE')
  and not exists (select 1 from pg_proc p where p.pronamespace = 'boss_private'::regnamespace
    and left(p.proname, 5) = 'deal_' and has_function_privilege('authenticated', p.oid, 'EXECUTE')));

-- Tiny synthetic orange WebP. No external image host.
\set image 'data:image/webp;base64,UklGRjwAAABXRUJQVlA4IDAAAAAQAgCdASoDAAMAAUAmJaACdLoB+AH4AAPIAP7sSd/98Cce6u/3sf/aWQhXX/OcAAA='
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.mi('{"action":"office"}') as office \gset
select pg_temp.check('launch markets are listed without a catalog seed','MARKETS',
  pg_temp.deals(:'office')->'markets' @> '["Emerald Coast","Manhattan","Kansas City Metro","Tulsa",
    "Wichita","Topeka","Birmingham","Golden Valley"]');
select jsonb_build_object('action','merchant.save','name','Synthetic Cafe','category','restaurants',
  'business_description','Synthetic local restaurant','market','SYNTHETIC LOCAL MARKET','logo',:'image') as business \gset
select pg_temp.reject_deal('owner cannot self-approve a new listing', :'business', 'PT403');
select pg_temp.deals(pg_temp.mi(:'business'::jsonb) || jsonb_build_object('version',
  pg_temp.deals(:'office')->'merchant'->'version'));
select pg_temp.check('owner updates canonical business and private logo','PROFILE',
  pg_temp.deals(:'office')->'merchant' @> jsonb_build_object('logo', :'image', 'name','Synthetic Cafe',
    'business_description','Synthetic local restaurant'));

select pg_temp.mi('{"action":"location.save","name":"Synthetic branch","address":"1 Example St",
  "city":"Synthetic City","state":"VA","postal_code":"00000","phone":"(202) 555-0101",
  "market":"SYNTHETIC LOCAL MARKET","latitude":38.1,"longitude":-77.3,"timezone":"America/New_York"}') as store \gset
select pg_temp.mi(jsonb_build_object('action','deal.save','standing',true,'photo',:'image',
  'location_ids', jsonb_build_array(pg_temp.mid('loc-a')), 'redemption_method','barcode',
  'instructions','Show this coupon to the cashier.','offer_type','percentage_off',
  'discount_bps',1500,'maximum_minor',2500,'description','15% off')) as annual \gset
select pg_temp.reject_deal('legacy location needs complete contact and map data', :'annual');
select pg_temp.reject_deal('state required', :'store'::jsonb - 'state');
select pg_temp.reject_deal('invalid latitude', :'store'::jsonb || '{"latitude":91}');
select pg_temp.reject_deal('invalid phone', :'store'::jsonb || '{"phone":"555"}');
select pg_temp.deals(:'store'::jsonb || jsonb_build_object('name','Location A','location_id',pg_temp.mid('loc-a'),'version',1));
select pg_temp.deals(:'store'::jsonb || jsonb_build_object('name','Location B','location_id',pg_temp.mid('loc-b'),'version',1));
select :'store'::jsonb || '{"state":"OK","city":"Tulsa","market":"Tulsa","timezone":"America/Chicago"}' as tulsa \gset
select pg_temp.deals(:'tulsa') as outside \gset
select pg_temp.deals(:'tulsa'::jsonb || :'outside'::jsonb || '{"address":"2 Example St","longitude":-95.9}');
select pg_temp.check('location edits include physical state and coordinates', 'LOCATION',
  pg_temp.deals(:'office')->'locations' @> '[{"market":"Tulsa","state":"OK","address":"2 Example St","longitude":-95.9}]');

-- Neither form submission nor draft notification can grant downstream rights.
select (:'annual'::jsonb - 'location_ids' - 'standing' - 'merchant_id') || :'business'::jsonb ||
  (:'store'::jsonb - 'merchant_id' - 'name') ||
  '{"action":"intake","location_name":"Location A"}'::jsonb as form \gset
select pg_temp.reject_deal('intake cannot invent authorization', :'form'::jsonb || '{"approved":true}');
select pg_temp.reject_deal('intake needs coordinates', :'form'::jsonb - 'longitude');
select pg_temp.reject_deal('intake needs instructions', :'form'::jsonb - 'instructions');
select pg_temp.deals(:'form') as application \gset
reset role;
select pg_temp.check('intake stays pending and preserves the media and location','INTAKE',
  (select status = 'pending' and submission = (:'form'::jsonb - 'action')
    from boss_private.merchant_discount_intake where id = (:'application'::jsonb->>'intake_id')::uuid));
set local role authenticated;
select pg_temp.actor('parent');

-- Test-only wording. A form cannot approve the intake or grant ownership.
select jsonb_build_object('action','accept','intake',:'application'::jsonb->'intake_id',
  'revision',1,'previous',null) as accept \gset
select pg_temp.denied('no acceptance without a form',format('select public.boss_discount_consent(%L)', :'accept'),'PT409');
select pg_temp.check('only the signed submitter sees the receipt','INTAKE',
  public.boss_my_discount_submissions()->0->'id' = :'application'::jsonb->'intake_id');
reset role;
insert into boss_private.discount_intake_forms(body) values ('Synthetic form one');
set local role authenticated;
select pg_temp.actor('staff');
select pg_temp.denied('staff cannot sign for submitter',format('select public.boss_discount_consent(%L)', :'accept'),'PT403');
select pg_temp.check('other actor has no receipts','INTAKE', public.boss_my_discount_submissions()='[]');
select pg_temp.actor('parent');
select pg_temp.check('review displays configured wording','INTAKE',
  public.boss_discount_consent('{"action":"read"}')->'form'->>'body' = 'Synthetic form one');
select public.boss_discount_consent(:'accept') as signed \gset
select pg_temp.denied('replay cannot duplicate acceptance',format('select public.boss_discount_consent(%L)', :'accept'),'PT409');
select pg_temp.check('current acceptance is visible','INTAKE',
  public.boss_discount_consent('{"action":"read"}')->'events'->0->'id' = :'signed'::jsonb->'event');
select pg_temp.actor('staff');
select pg_temp.check('other actors cannot see the acceptance','INTAKE',
  public.boss_discount_consent('{"action":"read"}')->'events' = '[]');
reset role;
insert into boss_private.discount_intake_forms(body) values (null);
set local role authenticated;
select pg_temp.actor('parent');
select public.boss_discount_consent(:'accept'::jsonb || jsonb_build_object(
  'action','withdraw','previous',:'signed'::jsonb->'event')) as withdrawn \gset
select pg_temp.check('withdrawal remains possible after form retirement','INTAKE',
  public.boss_discount_consent('{"action":"read"}')->'events'->0->>'decision' = 'withdraw');
reset role;
insert into boss_private.discount_intake_forms(body) values ('Synthetic form three');
select pg_temp.check('event history retains exact wording and approval is separate','INTAKE',
  (select count(*)=2 and bool_and(wording='Synthetic form one') from boss_private.discount_intake_events)
  and (select status='pending' from boss_private.merchant_discount_intake where id=(:'application'::jsonb->>'intake_id')::uuid));
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.denied('stale terms cannot be accepted',format('select public.boss_discount_consent(%L)',
  :'accept'::jsonb || jsonb_build_object('previous',:'withdrawn'::jsonb->'event')),'PT409');

select :'annual'::jsonb || jsonb_build_object('standing',false,'usage_limit',100,'redemption_method','code',
  'daily_limit',1,'total_limit',2,'exclusions','Dine in only',
  'location_ids',jsonb_build_array(pg_temp.mid('loc-a'),pg_temp.mid('loc-b'),:'outside'::jsonb->'location_id'),
  'variants',jsonb_build_object(pg_temp.mid('loc-a'),'Coupon A',pg_temp.mid('loc-b'),'Coupon B')) as special \gset
select pg_temp.reject_deal('limited offer without annual coverage', :'special');
select pg_temp.reject_deal('standing cannot be globally capped', :'annual'::jsonb || '{"usage_limit":100}');
select pg_temp.reject_deal('standing cannot have daily limits', :'annual'::jsonb || '{"daily_limit":1}');
select pg_temp.reject_deal('standing cannot have lifetime limits', :'annual'::jsonb || '{"total_limit":4}');
select pg_temp.reject_deal('percentage requires basis points', :'annual'::jsonb - 'discount_bps');
select pg_temp.reject_deal('unknown shape', :'annual'::jsonb || '{"offer_type":"gift"}');
select pg_temp.reject_deal('percentage cannot set a dollar minimum', :'annual'::jsonb || '{"minimum_minor":100}');
select pg_temp.reject_deal('injected redemption count', :'annual'::jsonb || '{"redemptions":1}');
select pg_temp.reject_deal('remote image', :'annual'::jsonb || '{"photo":"https://example.invalid/a.webp"}');
select pg_temp.reject_deal('offsite instructions', :'annual'::jsonb || '{"instructions":"Visit example.invalid"}');
select pg_temp.reject_deal('offsite description', :'annual'::jsonb || '{"description":"https://example.invalid"}');
select pg_temp.reject_deal('offsite exclusions', :'annual'::jsonb || '{"exclusions":"See www.example.invalid"}');
select pg_temp.reject_deal('duplicate branch', :'annual'::jsonb ||
  jsonb_build_object('location_ids',jsonb_build_array(pg_temp.mid('loc-a'),pg_temp.mid('loc-a'))));
select pg_temp.reject_deal('wrong merchant', :'annual'::jsonb ||
  jsonb_build_object('merchant_id',pg_temp.mid('merchant-other','merchant_id')), 'PT403');
select pg_temp.deals(:'annual') as standing \gset
select pg_temp.reject_deal('duplicate standing', :'annual');
select pg_temp.reject_deal('standing cannot become a special', :'annual'::jsonb || :'standing'::jsonb || '{"standing":false}');
select pg_temp.reject_deal('special cannot outlast standing', :'special'::jsonb ||
  jsonb_build_object('ends_at', clock_timestamp() + interval '2 years'));
select pg_temp.reject_deal('unapproved cap', :'special'::jsonb || '{"usage_limit":101}');
select pg_temp.reject_deal('invalid daily and total limits', :'special'::jsonb || '{"daily_limit":3}');
select pg_temp.reject_deal('coupon for unselected branch', :'special'::jsonb ||
  jsonb_build_object('variants',jsonb_build_object(pg_temp.mid('loc-other'),'Other')));
select pg_temp.reject_deal('coupon cannot redirect outside BOSS', :'special'::jsonb ||
  jsonb_build_object('variants',jsonb_build_object(pg_temp.mid('loc-a'),'https://example.invalid')));
select pg_temp.deals((:'annual'::jsonb - 'photo') || :'standing'::jsonb || '{"description":"Updated 15% off"}') as renewed \gset
select pg_temp.reject_deal('stale update', :'annual'::jsonb || :'standing'::jsonb, 'PT409');
select pg_temp.check('annual offer edit retains image and coverage','STANDING',
  (select photo = :'image' and description = 'Updated 15% off' and ends_at >= starts_at + interval '1 year'
   from jsonb_to_record(pg_temp.deals(:'office')->'deals'->0)
     as d(photo text, description text, starts_at timestamptz, ends_at timestamptz)));
select pg_temp.deals(:'special') as limited \gset
select pg_temp.check('all coupon variants available to the owner','VARIANT',
  pg_temp.deals(:'office')->'deals'->1->'variants' = :'special'::jsonb->'variants');

-- Feature slots and push drafts do not authorize a notification.
reset role;
select count(*) as notifications_before from public.notification_events \gset
set local role authenticated;
select pg_temp.actor('parent');
select :'limited'::jsonb - 'version' || '{"action":"push.save","message":"Synthetic draft"}' as draft \gset
select pg_temp.deals(:'draft');
select pg_temp.check('draft saved with sending disabled','PUSH',
  pg_temp.deals(:'office') @> '{"drafts":[{"message":"Synthetic draft"}],
    "push_beta":{"eligible":true,"enabled":false,"starts_at":"2027-07-01"}}');
select :'limited'::jsonb - 'version' || '{"action":"feature","rank":18,"market":"SYNTHETIC LOCAL MARKET"}' as feature \gset
select pg_temp.reject_deal('owner cannot self-feature', :'feature', 'PT403');
select pg_temp.actor('admin');
select pg_temp.reject_deal('only eighteen featured slots', :'feature'::jsonb || '{"rank":19}');
select pg_temp.deals(:'feature');
reset role;
select pg_temp.check('no notification event created','PUSH',
  (select count(*) from public.notification_events) = :notifications_before);

-- Existing owner is enrollment 1. Fill 2 through 499 cheaply, then use the
-- normal platform creation path at both sides of the boundary.
insert into public.merchants(id, name, category, primary_market_id, status, created_by)
select pg_temp.f('beta-'||i), 'Synthetic '||i, 'restaurants', pg_temp.mid('market','market_id'),
  'active', pg_temp.f('admin') from generate_series(2,499) i;
insert into boss_private.merchant_discount_profiles (merchant_id, logo, enrollment)
select pg_temp.f('beta-'||i), :'image', i from generate_series(2,499) i;
set local role authenticated;
select pg_temp.actor('admin');
select pg_temp.deals(:'business'::jsonb || '{"name":"Test 500","market":"Emerald Coast"}') as last_beta \gset
select pg_temp.deals(:'business'::jsonb || '{"name":"Test 501","market":"Wichita"}') as after_beta \gset
select pg_temp.check('merchant 500 eligible','BETA',
  pg_temp.deals(:'last_beta'::jsonb - 'version' || '{"action":"office"}')->'push_beta'->'eligible' = 'true');
select pg_temp.check('merchant 501 outside beta','BETA',
  pg_temp.deals(:'after_beta'::jsonb - 'version' || '{"action":"office"}')->'push_beta'->'eligible' = 'false');

-- Other deal shapes, global caps and short windows all share the same model.
select pg_temp.actor('parent');
select (:'annual'::jsonb - 'discount_bps' - 'maximum_minor') || '{"standing":false}' as base \gset
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"fixed_amount_off","redemption_method":"app",
  "amount_minor":500,"minimum_minor":2000,"usage_limit":1000,"total_limit":1,"description":"$5 off $20"}') as fixed \gset
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"fixed_amount_off","amount_minor":500,"description":"$5 off any purchase"}');
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"buy_one","usage_limit":10000,"redemption_method":"qr",
  "description":"Buy one, get one free"}') as bogo \gset
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"buy_two","description":"Buy two, get one free"}'
  || jsonb_build_object('ends_at',clock_timestamp()+interval '14 days'));
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"free_item","description":"Free drinks with entrees"}'
  || jsonb_build_object('starts_at',clock_timestamp()+interval '1 day','ends_at',clock_timestamp()+interval '2 days')) as future \gset
select pg_temp.deals(:'base'::jsonb || '{"offer_type":"other","description":"Synthetic custom offer"}'
  || jsonb_build_object('ends_at',clock_timestamp()+interval '1 month'));
select pg_temp.check('six shapes in the office','SHAPES',
  (select count(distinct d->>'offer_type') = 6 and count(*) = 8
   from jsonb_array_elements(pg_temp.deals(:'office')->'deals') d));

-- The member is eligible at A and B. The same special in Tulsa is outside
-- coverage. Before the member taps Redeem, no instructions or code may leak.
select pg_temp.deals(jsonb_build_object('action','feed','location_id',pg_temp.mid('loc-a'))) as feed \gset
select pg_temp.check('feed has seven current deals without future special or redemption assets','FEED',
  jsonb_array_length(:'feed'::jsonb->'deals') = 7
  and :'feed' !~ '"(token|instructions|person_id|source_id)"'
  and not (:'feed'::jsonb->'deals' @> jsonb_build_array(jsonb_build_object('id',:'future'::jsonb->'deal_id'))));
select pg_temp.check('featured placement carries card media and local call and map fields','FEED',
  :'feed'::jsonb->'deals'->0 @> jsonb_build_object('logo', :'image', 'photo', :'image', 'featured_rank',18,
    'state','VA','phone','2025550101','latitude',38.1,'longitude',-77.3,'business_description','Synthetic local restaurant',
    'exclusions','Dine in only','remaining_today',1,'remaining_total',2,'remaining_global',100));
select pg_temp.check('out-of-market results omitted', 'FEED',
  pg_temp.deals('{"action":"feed","market":"Tulsa"}')->'deals' = '[]');
select pg_temp.check('location B gets its own coupon', 'FEED',
  pg_temp.deals(jsonb_build_object('action','feed','location_id',pg_temp.mid('loc-b')))
    ->'deals'->0->'variants'->>pg_temp.mid('loc-b')::text = 'Coupon B');
select pg_temp.reject_deal('cannot issue outside coverage', pg_temp.use_deal(:'limited') ||
  jsonb_build_object('location_id',:'outside'::jsonb->'location_id'), 'PT403');
select pg_temp.reject_deal('stale card cannot redeem', pg_temp.use_deal(:'standing'), 'PT409');
select pg_temp.reject_deal('card version required', pg_temp.use_deal(:'renewed') - 'version', 'PT409');
select pg_temp.reject_deal('future special is not active', pg_temp.use_deal(:'future'), 'PT409');
reset role;
select pg_temp.check('browsing never consumes an offer','FEED', not exists (
  select 1 from boss_private.merchant_discount_intents));
set local role authenticated;
select pg_temp.actor('parent');

select pg_temp.use_deal(:'limited') || jsonb_build_object('request_id',gen_random_uuid()) as use_once \gset
select pg_temp.deals(:'use_once') as code \gset
select pg_temp.check('tap records use and reveals a short-lived code and instructions','USE',
  :'code'::jsonb @> '{"redemption_method":"code","instructions":"Show this coupon to the cashier.",
    "remaining_today":0,"remaining_total":1,"remaining_global":99}'
  and :'code'::jsonb->>'token' ~ '^[0-9A-F]{12}$'
  and (:'code'::jsonb->>'expires_at')::timestamptz between clock_timestamp() and clock_timestamp() + interval '5 minutes');
select pg_temp.check('same request recovers only the original active token','RETRY',
  pg_temp.deals(:'use_once') = :'code'::jsonb
  and not (:'code'::jsonb ?| array['seed','token_digest','source_id','person_id']));
select pg_temp.reject_deal('cannot retry at a different branch', :'use_once'::jsonb ||
  jsonb_build_object('location_id',pg_temp.mid('loc-b')), 'PT409');
select pg_temp.reject_deal('cannot retry with another deal', :'use_once'::jsonb ||
  jsonb_build_object('deal_id',:'bogo'::jsonb->'deal_id'), 'PT409');
reset role;
update public.discount_memberships set state = 'suspended' where id = pg_temp.did('member-trial');
set local role authenticated;
select pg_temp.reject_deal('suspension prevents recovering an issued code', :'use_once', 'PT403');
reset role;
update public.discount_memberships set state = 'trial' where id = pg_temp.did('member-trial');
set local role authenticated;
select pg_temp.reject_deal('daily limit shared with location B', pg_temp.use_deal(:'limited','loc-b'), 'PT409');
select pg_temp.deals(pg_temp.use_deal(:'fixed')) as app \gset
select pg_temp.reject_deal('total limit enforced', pg_temp.use_deal(:'fixed'), 'PT409');
select pg_temp.deals(pg_temp.use_deal(:'bogo')) as qr \gset
select pg_temp.deals(pg_temp.use_deal(:'renewed')) as barcode \gset
select pg_temp.check('all paths issue the chosen asset and record a use before confirmation','USE',
  :'app'::jsonb->>'redemption_method' = 'app' and :'qr'::jsonb->>'redemption_method' = 'qr'
  and :'barcode'::jsonb->>'redemption_method' = 'barcode'
  and (select sum((d->>'redemptions')::integer) = 4 from jsonb_array_elements(pg_temp.deals(:'office')->'deals') d));
select pg_temp.confirm_code(:'code') || jsonb_build_object('request_id',gen_random_uuid()) as confirm \gset
select pg_temp.reject_deal('member cannot verify own code', :'confirm', 'PT403');
select pg_temp.actor('staff');
select pg_temp.check('clerk sees only the assigned location and no drafts','SCOPE',
  pg_temp.deals(:'office') @> '{"can_redeem":true,"can_manage":false,"can_edit":false,"deals":[],"drafts":[]}'
  and jsonb_array_length(pg_temp.deals(:'office')->'locations') = 1);
select pg_temp.reject_deal('clerk cannot confirm at a sibling location', :'confirm'::jsonb ||
  jsonb_build_object('location_id',pg_temp.mid('loc-b')), 'PT403');
select pg_temp.deals(:'confirm') as receipt \gset
select pg_temp.check('receipt matches selected coupon and exact retry is idempotent','CONFIRM',
  :'receipt'::jsonb->>'variant' = 'Coupon A' and :'receipt'::jsonb->>'redemption_id' = :'code'::jsonb->>'redemption_id'
  and pg_temp.deals(:'confirm') = :'receipt'::jsonb);
select pg_temp.deals(pg_temp.confirm_code(:'app'));
select pg_temp.deals(pg_temp.confirm_code(:'qr'));
select pg_temp.deals(pg_temp.confirm_code(:'barcode'));
select pg_temp.actor('admin');
select pg_temp.mm('end-redeemer','access.end',pg_temp.mi(jsonb_build_object('assignment_id',pg_temp.mid('clerk'))));
select pg_temp.actor('staff');
select pg_temp.reject_deal('revoked clerk cannot recover receipt', :'confirm', 'PT403');
select pg_temp.actor('assistant');
select pg_temp.reject_deal('new clerk cannot reuse confirmed code', :'confirm', 'PT409');
select pg_temp.actor('parent');
select pg_temp.reject_deal('confirmed code unavailable on member retry', :'use_once', 'PT409');
select pg_temp.deals(:'special'::jsonb || :'limited'::jsonb || jsonb_build_object(
  'location_ids',jsonb_build_array(:'outside'::jsonb->'location_id',pg_temp.mid('loc-a'),pg_temp.mid('loc-b')))) as moved \gset
select pg_temp.check('reordering locations preserves the usage clock and remaining uses','USE',
  pg_temp.deals(jsonb_build_object('action','feed','location_id',pg_temp.mid('loc-a')))->'deals'->0
    @> '{"usage_timezone":"America/New_York","remaining_today":0,"remaining_total":1,"remaining_global":99}');
select pg_temp.reject_deal('edit does not reset daily allowance', pg_temp.use_deal(:'moved'), 'PT409');
reset role;

select pg_temp.check('four confirmations do not duplicate four uses','CONFIRM',
  (select count(*) from boss_private.merchant_discount_intents) = 4 and
  (select count(*) from boss_private.merchant_discount_confirmations) = 4 and
  (select sum(redemptions) from boss_private.merchant_discount_deals) = 4);
select pg_temp.denied('cannot delete standing offer', 'delete from boss_private.merchant_discount_deals where standing','23514');
select pg_temp.denied('cannot shorten standing offer',
  $$update boss_private.merchant_discount_deals set ends_at = clock_timestamp() + interval '1 day' where standing$$,'23514');
select pg_temp.denied('cannot pause last active standing location',
  $$update public.merchant_locations set status = 'paused' where id = pg_temp.mid('loc-a')$$,'PT409');
select pg_temp.denied('cannot reset count',
  'update boss_private.merchant_discount_deals set redemptions = 0 where not standing','23514');

-- Simulate the final slot without looping over a hundred synthetic uses.
update boss_private.merchant_discount_deals set redemptions = 999 where id = (:'fixed'::jsonb->>'deal_id')::uuid;
set local role authenticated;
select pg_temp.actor('parent');
select pg_temp.deals(:'base'::jsonb || :'fixed'::jsonb ||
  '{"offer_type":"fixed_amount_off","amount_minor":500,"usage_limit":1000,"description":"Updated $5 off"}') as edited \gset
select pg_temp.use_deal(:'edited') || jsonb_build_object('request_id',gen_random_uuid()) as final_request \gset
select pg_temp.deals(:'final_request') as last_use \gset
select pg_temp.check('card edit kept the count and final use consumed the cap','CAP',
  :'last_use'::jsonb->'remaining_global' = '0');
select pg_temp.check('exact final use retry returns the same code at cap','CAP',
  pg_temp.deals(:'final_request') = :'last_use'::jsonb);
select pg_temp.check('exhausted deal stays visible without revealing instructions','CAP',
  pg_temp.deals(jsonb_build_object('action','feed','deal_id',:'edited'::jsonb->'deal_id'))->'deals'->0
    @> '{"remaining_global":0,"redemptions":1000}');
select pg_temp.reject_deal('no more after the final use', pg_temp.use_deal(:'edited'), 'PT409');
select pg_temp.actor('assistant');
select pg_temp.check('final code remains verifiable','CAP',
  pg_temp.deals(pg_temp.confirm_code(:'last_use'))->>'redemption_id' = :'last_use'::jsonb->>'redemption_id');

-- Ordered pages do not expose a variant from another branch or a marker
-- from a thirteenth placement. An exact deal filter can return many branches.
select pg_temp.actor('parent');
select pg_temp.deals(:'base'::jsonb || jsonb_build_object('offer_type','other','description','Synthetic offer '||i))
  from generate_series(1,6) i;
select pg_temp.deals('{"action":"feed"}') as page_one \gset
select pg_temp.deals('{"action":"feed","offset":12}') as page_two \gset
select pg_temp.check('twelve placements per page and no overlap','PAGES',
  jsonb_array_length(:'page_one'::jsonb->'deals') = 12 and :'page_one'::jsonb->'has_more' = 'true'
  and jsonb_array_length(:'page_two'::jsonb->'deals') = 2 and :'page_two'::jsonb->'has_more' = 'false'
  and (select count(distinct (d->>'id',d->>'location_id')) = 14
    from jsonb_array_elements((:'page_one'::jsonb->'deals') || (:'page_two'::jsonb->'deals')) d));
select pg_temp.check('exact deal returns only the two covered coupons with no cross-location text', 'PAGES',
  (select count(*) = 2 and bool_and(d->>'id' = :'limited'::jsonb->>'deal_id'
    and d->'variants' = jsonb_build_object(d->>'location_id', :'special'::jsonb->'variants'->(d->>'location_id')))
   from jsonb_array_elements(pg_temp.deals(jsonb_build_object('action','feed','deal_id',:'limited'::jsonb->'deal_id'))->'deals') d));
select pg_temp.reject_deal('negative page offset','{"action":"feed","offset":-1}');
select pg_temp.reject_deal('excessive page offset','{"action":"feed","offset":1000001}');
select pg_temp.reject_deal('arbitrary page size','{"action":"feed","limit":1000}');

-- Code lifetime is bounded by the special itself. Test both expired member
-- recovery and an already saved clerk receipt without waiting five minutes.
select pg_temp.deals(:'base'::jsonb || jsonb_build_object('offer_type','other',
  'description','Short window','ends_at',clock_timestamp() + interval '2 seconds')) as short \gset
select pg_temp.use_deal(:'short') || jsonb_build_object('request_id',gen_random_uuid()) as short_request \gset
select pg_temp.deals(:'short_request') as unconfirmed \gset
select pg_temp.deals(pg_temp.use_deal(:'short')) as confirmed \gset
select pg_temp.actor('assistant');
select pg_temp.confirm_code(:'confirmed') || jsonb_build_object('request_id',gen_random_uuid()) as short_confirm \gset
select pg_temp.deals(:'short_confirm') as saved \gset
select pg_sleep(2);
select pg_temp.check('authorized clerk retry recovers receipt after expiry','RETRY',
  pg_temp.deals(:'short_confirm') = :'saved'::jsonb);
select pg_temp.reject_deal('clerk cannot confirm an expired code',pg_temp.confirm_code(:'unconfirmed'),'PT409');
select pg_temp.actor('parent');
select pg_temp.reject_deal('member cannot recover expired code', :'short_request', 'PT409');
reset role;
set constraints all immediate;
select count(*) as passed_assertions, 'Merchant discounts, location coupons and use limits' as suite from phase5a_assertions;
rollback;
