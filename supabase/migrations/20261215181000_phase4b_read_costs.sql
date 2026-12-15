-- Calendar expansion revalidates the same zone for every notification source.
-- pg_timezone_names computes offsets for the entire installation on every call.
-- Reuse the private, indexed snapshot of exact PostgreSQL zone names. Check
-- that a hit still resolves, and consult the live catalog for newly added zones.
create or replace function boss_private.calendar_valid_timezone(p_timezone text)
returns boolean language plpgsql stable security invoker set search_path = '' as $$
begin
  if p_timezone is null or length(p_timezone) > 100 then
    return false;
  end if;
  if exists (select 1 from boss_private.merchant_timezones where name = p_timezone) then
    perform pg_catalog.timezone(p_timezone, now());
    return true;
  end if;
  return exists (select 1 from pg_catalog.pg_timezone_names where name = p_timezone);
exception when invalid_parameter_value then
  return false;
end
$$;

-- At the default cost of 100 the planner preferred full subject authorization
-- over the cheaper (self OR current guardian) filter on each roster. In the
-- family profile the former costs over ten times as much per call. Let the
-- planner reject unrelated subjects first, retaining both predicates and all
-- scope, source-date, feature and permission checks on surviving subjects.
alter function boss_private.attendance_subject_authority(
  uuid, uuid, uuid, uuid, text, text, timestamptz
) cost 1000;
