# Round 11 projector and SQL replay evidence

BOSS is not live and is not processing funds.

## Established Round 10 state

The [owning Round 10 record](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_SQL_REPLAY.md) on `build/r10-3` at `2ebe721ce997678967b9f053d1683cde578ab836` records the classification **REPLAY-HARNESS ARTIFACT — calendar-only projector inventory predates intentional Engage widget publication**. It gives the expected unexpected-function set as `{}` and the observed set as `{boss_calendar_public.engage_widget_public(uuid)}`. It ran the current SQL replay on the Round 10 base and recorded the stop at `phase3a_security.sql:29` after 12,882 passing assertions, a separate seven-assertion widget run, and the missing original selection, runner and fixtures for the historical DB replay. The exact prior decision package is [ROUND_10_PROJECTOR_DECISION.md](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_PROJECTOR_DECISION.md) on the same branch and commit. The [Round 11 package](ROUND_11_PROJECTOR_DECISION.md) supersedes it.

## Candidate replay

Candidate input was the locally archived and GitHub-verified `build/r11-1` head `773f621ddaf2454183cb405266134b39d31ef238`. The runner was the unchanged `bash supabase/tests/run-local.sh`. It used the CI-pinned PostgreSQL 17.11 image `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`, running with `--network none --read-only --user postgres --cap-drop ALL --security-opt no-new-privileges`, a read-only source archive and a fresh private Unix-socket PostgreSQL cluster. The harness initialized the database from its committed synthetic bootstrap and migrations. No hosted database or account was involved.

All 138 migrations applied. The first eight files emitted these `passed_assertions` values.

| Suite | Count |
| --- | ---: |
| `phase2a_authorization.sql` | 3,482 |
| `phase2a_live_verification.sql` | 3,393 |
| `phase2b_live_verification.sql` | 3,438 |
| `phase2b_operations.sql` | 1,943 |
| `phase3a_acceptance.sql` | 208 |
| `phase3a_family_hub.sql` | 12 |
| `phase3a_live_verification.sql` | 300 |
| `phase3a_recurrence.sql` | 106 |
| **Reported total before the stop** | **12,882** |

The runner stopped with exit 3 before the ninth file could emit its count. The later 166 SQL files and subsequent gates and concurrency checks were NOT RUN, BY DAVID DECISION PENDING, under the [projector decision](ROUND_11_PROJECTOR_DECISION.md). The full assertion denominator is UNESTABLISHED. Both preparation replays below identify a further observed failure. The candidate's closing output follows.

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

The focused run used `bash supabase/tests/run-local.sh --test phase6b_engage_widgets.sql` on the same archived candidate and exited 0.

```text
Testing phase6b_engage_widgets.sql
 passed_assertions
-------------------
                 7
(1 row)

Focused SQL test passed: phase6b_engage_widgets.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

## Exact projector diagnosis

The source assertion at [`phase3a_security.sql:23`](https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/supabase/tests/phase3a_security.sql#L23) executes in the block whose exception location is line 29. Its exact text is:

```sql
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='boss_calendar_public' AND p.proname<>'read_schedule') THEN RAISE EXCEPTION 'FAIL unexpected public projector';END IF;v_passed:=v_passed+1;
```

The assertion expects no signature in this schema other than the calendar `read_schedule` name. A separate focused catalog test on a scratch archive of the same candidate added one local, read-only diagnostic SQL file. It asserted the exact extra signature, then queried schema, security modes and privileges. The probe does not amend the candidate or its security assertions. The diagnostic predicate was:

```sql
select coalesce(array_agg(format('%I.%I(%s)', n.nspname,p.proname,
    pg_catalog.oidvectortypes(p.proargtypes)) order by p.proname),array[]::text[]) as unexpected_projectors
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='boss_calendar_public' and p.proname<>'read_schedule';
```

The run exited 0, with this catalog output:

```text
Testing phase3a_projector_catalog.sql
 passed_assertions
-------------------
                 1
(1 row)

               unexpected_projectors
---------------------------------------------------
 {boss_calendar_public.engage_widget_public(uuid)}
(1 row)

                    signature                    | definer | empty_path | anon | authenticated | service_role | PUBLIC
-------------------------------------------------+---------+------------+------+---------------+--------------+--------
 boss_calendar_public.engage_widget_public(uuid) | t       | t          | t    | t             | f            | f
 boss_calendar_public.read_schedule(jsonb)       | t       | t          | t    | t             | f            | f
 public.boss_calendar_public_read(jsonb)         | f       | t          | t    | t             | f            | f
 public.boss_engage_widget_public(uuid)          | f       | t          | t    | t             | f            | f
(4 rows)

