# Round 13 projector, SQL replay and historical DB replay

BOSS is not live and is not processing funds.

## Round 12 evidence

The owning [R12-3 replay record](https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md)
is on `build/r12-3` at `084cdaae788219cfbe8014a24ec2d7ffb62bc22e`.
It carries this diagnosis from R11-3.

> R11-3 classified the candidate stop as **REPLAY-HARNESS ARTIFACT** and
> recorded the cause as “calendar-only projector inventory predates intentional
> Engage widget publication.” The exact catalog expectation was `{}` and the
> observed set was `{boss_calendar_public.engage_widget_public(uuid)}`. Its
> synthetic catalog confirmed the helper was a security definer with an empty
> search path and role-specific execute, and showed the Engage RPC wrapper in the
> separate `public` schema. The helper projects explicitly published, unrevoked
> schedule, standings and registration widgets for active organizations from
> `boss_private.engage_widgets` and the limited source relations listed in the
> decision package. The stop does not establish hosted Data API exposure.

Its exact historical assertion at source line 23 ran in the block whose
exception location was line 29.

```sql
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='boss_calendar_public' AND p.proname<>'read_schedule') THEN RAISE EXCEPTION 'FAIL unexpected public projector';END IF;v_passed:=v_passed+1;
```

The owning R12-3 record quotes this fresh catalog result after the foreign-key
index migration. Its underlying [R11-3 catalog record](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md#exact-projector-diagnosis)
also records both helper and wrapper catalogs and privileges.

```text
Testing phase3a_projector_index_catalog.sql
psql:/workspace/supabase/tests/phase3a_projector_index_catalog.sql:16: NOTICE:  unexpected_projectors: {boss_calendar_public.engage_widget_public(uuid)}
 passed_assertions
-------------------
                 1
(1 row)

 relation | constraint_name | column_name
----------+-----------------+-------------
(0 rows)

Focused SQL test passed: phase3a_projector_index_catalog.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

Round 12's default replay applied 139 migrations and reported 12,882 passing
assertions from eight SQL files. The runner exited 3 at the ninth file,
`phase3a_security.sql`, before that file reported a count. Its selection was
175 files, with 166 subsequent files unrun. The aggregate assertion denominator
was unestablished. These are its closing lines.

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

R12-3 identified 11 missing foreign-key indexes in both historical preparation
runs and applied the independent migration
`20261130032100_round12_foreign_key_indexes.sql` on its own candidate.
Scratch overlays on that source gave 74/74 for the approval-lands security
suite and 45/45 for the denied-or-absent security suite. [R12-3 source and full quoted output](https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md#foreign-key-index-finding-closed)

## Preparations and historical decision wording

GitHub advertises both source refs at the same exact heads that R12-3 verified.

| Preparation | Verified head and change set | Carried owning evidence |
| --- | --- | --- |
| Approval lands | `build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10`. Two exact projector signatures, role grants, definer and invoker modes, search paths, source RLS and synthetic projection-contract tests. | `phase6b_public_projection_contract.sql` 40/40, exit 0. Full replay stopped at `phase3a_security.sql:81` on 11 missing indexes after 138 migrations and 12,882 reported passes. [Owning record](https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md) |
| Approval denied or absent | `build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383`. Withdraw the Engage helper and RPC, render the unavailable response, stop widget publication, preserve revocation and the calendar projection. | Withdrawal checks 4/4 within the full replay. The unchanged security suite stopped on the 11 indexes after 139 migrations and 12,886 reported passes. App verification reported 753 passing tests and the unavailable-route check. [Owning record](https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md) |

The [standing projector package](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md)
on `build/r11-3` at `5ee569af619997aaca9d3a44ca4fa76d3e245595` met the
complete form in the owning R12-3 review. The following is the historical
decision wording as issued. David decided the approval-lands path.

> Approve the calendar schedule and Engage widget signatures and their two RPC wrappers as the exact public projection inventory at the coverage specified below, including anonymous publication of the listed registration discovery fields, so `build/r11-3-approval-lands` can apply the exact inventory and coverage assertions, or withhold approval and use `build/r11-3-approval-denied-or-absent` to withdraw the Engage helper and RPC, disable all three website embed kinds, and retain the existing calendar schedule projection.

The separate [widget signatures and RPC wrappers package](https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_WIDGET_SIGNATURES_DECISION.md)
on `build/r12-3` at `084cdaae788219cfbe8014a24ec2d7ffb62bc22e` maps the
same four signatures to the two prepared outcomes. The following is its
historical decision wording as issued. David decided the approval-lands path.

> Approve the Engage widget helper and RPC wrapper alongside the calendar schedule helper and RPC wrapper, with the payload limits and anonymous registration discovery fields specified in the Round 11 projector package, or withhold approval to withdraw the Engage helper and RPC wrapper and disable the schedule, standings and registration website embeds while retaining the calendar schedule projection.

## Approval execution

R13-1 established **GIVEN BUT NOT EXECUTED** in Round 12 for each approval,
with both prepared heads outside the Round 12 candidate.
[R13-1 establishment at `786bbd98afabbe928364fe6d1520294a2549fec6`](https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_R12_ESTABLISHMENT.md#four-round-12-execution-states)

Both decisions were approved on 2026-11-29 at 20:44 CST. The exact
approval-lands source `042308b9b98a87955ce5cac63c171dee57c87c10` was merged
into `build/r13-3` from the verified R13-1 base
`786bbd98afabbe928364fe6d1520294a2549fec6`. The merge completed without
conflicts at `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3`. Its two changed
SQL test files match the prepared blobs. The merge touches two verification
suites and the owning preparation record. The existing calendar and widget
functions and wrappers retain their application and migration definitions.

The application source and workflow inputs match the
[R13-1 build record at `786bbd98afabbe928364fe6d1520294a2549fec6`](https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_BUILD_RECORD.md).
The separate approval-denied-or-absent branch still stands at
`05c297aef5693a8cc41da894711adc50753de383` as the unexecuted alternative.
Its head is outside R13-3 ancestry. The unchanged Round 12 base application
and database inputs support carrying its owning verification by reference.

The focused command `bash supabase/tests/run-local.sh --test
phase6b_public_projection_contract.sql` ran on the merged source in a fresh
private-socket PostgreSQL 17.11 cluster. The test used a read-only Git
archive, an unprivileged PostgreSQL user, disabled container networking and the
workflow image at digest
`sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`.
It applied 139 migrations and exited 0. Both approvals are **EXECUTED IN
ROUND 13** at the merge head above, with 40/40 projection-contract assertions
passing.

```text
Testing phase6b_public_projection_contract.sql
 passed_assertions
-------------------
                40
(1 row)

Focused SQL test passed: phase6b_public_projection_contract.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The current decision records are [projector inventory](ROUND_13_PROJECTOR_DECISION.md)
and [widget signatures and RPC wrappers](ROUND_13_WIDGET_SIGNATURES_DECISION.md).

## Candidate SQL replay

The unchanged default command, `bash supabase/tests/run-local.sh`, ran on
`ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3` with the same pinned image,
read-only archive and fresh private cluster. All 139 migrations applied.
The suite that failed in Round 12 reached this result and the runner
continued to the next test file.

```text
Testing phase3a_security.sql
 passed_assertions
-------------------
                74
(1 row)

Testing phase3b_acceptance.sql
```

The default runner then completed 136 of its 176 selected SQL suites. Summing
the first numeric `passed_assertions` row emitted by each completed file
gives **20,111 passing assertions** before the stop. The default run also
reported 40 assertions in `phase6b_public_projection_contract.sql`.
It exited 3 in the 137th suite. The stopped file emitted no summary, and
the remaining 39 files and subsequent checks were not run.

```text
Testing phase7e_inventory_performance.sql
 passed_assertions |                 suite
-------------------+----------------------------------------
                 9 | Phase 7E 6000-card bounded performance
(1 row)

Testing phase7e_membership_foundation.sql
psql:/workspace/supabase/tests/phase7e_membership_foundation.sql:12: ERROR:  FAIL Phase5A [ACL] only signed read/mutate private routines callable
```

### New stop diagnosis

**REPLAY-HARNESS ARTIFACT.** The [Phase 7E ACL predicate at line 12](https://github.com/eaglevisiondigital/theboss/blob/ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3/supabase/tests/phase7e_membership_foundation.sql#L12)
expects an empty set of additional `boss_private` routines callable by
`anon`, `authenticated`, `service_role` or `boss_payment_worker`. Its
`LIKE 'discount_%'` treats the underscore as a wildcard. It selects
the newer plural `discounts_` names in addition to the singular Phase 7E
membership names.

The [newer Discounts discovery migration in `3130aaf8e18644ba5f526162f1a1a9193feb13d9`](https://github.com/eaglevisiondigital/theboss/blob/3130aaf8e18644ba5f526162f1a1a9193feb13d9/supabase/migrations/20261129142243_bucks_discounts_discovery.sql#L103-L125)
explicitly grants `authenticated` execute on two separately signed private
discovery functions used by their public security-invoker wrappers. The
location writer checks live authentication and merchant/location authority.
The discovery reader checks live authentication and a current actor. The
[Phase 7E assertion originated earlier at `3483c85c694f9304f8ec0e9119c2b03a5b7d77af`](https://github.com/eaglevisiondigital/theboss/blob/3483c85c694f9304f8ec0e9119c2b03a5b7d77af/supabase/tests/phase7e_membership_foundation.sql#L12).

A separate read-only synthetic catalog probe used the exact failure predicate
on a scratch archive. Its first invocation stopped on the probe's own
`ORDER BY` alias expression. The corrected scratch probe sorted the output
column directly, ran all 139 migrations and exited 0 with exactly these
matching signatures. The committed assertion and candidate were unchanged.

```text
Testing phase7e_membership_acl_catalog.sql
 passed_assertions
-------------------
                 1
(1 row)

                                     signature                                     | definer | anon | authenticated | service_role | worker
-----------------------------------------------------------------------------------+---------+------+---------------+--------------+--------
 boss_private.discounts_save_location(uuid,uuid,double precision,double precision) | t       | f    | t             | f            | f
 boss_private.discounts_discover(text,uuid,text,double precision,double precision) | t       | f    | t             | f            | f
(2 rows)

Focused SQL test passed: phase7e_membership_acl_catalog.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

**OPEN, ENGINEER.** The full replay still fails. Closing this stop requires a
documented reconciliation of the Phase 7E membership isolation contract and
the later signed discovery contract. The existing guard must keep checking
unexpected callable membership routines, and the existing discovery
wrappers must preserve the approved authenticated behavior and role
restrictions. The standing terms prohibit narrowing the assertion to clear
the gate, and the two approved projector changes supply no authority to
change these separate discovery interfaces or grants. No assertion, grant,
routine name or wrapper was changed to clear this stop.

## Historical 754-assertion DB replay

**NOT RUN.** The Round 12 owning record's finding stands.

> Suite selection remains the exact source gap. The original
> assertion selection or equivalent manifest, runnable invocation and synthetic
> fixture set remain absent from the retrievable inputs. No historical mismatch
> was measured or classified.

| Source checked | Result |
| --- | --- |
| [R12-3 at `084cdaae`](https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md#historical-754-assertion-db-replay), [R11-3 at `5ee569af`](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md#historical-754-assertion-database-replay), [R10-3 at `2ebe721c`](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_SQL_REPLAY.md#historical-754-assertion-database-replay) and [R9-3 at `5b674a56`](https://github.com/eaglevisiondigital/theboss/blob/5b674a5641f5a7769f57abeb8cd025c231702f4e/docs/ROUND_9_SQL_REPLAY.md) | The linked owning source audits name the same missing selection, invocation and fixtures. None identifies an original artifact. |
| [R8-5 at `dd2fa18e`](https://github.com/eaglevisiondigital/theboss/blob/dd2fa18e5ba3442b7f6ab0a182076d6000b813fe/docs/ROUND_8_HISTORICAL_GAPS.md), [R7-2 at `9cb58b67`](https://github.com/eaglevisiondigital/theboss/blob/9cb58b67d548f07d91931e0a798dba1dbd59ce9b/docs/ROUND_7_DB_REPLAY.md#source-audit) and [R6-4 at `aa1e4d94`](https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md#r5-1-reported-replay-mismatch) | The adjacent 753 count comes from the app run. The 143 and 35 SQL totals have separate recorded selections. No original 754-case database manifest or assertion output was identified. |
| GitHub advertised `build/r3-*` heads, tags and PR refs, and direct commit lookup for `6a64675e` | No matching ref was advertised. GitHub returned HTTP 422, “No commit found for SHA: 6a64675e.” The Round 3 count remains usable as the historical comparison target. |
| GitHub PR-triggered workflow history for `6a64675e` and the named Round 12 task identifier `6b0cea3a`, and workflow run `38303467494` artifacts | Zero matching PR workflow runs for either identifier. The latest platform validation run checked advertised zero artifacts. |
| `docs/` and `supabase/` at `build/r12-6` `c4dabf65a2d00c369108c2d422bce9c85c655153`, and the attached bundle | Searches for 754 in replay or assertion context, fixture and manifest filenames, and the Round 3 SHA returned historical carry records and current suite inputs. The attachment supplies the target count. |

The missing inputs are the exact historical assertion selection or equivalent
manifest, runnable invocation and synthetic fixture set. An original
assertion-level record with suite identities, inputs and expected and actual
results could help establish those inputs. The engineer owns execution after
the historical inputs are supplied. There is no measured historical mismatch
to classify. The baseline stays 754.
