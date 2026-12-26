#!/usr/bin/env bash
# Manual, synthetic generation test. No connection string or existing database.
set -euo pipefail
umask 077
[[ $# == 0 && $(id -u) != 0 ]] || { echo 'Run as an unprivileged user without arguments.' >&2; exit 1; }
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
bin=${PG_BINDIR:-$(pg_config --bindir)}
[[ $("$bin/postgres" --version) == *'PostgreSQL) 17.'* && -x $bin/pgbench ]] ||
  { echo 'Set PG_BINDIR to a PostgreSQL 17 bin directory including pgbench.' >&2; exit 1; }

# Ignore inherited connection targets. Only this OS user can reach the socket.
unset PGHOSTADDR PGSERVICE PGSERVICEFILE PGOPTIONS PGPASSWORD
work=$(mktemp -d /tmp/boss-intake.XXXXXX)
export PGHOST="$work" PGPORT=5432 PGDATABASE=postgres PGUSER=postgres PGPASSFILE="$work/no-password" LC_ALL=C
cleanup() {
  if [[ -s "$work/data/postmaster.pid" ]]; then
    "$bin/pg_ctl" -D "$work/data" -m fast -w stop >/dev/null ||
      { echo "Shutdown failed. Preserved $work" >&2; exit 1; }
  fi
  rm -rf -- "$work"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
"$bin/initdb" -D "$work/data" -U boss_test_admin --encoding UTF8 --no-locale \
  --auth-local trust --auth-host reject -c shared_memory_type=mmap -c dynamic_shared_memory_type=mmap >/dev/null
"$bin/pg_ctl" -D "$work/data" -l "$work/server.log" -w start \
  -o "-c listen_addresses='' -c unix_socket_directories='$work' -c unix_socket_permissions=0700 -c jit=off" >/dev/null
sql=("$bin/psql" -Xqw -v ON_ERROR_STOP=1)
"${sql[@]}" -U boss_test_admin -f local-bootstrap.sql
for migration in ../migrations/*.sql; do
  "${sql[@]}" -1 -f "$migration"
done
"${sql[@]}" -f preview/verify-round10-access-fixture.sql
"${sql[@]}" <<'SQL'
begin;
set local boss.preview_environment = 'round10-throwaway';
\i preview/intake-coordinator.sql
insert into auth.sessions(id, user_id)
  select md5('intake-load-session')::uuid, id from auth.users where email = 'org-a@r10-preview.example.invalid';
commit;
select version(), clock_timestamp() at time zone 'UTC' as start_utc;
SQL

# Same synthetic session in all transactions. Only a fresh request creates a new set.
claims=$("${sql[@]}" -Atc "select jsonb_build_object('role','authenticated','is_anonymous',false,
  'sub',md5('local-preview-auth:org-a')::uuid,'session_id',md5('intake-load-session')::uuid)")
cat > "$work/generate.sql" <<SQL
begin;
set local role authenticated;
set local request.jwt.claims = '$claims';
select public.boss_intake_mutate(jsonb_build_object(
  'action','create','organization_id',md5('r10-signed-preview:org-A')::uuid,'request_id',gen_random_uuid(),
  'intake',jsonb_build_object(
    'orgType','school_team','name','Synthetic team ' || gen_random_uuid()::text,
    'why','Uniforms for next season','goal',3000,'purpose','designated','endsOn',current_date+30,
    'photo',null,'youtube',array['https://www.youtube.com/watch?v=abcdefghijk'],
    'roster',array(select 'Player ' || n from generate_series(1,24) n),
    'support',array[10,25,50,100],'board',jsonb_build_object('enabled',true,'count',30,'step',5))));
commit;
SQL
TIMEFORMAT='pgbench wall time %3R s'
time "$bin/pgbench" -n -c 20 -j 4 -t 50 --max-tries=1 -f "$work/generate.sql" -l --log-prefix="$work/latency"
# The third field is elapsed microseconds or a failure marker. Use nearest ranks.
sort -nk3,3 "$work"/latency.* | awk '
  $3 !~ /^[0-9]+$/ { failed++ }
  { ms[NR]=$3/1000 }
  END {
    if (failed || NR != 1000) { print "Unexpected transaction log", NR, failed+0; exit 1 }
    printf "Latency (ms) p50 %.3f, p95 %.3f, p99 %.3f, max %.3f\n", ms[500],ms[950],ms[990],ms[1000]
  }'

# Read every URL's projection through the app's SQL functions. No table grants
# on actual business data. Temporary copies supply only expected test values.
"${sql[@]}" -v claims="$claims" <<'SQL'
begin;
create temp table checks (label text, expected int, seen int not null check (seen = expected));
create temp table roster as
  select set_id, ordinal, jsonb_build_object('id', id, 'name', display_name) as participant
  from boss_private.intake_pages;
create temp table teams as
  select set_id, jsonb_agg(participant order by ordinal) as participants from roster group by set_id;
grant select on roster, teams to anon, authenticated;
grant select, insert on checks to anon, authenticated;
insert into checks values
  ('distinct active school teams', 1000, (select count(distinct intake->>'name') from boss_private.intake_sets
    where status = 'active' and intake->>'orgType' = 'school_team' and not personal_cash)),
  ('rosters of 24', 1000, (select count(*) from teams where jsonb_array_length(participants) = 24)),
  ('participant rows', 24000, (select count(*) from roster)),
  ('receipts', 1000, (select count(*) from boss_private.intake_receipts)),
  ('creation audits', 1000, (select count(*) from public.audit_events where action = 'intake.create')),
  ('payment intents', 0, (select count(*) from public.fundraising_intents))
returning *;
set local role anon;
\timing on
insert into checks select 'team projections', 1000, count(*) from teams
  where public.boss_intake_public(set_id)->'participants' = participants returning *;
insert into checks select 'participant projections', 24000, count(*) from roster
  where public.boss_intake_public(set_id, (participant->>'id')::uuid)->'participants'
    = jsonb_build_array(participant) returning *;
\timing off
set local role authenticated;
set local request.jwt.claims = :'claims';
\timing on
insert into checks select 'coordinator list', 1000, count(distinct set_id)
  from jsonb_array_elements(public.boss_intake_read()->'sets') item
  join teams on teams.set_id = (item->>'id')::uuid
  where item->>'participantCount' = '24' and item->>'status' = 'active' returning *;
rollback;
SQL