Focused SQL test passed: phase3a_projector_catalog.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The extra signature is `boss_calendar_public.engage_widget_public(uuid)`, created by [`supabase/migrations/20261129131007_r2_5_website_widgets.sql` at `2512dc754e22d49a191d3f928549a9e8005c3c47`](https://github.com/eaglevisiondigital/theboss/blob/2512dc754e22d49a191d3f928549a9e8005c3c47/supabase/migrations/20261129131007_r2_5_website_widgets.sql#L82). It projects an explicitly published, unrevoked widget from `boss_private.engage_widgets` for an active organization. It selects the public calendar schedule, public-team standings or a limited registration offering, returning `origin`, `organization_id`, `kind`, `label` and the kind-specific `items`. The wrapper `public.boss_engage_widget_public(uuid)` calls it and is not in the schema matched by the failing assertion. The [projector decision](ROUND_11_PROJECTOR_DECISION.md) records each payload and its needed isolation. The fresh replay and catalog reproduce the prior harness-artifact classification. Hosted exposure awaits the designated synthetic environment.

## Historical 754-assertion database replay

**NOT RUN.** The original suite selection, invocation and fixtures were not recovered. The Round 3 baseline supplied for this round names 754 assertions without the suite list, invocation or input fixture. That baseline count remains the target.

| Source verified or searched | Result |
| --- | --- |
| [R10-3 owning replay record](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_SQL_REPLAY.md#historical-754-assertion-database-replay), `build/r10-3` at `2ebe721c` | Historical replay stopped at missing exact selection. No runner or fixture referenced by name. |
| [R9-3 replay record](https://github.com/eaglevisiondigital/theboss/blob/5b674a5641f5a7769f57abeb8cd025c231702f4e/docs/ROUND_9_SQL_REPLAY.md#historical-754-assertion-database-replay), `build/r9-3` at `5b674a56` | Trace through R7-2 and R6-4 found no original manifest, runner, fixture or assertion-level result. |
| [R8-5 historical gap row](https://github.com/eaglevisiondigital/theboss/blob/dd2fa18e5ba3442b7f6ab0a182076d6000b813fe/docs/ROUND_8_HISTORICAL_GAPS.md), `build/r8-5` at `dd2fa18e` | Distinguishes the historical missing suite from the current projector inventory run. |
| [R7-2 source audit](https://github.com/eaglevisiondigital/theboss/blob/9cb58b67d548f07d91931e0a798dba1dbd59ce9b/docs/ROUND_7_DB_REPLAY.md#source-audit), `build/r7-2-db-replay` at `9cb58b67d` | No original selection or mismatch. The cited 753 is an app count. |
| [R6-4 gate record](https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md#r5-1-reported-replay-mismatch), `build/r6-4-cumulative-candidate` at `aa1e4d94` | The cited R5-1 evidence yields 753 app tests and separate 143/35 SQL totals. No 753/754 historical SQL result. |
| [R5-1 reconstruction](https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md), `build/r5-1-base-reconstruction` at `1a713356` | Reports the three separate app and targeted SQL values. No historical replay input or per-assertion output. |
| Fetched repository history and candidate test inventory | The 754 count search through Round records and the SQL test tree returned source-gap records, without a named historical file or procedure. There was no Round 3 branch ref, and the current harness and fixtures belong to separate, present-day suites. No matching local task attachment or archived historical replay was available. |
| GitHub commit, workflow and PR refs | The Round 3 candidate lookup yielded HTTP 422. Its commit workflow query returned no runs under the queried PR event and the repository artifact API returned HTTP 403. The advertised PR heads and merge refs did not resolve the exact historical head. The original Round 3 head is not an execution prerequisite for this round. |

The engineer owns replay once the original 754-assertion selection with suite identities, invocation and synthetic fixtures are supplied. Original per-assertion output including each file identity and expected and actual result would help recover the selection and identify any measured mismatch. No historical mismatch identity or cause can be classified from the current projector stop.

## Preparation evidence

The preparation branches await David's decision. Neither belongs in the candidate.

| Preparation | GitHub head and run record | Full replay | Focused or app evidence |
| --- | --- | --- | --- |
| `build/r11-3-approval-lands` | [`042308b9b98a87955ce5cac63c171dee57c87c10`](https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md) | 138 migrations, 12,882 reported passes, then `phase3a_security.sql:81` failed the preserved check for 11 missing foreign key indexes. | 40 synthetic projection-contract assertions completed. |
| `build/r11-3-approval-denied-or-absent` | [`05c297aef5693a8cc41da894711adc50753de383`](https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md) | 139 migrations, 12,886 reported passes, then the same missing-index check failed at `phase3a_security.sql:29`. | Four withdrawal assertions completed within the full run. Typecheck, lint and build passed on this preparation's app tree. The app runner reported 753 passed, 0 failed, 0 skipped and a direct embed route check returned 404 without a backend call. |

The 11 missing indexes are a separate engineer-owned finding after the projector check. The preparation records quote all names. Resolving the projector decision alone will leave that replay stop in place. Repair the named index coverage and run the approved SQL replay through its closing gates once the applicable preparation is authorized.
