-- In the member review, premium ends at the original signup anniversary.
-- Keep the trial service's read contract without granting a second year.
-- PostgreSQL generated columns cannot reference another generated column.
alter table public.people
  add column trial_premium_end timestamptz generated always as
    (case when trial_premium_at is not null then
       ((trial_start at time zone 'UTC') + interval '1 year') at time zone 'UTC'
     end) stored;
