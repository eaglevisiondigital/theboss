-- Synthetic local membership and catalog for the existing TEST cafe.
do $$
declare
  shop constant uuid:='dc215425-03bf-4923-86c0-55c1f0e94154';
  area constant uuid:='db7d606d-e859-4288-af6d-0049c4d599ce';
  person_a uuid; person_b uuid;
  product uuid:=gen_random_uuid(); revision uuid:=gen_random_uuid(); membership uuid:=gen_random_uuid();
  place constant uuid:='c89626db-6f49-4673-9a27-2a4b62ebdd16';
  offer constant uuid:='4fa72a7d-c5ff-4a4a-92c2-e11a45a49783';
  staff_shop constant uuid:='af132725-b72b-43df-92e4-83ecf48fd338';
  staff_place constant uuid:='ce103ba8-d7fa-46e5-ab2d-7d0c49f72c10';
  staff_offer constant uuid:='bcbdf57e-dcd3-430e-8c5d-f0435c6003b2';
  family uuid:=gen_random_uuid();
  image constant text:='data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vfwgAA=';
begin
  select person_id into strict person_a from public.user_accounts where auth_user_id='3f54590b-905b-490d-8387-d962b8d23602' and account_status='active';
  select person_id into strict person_b from public.user_accounts where auth_user_id='52737581-1a10-464c-99a0-11d5e360afd9' and account_status='active';
  if not exists(select 1 from public.merchant_access_assignments a join public.roles r on r.id=a.role_id
    where a.merchant_id=shop and a.person_id=person_a and r.key='merchant_owner' and a.status='active') then
    raise exception 'TEST owner assignment required'; end if;
  update public.merchant_markets set status='active' where id=area and country='US' and region='FL' and market='Emerald Coast';
  if not found then raise exception 'Wrong TEST market';end if;
  perform 1 from public.merchants where id=shop and primary_market_id=area and name='PR100 Synthetic Cafe';
  if not found then raise exception 'Wrong TEST shop';end if;
  insert into public.merchant_modules(merchant_id,module_id,status,configuration)
    select shop,id,'active','{"portal":true,"offers":true,"redemption":true}' from public.modules where key='commerce';
  insert into public.discount_products(id,code,name,kind,status,created_by)
    values(product,'pr100_emerald_coast','PR100 local','digital','active',person_a);
  insert into public.discount_product_revisions(id,product_id,revision,membership_product_id,subject_type,
    claim_policy,currency,price_minor,trial_days,country,region,market,tier,trial_enabled,fulfillment_type,starts_at,created_by)
    values(revision,product,1,product,'person','authenticated_self','USD',0,30,'US','FL','Emerald Coast','local',true,'digital',now(),person_a);
  insert into public.discount_memberships(id,product_id,subject_type,subject_id,country,region,market,state)
    values(membership,product,'person',person_b,'US','FL','Emerald Coast','trial');
  insert into public.discount_member_sources(membership_id,revision_id,kind,source_key,tier,starts_at,ends_at)
    values(membership,revision,'fundraising_trial','pr100-'||membership,'local',now(),now()+interval '30 days');
  insert into public.merchant_locations(id,merchant_id,market_id,name,address,city,postal_code,timezone,phone)
    values(place,shop,area,'PR100 Cafe','100 Synthetic Street','Pensacola','32501','America/Chicago','8505550100');
  insert into boss_private.discounts_location_coordinates(location_id,latitude,longitude) values(place,30.42,-87.22);
  insert into boss_private.merchant_discount_states values(place,'FL');
  insert into boss_private.merchant_discount_profiles(merchant_id,logo,enrollment) values(shop,image,1);
  insert into boss_private.merchant_discount_deals(id,merchant_id,description,instructions,offer_type,discount_bps,
    maximum_minor,photo,redemption_method,standing,usage_timezone,starts_at,ends_at)
    values(offer,shop,'PR100 Cafe 15% off','TEST only','percentage_off',1500,2500,image,'qr',true,'America/Chicago',now(),now()+interval '2 years');
  insert into boss_private.merchant_discount_locations(merchant_id,deal_id,location_id) values(shop,offer,place);
  -- Native member discovery and staff recognition use the original offer projection.
  insert into public.merchant_offer_families(id,merchant_id,reset_period,usage_timezone,created_by)
    values(family,shop,'lifetime','America/Chicago',person_a);
  insert into public.merchant_offer_revisions(id,merchant_id,family_id,revision,title,offer_type,discount_bps,qualification,
    stacking,starts_at,ends_at,location_policy,created_by)
    values(offer,shop,family,1,'PR100 Cafe 15% off','percentage_off',1500,'none','none',now(),now()+interval '2 years','selected',person_a);
  insert into public.merchant_offer_locations(merchant_id,revision_id,location_id) values(shop,offer,place);
  insert into public.merchant_offer_events(revision_id,state,actor_id,reason) values(offer,'published',person_a,'TEST fixture only');
  -- Recognition requires an immutable controlled merchant. Preserve the existing business identity.
  insert into public.merchants(id,name,category,primary_market_id,status,controlled,created_by)
    values(staff_shop,'PR100 Staff Lab','restaurants',area,'active',true,person_a);
  insert into public.merchant_access_assignments(merchant_id,person_id,role_id,granted_by)
    select staff_shop,person_a,id,person_a from public.roles where key='merchant_owner';
  insert into public.merchant_modules(merchant_id,module_id,status,configuration)
    select staff_shop,id,'active','{"portal":true,"offers":true,"redemption":true}' from public.modules where key='commerce';
  insert into public.merchant_locations(id,merchant_id,market_id,name,address,city,postal_code,timezone)
    values(staff_place,staff_shop,area,'PR100 Staff Lab','101 Synthetic Street','Pensacola','32501','America/Chicago');
  family:=gen_random_uuid();
  insert into public.merchant_offer_families(id,merchant_id,reset_period,usage_timezone,created_by)
    values(family,staff_shop,'lifetime','America/Chicago',person_a);
  insert into public.merchant_offer_revisions(id,merchant_id,family_id,revision,title,offer_type,discount_bps,qualification,
    stacking,starts_at,ends_at,location_policy,created_by)
    values(staff_offer,staff_shop,family,1,'PR100 Staff Lab TEST','percentage_off',1500,'none','none',now(),now()+interval '2 years','selected',person_a);
  insert into public.merchant_offer_locations(merchant_id,revision_id,location_id) values(staff_shop,staff_offer,staff_place);
  insert into public.merchant_offer_events(revision_id,state,actor_id,reason) values(staff_offer,'published',person_a,'TEST fixture only');
  if not boss_private.merchant_can(person_a,'merchants.manage',shop) or boss_private.merchant_market_source(person_b,area) is null
    or not exists(select 1 from boss_private.merchant_discount_placements where deal_id=offer)
    then raise exception 'Synthetic membership or shop unavailable';end if;
end $$;
