-- Standalone TEST only. trial_benefit_end remains the signup-based deadline
-- for a first qualifying gift. Premium lasts one calendar year from that gift.
-- The existing qualifying donation FK fixes the start on the same person.
alter table public.people
  add column trial_premium_end timestamptz generated always as
    (((trial_premium_at at time zone 'UTC') + interval '1 year') at time zone 'UTC') stored;
