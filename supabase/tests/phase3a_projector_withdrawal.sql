-- Preparation for keeping the existing calendar-only public projection.
do $security$
begin
  if to_regprocedure('boss_calendar_public.engage_widget_public(uuid)') is not null
    or to_regprocedure('public.boss_engage_widget_public(uuid)') is not null then
    raise exception 'FAIL withdrawn projector or wrapper is present';
  end if;
  if not has_function_privilege('anon','public.boss_calendar_public_read(jsonb)','EXECUTE')
    or not has_function_privilege('authenticated','public.boss_calendar_public_read(jsonb)','EXECUTE') then
    raise exception 'FAIL existing schedule wrapper unavailable';
  end if;
  if has_table_privilege('anon','boss_private.engage_widgets','SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
    or has_table_privilege('authenticated','boss_private.engage_widgets','SELECT,INSERT,UPDATE,DELETE,TRUNCATE') then
    raise exception 'FAIL retained private widget table exposed';
  end if;
  if has_function_privilege('anon','public.boss_engage_widget_admin(jsonb)','EXECUTE')
    or not has_function_privilege('authenticated','public.boss_engage_widget_admin(jsonb)','EXECUTE') then
    raise exception 'FAIL existing widget administration role boundary';
  end if;
end
$security$;
select 4 as passed_assertions;
