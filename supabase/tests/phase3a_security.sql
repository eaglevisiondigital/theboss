-- Independently verify exact new capability mappings and default-deny surfaces.
BEGIN;
DO $security$
DECLARE v_role text;v_expected text[];v_actual text[];v_passed integer:=0;v_fn text;v_schema text;v_missing text;
BEGIN
 FOR v_role IN SELECT key FROM public.roles ORDER BY key LOOP
  v_expected:=CASE WHEN v_role IN ('super_administrator','platform_administrator','organization_owner','organization_administrator') THEN ARRAY['events.create','events.manage','events.override_conflict','events.publish','events.view']
   WHEN v_role IN ('athletic_director','program_administrator','sport_administrator','head_coach') THEN ARRAY['events.create','events.manage','events.view']
   WHEN v_role IN ('assistant_coach','team_administrator','team_staff') THEN ARRAY['events.view'] ELSE ARRAY[]::text[] END;
  SELECT coalesce(array_agg(p.key ORDER BY p.key),ARRAY[]::text[]) INTO v_actual FROM public.roles r JOIN public.role_permissions rp ON rp.role_id=r.id JOIN public.permissions p ON p.id=rp.permission_id WHERE r.key=v_role AND p.key LIKE 'events.%';
  IF v_actual IS DISTINCT FROM v_expected THEN RAISE EXCEPTION 'FAIL calendar mapping %',v_role;END IF;v_passed:=v_passed+1;
 END LOOP;
 IF (SELECT count(*) FROM public.roles WHERE key NOT IN ('registrar','organization_finance','competition_manager','merchant_owner','merchant_admin','location_manager','offer_editor','redemption_clerk','sales_rep','regional_manager','support_reviewer'))<>19 OR (SELECT count(*) FROM public.permissions WHERE key NOT IN ('registration.view','registration.create','registration.manage','registration.review','forms.manage','documents.view','documents.review','documents.emergency_view','fees.view','fees.manage','payments.record_offline','waivers.manage','announcements.send','communications.manage','communications.send','communications.view','delivery_history.view','moderation.manage','notifications.manage','notifications.view','team_chat.send','team_chat.view','attendance.view','attendance.respond','attendance.manage','attendance.checkin','volunteers.view','volunteers.signup','volunteers.manage','volunteers.assign','competition.view','competition.manage','competition.policy_manage','standings.view','standings.manage','standings.rebuild','leaderboard.view','leaderboard.manage','leaderboard.rebuild','records.view','records.manage','records.rebuild','athlete_profiles.view','athlete_profiles.manage','athlete_profiles.verify','recruiting_showcases.view','recruiting_showcases.manage','recruiting_showcases.publish','achievement_definitions.manage','awards.issue','awards.approve','fundraising.view','fundraising.create','fundraising.manage','fundraising.publish','fundraising.financial_view','fundraising.platform_policy_manage','money_board.view','money_board.manage','boss_bucks.view','boss_bucks.manage','boss_bucks.financial_view','boss_bucks.policy_manage','boss_bucks.membership_view','boss_bucks.membership_manage','boss_bucks.product_manage','boss_bucks.inventory_manage','boss_bucks.fulfillment_manage','boss_bucks.payment_reverse','payments.refund','payments.provider_manage','settlements.view','settlements.manage','settlements.reconcile','merchants.view','merchants.manage','merchants.access_manage','merchant_locations.view','merchant_locations.manage','merchant_offers.view','merchant_offers.manage','merchant_redemptions.view','merchant_redemptions.manage','merchant_reviews.manage','merchant_sales.view','merchant_sales.manage','partners.view','partners.configure','partners.contract_approve','partners.catalog_review','partners.integration_activate','partners.revenue_report') AND key NOT LIKE 'games.%')<>22 OR (SELECT count(*) FROM public.role_permissions rp JOIN public.permissions p ON p.id=rp.permission_id WHERE p.key NOT IN ('registration.view','registration.create','registration.manage','registration.review','forms.manage','documents.view','documents.review','documents.emergency_view','fees.view','fees.manage','payments.record_offline','waivers.manage','announcements.send','communications.manage','communications.send','communications.view','delivery_history.view','moderation.manage','notifications.manage','notifications.view','team_chat.send','team_chat.view','attendance.view','attendance.respond','attendance.manage','attendance.checkin','volunteers.view','volunteers.signup','volunteers.manage','volunteers.assign','competition.view','competition.manage','competition.policy_manage','standings.view','standings.manage','standings.rebuild','leaderboard.view','leaderboard.manage','leaderboard.rebuild','records.view','records.manage','records.rebuild','athlete_profiles.view','athlete_profiles.manage','athlete_profiles.verify','recruiting_showcases.view','recruiting_showcases.manage','recruiting_showcases.publish','achievement_definitions.manage','awards.issue','awards.approve','fundraising.view','fundraising.create','fundraising.manage','fundraising.publish','fundraising.financial_view','fundraising.platform_policy_manage','money_board.view','money_board.manage','boss_bucks.view','boss_bucks.manage','boss_bucks.financial_view','boss_bucks.policy_manage','boss_bucks.membership_view','boss_bucks.membership_manage','boss_bucks.product_manage','boss_bucks.inventory_manage','boss_bucks.fulfillment_manage','boss_bucks.payment_reverse','payments.refund','payments.provider_manage','settlements.view','settlements.manage','settlements.reconcile','merchants.view','merchants.manage','merchants.access_manage','merchant_locations.view','merchant_locations.manage','merchant_offers.view','merchant_offers.manage','merchant_redemptions.view','merchant_redemptions.manage','merchant_reviews.manage','merchant_sales.view','merchant_sales.manage','partners.view','partners.configure','partners.contract_approve','partners.catalog_review','partners.integration_activate','partners.revenue_report') AND p.key NOT LIKE 'games.%')<>147 OR (SELECT count(*) FROM public.modules WHERE key <> 'payments')<>14 THEN RAISE EXCEPTION 'FAIL approved catalog totals';END IF;v_passed:=v_passed+1;
 IF has_schema_privilege('anon','boss_private','USAGE') THEN RAISE EXCEPTION 'FAIL anonymous private schema opened';END IF;v_passed:=v_passed+1;
 FOREACH v_fn IN ARRAY ARRAY['public.boss_calendar_read(jsonb)','public.boss_calendar_mutate(jsonb,uuid)','public.boss_calendar_preview(jsonb)'] LOOP
  IF NOT has_function_privilege('authenticated',v_fn,'EXECUTE') OR has_function_privilege('anon',v_fn,'EXECUTE') THEN RAISE EXCEPTION 'FAIL authenticated RPC ACL %',v_fn;END IF;v_passed:=v_passed+1;
  IF (SELECT prosecdef FROM pg_catalog.pg_proc WHERE oid=v_fn::regprocedure) THEN RAISE EXCEPTION 'FAIL public RPC definer %',v_fn;END IF;v_passed:=v_passed+1;
 END LOOP;
 IF NOT has_function_privilege('anon','public.boss_calendar_public_read(jsonb)','EXECUTE') THEN RAISE EXCEPTION 'FAIL published RPC ACL';END IF;v_passed:=v_passed+1;
 IF has_table_privilege('authenticated','boss_private.calendar_operation_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') OR has_table_privilege('anon','boss_private.calendar_operation_receipts','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') THEN RAISE EXCEPTION 'FAIL receipt ACL';END IF;v_passed:=v_passed+1;
 IF NOT (SELECT relrowsecurity FROM pg_catalog.pg_class WHERE oid='boss_private.calendar_operation_receipts'::regclass) THEN RAISE EXCEPTION 'FAIL receipt RLS';END IF;v_passed:=v_passed+1;
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('boss_private','boss_calendar_public') AND NOT coalesce('search_path=""'=ANY(p.proconfig),false)) THEN RAISE EXCEPTION 'FAIL private search path';END IF;v_passed:=v_passed+1;
 SELECT coalesce(array_agg(format('%I.%I(%s)', n.nspname, p.proname,
  pg_catalog.oidvectortypes(p.proargtypes)) ORDER BY p.proname), ARRAY[]::text[]) INTO v_actual
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 WHERE n.nspname='boss_calendar_public';
 v_expected:=ARRAY['boss_calendar_public.engage_widget_public(uuid)','boss_calendar_public.read_schedule(jsonb)'];
 IF v_actual IS DISTINCT FROM v_expected THEN
  RAISE EXCEPTION 'FAIL unexpected public projector inventory: expected %, found %',v_expected,v_actual;
 END IF;v_passed:=v_passed+1;

 IF NOT has_schema_privilege('anon','boss_calendar_public','USAGE')
  OR NOT has_schema_privilege('authenticated','boss_calendar_public','USAGE')
  OR has_schema_privilege('anon','boss_calendar_public','CREATE')
  OR has_schema_privilege('authenticated','boss_calendar_public','CREATE')
  OR has_schema_privilege('service_role','boss_calendar_public','USAGE')
  OR EXISTS(SELECT 1 FROM pg_catalog.pg_namespace n
   CROSS JOIN LATERAL aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) acl
   WHERE n.nspname='boss_calendar_public' AND acl.grantee=0)
 THEN RAISE EXCEPTION 'FAIL public projector schema ACL';END IF;v_passed:=v_passed+1;

 FOREACH v_fn IN ARRAY ARRAY['boss_calendar_public.engage_widget_public(uuid)',
  'boss_calendar_public.read_schedule(jsonb)','public.boss_engage_widget_public(uuid)',
  'public.boss_calendar_public_read(jsonb)'] LOOP
  IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_proc WHERE oid=to_regprocedure(v_fn)
   AND prosecdef=(v_fn LIKE 'boss_calendar_public.%')
   AND coalesce('search_path=""'=ANY(proconfig),false))
  THEN RAISE EXCEPTION 'FAIL public projector security mode or search path %',v_fn;END IF;v_passed:=v_passed+1;

  SELECT coalesce(array_agg(r.rolname::text ORDER BY r.rolname),ARRAY[]::text[])
  INTO v_actual FROM pg_catalog.pg_proc p
   CROSS JOIN LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl
   LEFT JOIN pg_catalog.pg_roles r ON r.oid=acl.grantee
  WHERE p.oid=to_regprocedure(v_fn) AND acl.grantee<>p.proowner
   AND acl.privilege_type='EXECUTE';
  IF v_actual IS DISTINCT FROM ARRAY['anon','authenticated']
   OR has_function_privilege('anon',v_fn,'EXECUTE WITH GRANT OPTION')
   OR has_function_privilege('authenticated',v_fn,'EXECUTE WITH GRANT OPTION')
   OR has_function_privilege('service_role',v_fn,'EXECUTE')
  THEN RAISE EXCEPTION 'FAIL exact public projector ACL %',v_fn;END IF;v_passed:=v_passed+1;
 END LOOP;

 FOREACH v_fn IN ARRAY ARRAY['public.events','public.event_targets','public.venues','public.venue_resources',
  'public.event_game_details','public.event_occurrence_exceptions','public.teams','public.organizations',
  'boss_private.engage_widgets','public.competition_editions','public.ranking_scopes','public.standings_rows',
  'public.competition_entries','public.registration_offerings'] LOOP
  IF NOT EXISTS(SELECT 1 FROM pg_catalog.pg_class WHERE oid=to_regclass(v_fn) AND relrowsecurity)
   OR has_table_privilege('anon',v_fn,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
  THEN RAISE EXCEPTION 'FAIL public projector source role isolation %',v_fn;END IF;v_passed:=v_passed+1;
 END LOOP;
 FOREACH v_fn IN ARRAY ARRAY['boss_private.engage_widgets','public.competition_editions',
  'public.ranking_scopes','public.standings_rows','public.competition_entries','public.registration_offerings'] LOOP
  IF has_table_privilege('authenticated',v_fn,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
  THEN RAISE EXCEPTION 'FAIL authenticated widget source ACL %',v_fn;END IF;v_passed:=v_passed+1;
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname IN ('boss_private','boss_calendar_public') AND EXISTS(SELECT 1 FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) acl WHERE grantee=0 AND privilege_type='EXECUTE')) THEN RAISE EXCEPTION 'FAIL PUBLIC private execute';END IF;v_passed:=v_passed+1;
 SELECT string_agg(c.conrelid::regclass::text||'.'||c.conname,', ' ORDER BY c.conname) INTO v_missing FROM pg_catalog.pg_constraint c JOIN pg_catalog.pg_namespace n ON n.oid=c.connamespace WHERE c.contype='f' AND n.nspname IN ('public','boss_private') AND NOT EXISTS(SELECT 1 FROM pg_catalog.pg_index i WHERE i.indrelid=c.conrelid AND i.indisvalid AND i.indpred IS NULL AND i.indexprs IS NULL AND i.indnkeyatts>=cardinality(c.conkey) AND (i.indkey::smallint[])[0:cardinality(c.conkey)-1] @> c.conkey);
 IF v_missing IS NOT NULL THEN RAISE EXCEPTION 'FAIL missing foreign key index: %',v_missing;END IF;v_passed:=v_passed+1;
 PERFORM set_config('boss.phase3a_security_assertions',v_passed::text,true);
END;
$security$;
SELECT current_setting('boss.phase3a_security_assertions')::integer AS passed_assertions;
ROLLBACK;
