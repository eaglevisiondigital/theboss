-- Run only on isolated Platform Synthetic, inside the same transaction as the
-- draft migration. The caller sets LOCAL boss.preview_environment to
-- 'merchant-discounts-rollback' and ends with ROLLBACK. A subtransaction also
-- rolls back the two credential-free test identities and all their records.
do $smoke$
declare
  person_a uuid := gen_random_uuid();
  person_b uuid := gen_random_uuid();
  user_a uuid := gen_random_uuid();
  user_b uuid := gen_random_uuid();
  session_a uuid := gen_random_uuid();
  session_b uuid := gen_random_uuid();
  owner_claims text := jsonb_build_object('sub',user_a,'session_id',session_a,'role','authenticated')::text;
  member_claims text := jsonb_build_object('sub',user_b,'session_id',session_b,'role','authenticated')::text;
  shop uuid := gen_random_uuid();
  area uuid := gen_random_uuid();
  market_label text := 'TEST ' || area;
  product uuid := gen_random_uuid();
  revision uuid := gen_random_uuid();
  membership uuid := gen_random_uuid();
  image text := 'data:image/webp;base64,UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAUAmJaQAA3AA/vfwgAA=';
  profile jsonb := jsonb_build_object('name','TEST Cafe','category','restaurants','logo',image,'market',market_label);
  branch jsonb := '{"address":"1 Example Street","city":"Test City","state":"OK","postal_code":"00000",
    "timezone":"America/Chicago","latitude":36.1,"longitude":-95.9,"phone":"9185550100"}';
  terms jsonb := '{"description":"TEST offer","offer_type":"percentage_off","discount_bps":1500,
    "maximum_minor":2500,"redemption_method":"qr","instructions":"Show at the counter."}';
  place uuid;
  submission_id uuid;
  card jsonb;
  limited jsonb;
  saved jsonb;
  office jsonb;
  use_request jsonb;
  proof jsonb;
  receipt jsonb;
  method text;
  passed boolean := false;
