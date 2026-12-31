-- Unfiltered keysets already have unique (organization_id,id) and
-- (campaign_id,id). Review queues also need status before the UUID cursor.
create index fundraising_campaigns_queue_idx
  on public.fundraising_campaigns(organization_id,status,id);

do $migration$
declare
  source text := pg_get_functiondef('boss_private.fundraising_read(jsonb)'::regprocedure);
  fields constant text := $old$'limit','scopes_only'$old$;
  eligible constant text := $old$(campaign is null or c.id=campaign)$old$;
begin
  if strpos(source,fields)=0 or strpos(source,eligible)=0 then
    raise exception 'Fundraising read contract changed';
  end if;
  source := replace(source,fields,fields || $new$,'campaign_status'$new$);
  source := replace(source,eligible,eligible || $new$
    and (query->>'campaign_status' is null or c.status=query->>'campaign_status')
  $new$);
  execute source;
end;
$migration$;
