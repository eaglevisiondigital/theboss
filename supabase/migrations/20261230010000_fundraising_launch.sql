-- Keep the original request hash and receipt. A publish failure rolls back
-- creation, targets and both audit records. Legacy creates remain drafts.
do $migration$
declare
  source text := pg_get_functiondef('boss_private.fundraising_mutate(jsonb)'::regprocedure);
  intake constant text := $old$perform boss_private.athlete_input(i,array['organization_id','name','description'$old$;
  created constant text := $old$end loop;result:=jsonb_build_object('campaign_id',c.id,'version',c.version);$old$;
begin
  if strpos(source,intake)=0 or strpos(source,created)=0 then
    raise exception 'Fundraising creation contract changed';
  end if;
  source := replace(source,intake,$new$
    if i ? 'launch_mode' and coalesce(i->>'launch_mode','') not in ('approval','immediate') then
      raise exception 'Unknown launch mode' using errcode='PT422';
    end if;
    if i->>'launch_mode'='immediate' then
      i:=i || jsonb_build_object('starts_at',clock_timestamp());
    end if;
    perform boss_private.athlete_input(i,array['launch_mode','organization_id','name','description'$new$);
  source := replace(source,created,created || $new$
    if i->>'launch_mode'='immediate' then
      result:=boss_private.fundraising_mutate(jsonb_build_object(
        'action','campaign.publish','request_id',gen_random_uuid(),
        'input',jsonb_build_object('campaign_id',c.id,'expected_version',c.version)
      )) - 'action' - 'request_id' - 'replayed';
    end if;
  $new$);
  execute source;
end
$migration$;
