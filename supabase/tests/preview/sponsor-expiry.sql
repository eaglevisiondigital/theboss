-- Disposable PostgreSQL only, after local-bootstrap.sql and main migrations.
-- Include the synthetic preview definition inside the rollback.
\set ON_ERROR_STOP on
begin;
\ir ../../preview/roster-sponsors.sql
\ir ../phase7a/fixture.sql

insert into public.fundraising_campaigns
  (id,organization_id,name,currency,goal_minor,starts_at,ends_at,scope,status,created_by)
select pg_temp.f(label),pg_temp.f('org'),label,'USD',10000,
  now()+starts,now()+ends,'organization',state,pg_temp.f('admin')
from (values
  ('past end','active',interval '-2 days',interval '-1 day'),
  ('at end','draft',interval '-1 day',interval '0 seconds'),
  ('scheduled','scheduled',interval '1 day',interval '2 days'),
  ('open draft','draft',interval '-1 day',interval '1 day'),
  ('paused','paused',interval '-1 day',interval '1 day')
) as examples(label,state,starts,ends);

set local role authenticated;
select pg_temp.actor('admin');
do $$
declare
  org uuid := pg_temp.f('org');
  campaigns jsonb := public.boss_review_sponsor(jsonb_build_object('action','list','org',org));
begin
  perform pg_temp.check('list keeps only editable campaigns', 'SPONSORS',
    jsonb_array_length(campaigns)=3
    and campaigns @> jsonb_build_array(
      jsonb_build_object('id',pg_temp.fid('campaign')),
      jsonb_build_object('id',pg_temp.f('open draft')),
      jsonb_build_object('id',pg_temp.f('scheduled'))
    ));
  perform pg_temp.check('future campaign accepts recognition', 'SPONSORS',
    public.boss_review_sponsor(jsonb_build_object('action','add','org',org,
      'campaign',pg_temp.f('scheduled'),'name','Synthetic sponsor','tier','silver')) ? 'id');
  perform pg_temp.denied('closed campaign stays read only',
    format('select public.boss_review_sponsor(%L::jsonb)',jsonb_build_object('action','add',
      'org',org,'campaign',pg_temp.f('at end'),'name','Synthetic sponsor','tier','silver')));
end $$;

reset role;
select count(*) passed_assertions from pg_temp.phase5a_assertions where category in ('SPONSORS','DENIAL');
rollback;
