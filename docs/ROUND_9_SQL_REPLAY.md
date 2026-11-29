# Round 9 database replay

**Current SQL replay FAIL. Historical 754-assertion DB replay NOT RUN.** BOSS is not live and is not processing funds.

## Round 8 opening evidence

GitHub advertised the owning [R8-5 historical gap record](https://github.com/eaglevisiondigital/theboss/blob/dd2fa18e5ba3442b7f6ab0a182076d6000b813fe/docs/ROUND_8_HISTORICAL_GAPS.md) on `build/r8-5` at `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe`, and the [R8-6 gate record](https://github.com/eaglevisiondigital/theboss/blob/8c8305e76728dd925a45df4a5e6b208384a757fe/docs/ROUND_8_FINAL_GATE.md) on `build/r8-6` at `8c8305e76728dd925a45df4a5e6b208384a757fe`. They identify the current full CI SQL/RLS run as `bash supabase/tests/run-local.sh` and report 12,882 successful assertions in its first eight SQL suites. The ninth suite rejected a nonempty inventory of `boss_calendar_public` functions other than `read_schedule`. R8-5 quotes the focused R7-2 result:

```text
FAIL unexpected public projector: expected {}, actual {boss_calendar_public.engage_widget_public(uuid)}
```

The default runner bootstraps the database, applies migrations in path order, runs the contract probes, then selects 175 SQL files in phase order from 2A through 8B1, followed by grouped Money Board, global fundraising, Decision #67 and signed-session suites. Later gates and concurrency scenarios are separate steps after the SQL file loop. The runner stops at the first error. The closing Round 8 record supplies no full assertion total for this runner.

## Current SQL replay on R9-1

I ran the unmodified full runner from the R9-1 candidate `c7222154af2c62d00caaac4eaab2af39dc3e7f4f`, in the CI-pinned PostgreSQL 17.11 container at `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`. The container ran as an unprivileged user, with network disabled, a read-only source snapshot and a disposable local database using synthetic fixtures. An initial snapshot lacked the app type contracts required by the runner and stopped at the first type probe. The completed attempt included `apps/platform` and passed the type probes after applying all 138 migrations.

| Execution order | SQL suite | Runner-reported passes |
| --- | --- | ---: |
| 1 | `phase2a_authorization.sql` | 3,482 |
| 2 | `phase2a_live_verification.sql` | 3,393 |
| 3 | `phase2b_live_verification.sql` | 3,438 |
| 4 | `phase2b_operations.sql` | 1,943 |
| 5 | `phase3a_acceptance.sql` | 208 |
| 6 | `phase3a_family_hub.sql` | 12 |
| 7 | `phase3a_live_verification.sql` | 300 |
| 8 | `phase3a_recurrence.sql` | 106 |
| 9 | `phase3a_security.sql` | FAIL at the inventory assertion. The SQL block aborted before emitting its pass count. |

The full run exited 3. There were eight completed suites, 12,882 reported passes and one observed failed assertion. The remaining 166 SQL files and subsequent gate and concurrency checks were **NOT RUN**. Total assertions across the full runner are unreported. Closing output:

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

## Cause and named gate exception

**REPLAY-HARNESS ARTIFACT — calendar-only projector inventory predates intentional Engage widget publication.** The exact predicate in [`phase3a_security.sql`](../supabase/tests/phase3a_security.sql) accepts only `read_schedule` in the projection schema. The Round 2 Handoff 5 source at [`d7f8f22`](https://github.com/eaglevisiondigital/theboss/commit/d7f8f22a4b58bfdd90d253a268c9e9e0b306afef), carried to the candidate via [`2512dc7`](https://github.com/eaglevisiondigital/theboss/commit/2512dc754e22d49a191d3f928549a9e8005c3c47), and the [candidate migration](../supabase/migrations/20261129131007_r2_5_website_widgets.sql) expressly define and grant the added widget projector. The [widget acceptance suite](../supabase/tests/phase6b_engage_widgets.sql) specifies intentional anonymous publication of selected schedule, standings and registration fields with separate isolation and revocation checks.

A separate read-only system-catalog query on the same migrated candidate confirmed the extra function. It checked role grants without invoking either projector or reading application data:

```text
unexpected_projector_inventory
{boss_calendar_public.engage_widget_public(uuid)}
(1 row)
grantee|projector_schema_usage|projector_execute|public_rpc_execute|private_schema_usage
anon|t|t|t|f
authenticated|t|t|t|t
(2 rows)
Ephemeral PostgreSQL cluster removed.
```

The repository's unchanged `bash supabase/tests/run-local.sh --test phase6b_engage_widgets.sql` exited 0 on the same candidate and pinned image. It covered selection of public schedule events, public standings and the restricted registration projection, anonymous private-schema denial, hiding standings with a private participant, cross-organization revocation denial and revocation taking effect:

```text
Testing phase6b_engage_widgets.sql
 passed_assertions
-------------------
                 7
(1 row)

Focused SQL test passed: phase6b_engage_widgets.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

**David step for the current replay.** Confirm the approved exact projector inventory and required coverage, including whether the intentionally implemented anonymous widget projection is authorized for this schema, and authorize the corresponding security-suite or schema change. The owning records require this ruling. Updating the calendar-only assertion now would change the scope of an exact security inventory. The current SQL and assertion are unchanged. After the ruling and corrective change, rerun the entire CI SQL/RLS runner through its last gate. The seven focused widget assertions are separate evidence and do not change the full replay verdict.

## Historical DB replay

**NOT RUN, blocked at suite selection.** GitHub advertised [R7-2](https://github.com/eaglevisiondigital/theboss/blob/9cb58b67d548f07d91931e0a798dba1dbd59ce9b/docs/ROUND_7_DB_REPLAY.md) on `build/r7-2-db-replay` at `9cb58b67d548f07d91931e0a798dba1dbd59ce9b`. It traces the supposed 753/754 mismatch through [R6-4](https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md) to [R5-1](https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md). R5-1 reports 753 **app** passes, 143 targeted PostgreSQL and 35 supplemental assertions. The source chain yields no historical database replay selection, original 754-assertion manifest, runner or fixture, or original per-assertion output. The current candidate's tests and migrations compare equal to R6-4 and R8-6 in Git, so there is no additional SQL selection material from this lineage. The current projector failure is attributable only to the current CI runner.

The exact remainder is to obtain the original replay manifest, runner, and fixtures to execute the 754 selected assertions. Original assertion-level results with suite identities and expected/actual values could identify a historical mismatch and help reconstruct the original invocation. With the inputs absent, no historical failing assertion, expected/actual pair, or defect classification is established.
