-- Discount reminders use the existing account preference store. The extra
-- category applies only to this push opt-in; existing preference APIs keep
-- their current channel/category contract.
alter table public.notification_preferences
  drop constraint notification_preferences_channel_check,
  drop constraint notification_preferences_category_check,
  add constraint notification_preferences_channel_check
    check (channel in ('in_app','email','push')),
  add constraint notification_preferences_category_check
    check (
      (channel = 'push' and category = 'discounts_expiry'
        and organization_id is null and team_id is null)
      or (channel in ('in_app','email')
        and category in ('events','registration','fees','communications','security','attendance','volunteers'))
    );

create function boss_private.discounts_reminder_preference(p_enabled boolean)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare actor uuid;
begin
  perform boss_private.require_live_auth();
  actor := boss_private.current_person_id();
  if actor is null or not boss_private.notification_person_active(actor) then
    raise exception 'Access denied' using errcode = 'PT403';
  end if;
  if p_enabled is not null then
    insert into public.notification_preferences(person_id, channel, category, enabled)
    values (actor, 'push', 'discounts_expiry', p_enabled)
    on conflict (person_id, organization_id, team_id, channel, category)
    do update set enabled = excluded.enabled, updated_at = clock_timestamp();
  end if;
  return coalesce((select enabled from public.notification_preferences
    where person_id = actor and channel = 'push' and category = 'discounts_expiry'
    and organization_id is null and team_id is null), false);
end
$$;

create function public.boss_discounts_reminder_preference(p_enabled boolean default null)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select boss_private.discounts_reminder_preference(p_enabled)
$$;

revoke all on function boss_private.discounts_reminder_preference(boolean),
  public.boss_discounts_reminder_preference(boolean)
  from public, anon, authenticated, service_role, boss_payment_worker;
grant execute on function boss_private.discounts_reminder_preference(boolean),
  public.boss_discounts_reminder_preference(boolean) to authenticated;

-- Internal scheduler contract. Evaluating it never enqueues or sends a push.
-- The output key binds the recipient, coverage expiry and cadence slot.
create function boss_private.discounts_expiry_due(p_at timestamptz, p_limit integer)
returns table(recipient uuid, membership_id uuid, expires_at timestamptz, days_before integer)
language sql volatile security definer set search_path = '' as $$
  with expiring as (
    select m.id, m.subject_type, m.subject_id, s.ends_at, s.organization_id,
      ceil(extract(epoch from s.ends_at - p_at) / 86400)::integer as days_before
    from public.discount_memberships m
    join lateral (
      select d.ends_at, d.organization_id from public.discount_member_sources d
      where d.membership_id = m.id and boss_private.discount_source_valid(d.id)
      order by d.ends_at desc, d.id limit 1
    ) s on true
    where p_at is not null and s.ends_at > p_at and s.ends_at <= p_at + interval '720 hours'
  )
  select preference.person_id, e.id, e.ends_at, e.days_before
  from expiring e
  join public.notification_preferences preference
    on preference.channel = 'push' and preference.category = 'discounts_expiry' and preference.enabled
  where e.days_before in (1,2,3,4,5,6,7,30)
    and boss_private.notification_person_active(preference.person_id)
    and boss_private.notification_preference(preference.person_id, e.organization_id,
      null, 'push', 'discounts_expiry', false)
    and boss_private.discount_subject(preference.person_id, e.subject_type, e.subject_id, true)
  order by e.ends_at, e.id, preference.person_id
  limit least(greatest(coalesce(p_limit, 1), 1), 100)
$$;

revoke all on function boss_private.discounts_expiry_due(timestamptz,integer)
  from public, anon, authenticated, service_role, boss_payment_worker;