begin
  if current_setting('boss.preview_environment',true) is distinct from 'merchant-discounts-rollback'
      or auth.uid() is not null or exists (select 1 from boss_private.merchant_discount_profiles) then
    raise exception 'Requires an isolated TEST transaction with a fresh migration and no signed-in user';
  end if;
  begin
    insert into auth.users(id,email,email_confirmed_at)
      select u, u || '@merchant-test.example.invalid', now() from unnest(array[user_a,user_b]) u;
    insert into auth.sessions(id,user_id,not_after) values
      (session_a,user_a,now()+interval '5 minutes'),(session_b,user_b,now()+interval '5 minutes');
    insert into public.people(id,display_name,date_of_birth) values
      (person_a,'TEST Merchant','1980-01-01'),(person_b,'TEST Member','1980-01-01');
    insert into public.user_accounts(auth_user_id,person_id,account_status) values
      (user_a,person_a,'active'),(user_b,person_b,'active');

    -- One new owner assignment, scoped only to this synthetic merchant.
    insert into public.merchant_markets(id,country,region,market) values (area,'US','OK',market_label);
    insert into public.merchants(id,name,category,primary_market_id,status,created_by)
      values (shop,'TEST','restaurants',area,'active',person_a);
    insert into public.merchant_modules(merchant_id,module_id,status,configuration)
      select shop,id,'active','{"portal":true,"offers":true,"redemption":true}' from public.modules where key='commerce';
    insert into public.merchant_access_assignments(merchant_id,person_id,role_id,granted_by)
      select shop,person_a,id,person_a from public.roles where key='merchant_owner';

    -- One local membership fixture. The zero-price revision has no sale channels.
    insert into public.discount_products(id,code,name,kind,status,created_by)
      values (product,'test_'||replace(product::text,'-',''),'TEST local','digital','active',person_a);
    insert into public.discount_product_revisions(id,product_id,revision,membership_product_id,subject_type,
      claim_policy,currency,price_minor,trial_days,country,region,market,tier,trial_enabled,fulfillment_type,starts_at,created_by)
      values (revision,product,1,product,'person','authenticated_self','USD',0,30,'US','OK',market_label,
        'local',true,'digital',now(),person_a);
    insert into public.discount_memberships(id,product_id,subject_type,subject_id,country,region,market,state)
      values (membership,product,'person',person_b,'US','OK',market_label,'trial');
    insert into public.discount_member_sources(membership_id,revision_id,kind,source_key,tier,starts_at,ends_at)
      values (membership,revision,'fundraising_trial','test-'||membership,'local',now(),now()+interval '30 days');

    set local role authenticated;
    perform set_config('request.jwt.claims',owner_claims,true);
    terms := terms || jsonb_build_object('photo',image);
    submission_id := (public.boss_merchant_discounts(profile || branch || terms ||
      jsonb_build_object('action','intake','location_name','TEST','request_id',gen_random_uuid()))->>'intake_id')::uuid;
    perform public.boss_merchant_discounts(profile || jsonb_build_object('action','merchant.save',
      'merchant_id',shop,'version',1,'request_id',gen_random_uuid()));
    place := (public.boss_merchant_discounts(branch || jsonb_build_object('action','location.save',
      'merchant_id',shop,'market',market_label,'name','TEST','request_id',gen_random_uuid()))->>'location_id')::uuid;
    terms := terms || jsonb_build_object('action','deal.save','merchant_id',shop,'location_ids',jsonb_build_array(place));
    limited := terms || jsonb_build_object('standing',false,'usage_limit',100,'daily_limit',1,'total_limit',1,
      'variants',jsonb_build_object(place,'Test branch coupon'),'ends_at',now()+interval '7 days');
    begin
      perform public.boss_merchant_discounts(limited || jsonb_build_object('request_id',gen_random_uuid()));
      raise exception 'Limited offer accepted without a standing offer';
    exception when sqlstate 'PT422' then null;
    end;
    perform public.boss_merchant_discounts(terms || jsonb_build_object('standing',true,'request_id',gen_random_uuid()));
    foreach method in array array['app','code','barcode','qr'] loop
      saved := public.boss_merchant_discounts(limited || jsonb_build_object(
        'request_id',gen_random_uuid(),'redemption_method',method));
      perform public.boss_merchant_discounts((saved - 'version') || jsonb_build_object(
        'action','push.save','message','TEST draft','request_id',gen_random_uuid()));
      office := public.boss_merchant_discounts(jsonb_build_object('action','office','merchant_id',shop));
      if (office @> '{"merchant":{"name":"TEST Cafe"},"deals":[{"standing":true},{"usage_limit":100}],
          "drafts":[{"message":"TEST draft"}],"push_beta":{"eligible":true,"enabled":false}}') is not true then
        raise exception 'Back office read did not match the test changes';
      end if;

      perform set_config('request.jwt.claims',member_claims,true);
      select d into card from jsonb_array_elements(public.boss_merchant_discounts(
        jsonb_build_object('action','feed','market',market_label))->'deals') d where d->'id' = saved->'deal_id';
      if (card @> jsonb_build_object('location_id',place,'state','OK','postal_code','00000',
          'address','1 Example Street','city','Test City','latitude',36.1,'longitude',-95.9,'phone','9185550100',
          'logo',image,'photo',image,'remaining_global',100,'remaining_today',1,'remaining_total',1,
          'variants',jsonb_build_object(place,'Test branch coupon')) and not card ?| array['token','instructions']) is not true then
        raise exception 'Member placement or pre-redemption display failed';
      end if;
      use_request := (saved - 'merchant_id') || jsonb_build_object('action','issue','location_id',place,'request_id',gen_random_uuid());
      proof := public.boss_merchant_discounts(use_request);
      if (public.boss_merchant_discounts(use_request) = proof and proof->>'redemption_method' = method
          and proof @> '{"instructions":"Show at the counter.",
            "remaining_global":99,"remaining_total":0,"remaining_today":0}'
          and proof->>'token' ~ '^[0-9A-F]{12}$') is not true then
        raise exception 'Redeem did not record exactly one use';
      end if;
      begin
        perform public.boss_merchant_discounts(use_request || jsonb_build_object('request_id',gen_random_uuid()));
        raise exception 'Member limit did not stop a second use';
      exception when sqlstate 'PT409' then null;
      end;
      perform set_config('request.jwt.claims',owner_claims,true);
      receipt := public.boss_merchant_discounts(jsonb_build_object('action','redeem','location_id',place,
        'token',proof->'token','request_id',gen_random_uuid()));
      if (receipt->>'redemption_id' = proof->>'redemption_id' and receipt->>'variant' = 'Test branch coupon'
        ) is not true then
        raise exception 'Confirmation failed';
      end if;
    end loop;
    reset role;
    if (select count(*) from boss_private.merchant_discount_deals where merchant_id=shop and redemptions=1) <> 4
      or (select count(*) from boss_private.merchant_discount_confirmations where clerk_id=person_a) <> 4
      or not exists (select 1 from boss_private.merchant_discount_intake where id=submission_id and status='pending') then
      raise exception 'Expected four uses, four confirmations and one pending submission';
    end if;
    set constraints all immediate;
    passed := true;
    raise sqlstate 'P9971' using message='Discard synthetic data';
  exception when sqlstate 'P9971' then
    if not passed then raise; end if;
  end;
  if exists (select 1 from auth.users where id in (user_a,user_b))
    or exists (select 1 from public.merchants where id=shop)
    or exists (select 1 from public.discount_memberships where id=membership)
    or exists (select 1 from boss_private.merchant_discount_intake where id=submission_id) then
    raise exception 'Synthetic data remained after rollback';
  end if;
end
$smoke$;

select 'PASS' as merchant_discounts_test,
  'Pending intake, owner edit, location, standing rule, draft, local feed, all four redemption modes, retries, limits, confirmations, fixture rollback' as checked;
