# C-3 projector decisions and replay closure

BOSS is not live and is not processing funds.

## Per-row closing record

| Row | Item | Closing state | Evidence or diagnosis and closing action |
| --- | --- | --- | --- |
| C2 | Historical database replay / Historical DB replay | **DIAGNOSED-AND-OWNED** | **ENGINEER, C-3**. No original 754-assertion selection or equivalent manifest, runnable invocation, or synthetic fixture set was found in the retrievable record. Recover these inputs or assertion-level output sufficient to establish them, then run the exact suite once and classify any measured mismatches. C-3 cannot perform that replay in this round without a recorded selection and inputs. [Historical replay](#historical-database-replay) |
| C7 | Current full SQL replay / Current SQL replay | **DIAGNOSED-AND-OWNED** | **ENGINEER, C-3**. The approved inventory cleared the former Phase 3A projector stop. The full runner subsequently stopped at the Phase 7E membership ACL inventory. Establish a reconciliation that preserves the independently signed discovery and membership boundaries and leaves the existing ACL assertion effective, then run the unchanged-scope SQL replay once on the resulting source. The approved changes cover the projector and widget contracts, while a Phase 7E change that alters access or re-scopes the guard falls outside those terms. [Current replay](#current-sql-replay) |
| C8 | Projector approval | **CLOSED** | David approved the approval-lands path. Executed on `build/r13-3` at `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3` and verified in place on the closure base. The owning `bf234b315f3ae4facd36609342b7b7ebae9711ec` record quotes the 40/40 contract and 74/74 security file. [Updated projector decision](CLOSURE_PROJECTOR_DECISION.md) |
| C9 | Widget signatures and RPC wrappers / Approved calendar/Engage projection and wrappers | **CLOSED** | David approved the approval-lands path. Executed on `build/r13-3` at `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3` and verified in place on the closure base. The owning `bf234b315f3ae4facd36609342b7b7ebae9711ec` record quotes 40/40 for the approved signatures, wrappers and projection payload. [Updated widget decision](CLOSURE_WIDGET_SIGNATURES_DECISION.md) |
| C26 | Current SQL replay failure | **DIAGNOSED-AND-OWNED** | **ENGINEER, C-3**. The Phase 7E membership ACL predicate also selects two discovery helpers with separately signed authenticated execute grants. Determine a reconciliation for the exact predicate and the two catalog signatures that preserves the membership guard, the approved discovery wrappers and its four-role boundaries. Verify it once with C7 on the changed SQL source. The round's approved projector changes supply no basis to change those separate interfaces or grants. [Later Phase 7E stop](#later-phase-7e-stop) |

## Approval verification in place

The Round 13 tested merge `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3` took the approval-lands preparation from `build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10`. The closure base `7e0dc236041262ccb3efc295efcdd44708b3058a` carries that merge. GitHub advertises the alternative `build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383` outside the closure base's ancestry. [Round 13 owning execution record on `build/r13-3` at `bf234b315f3ae4facd36609342b7b7ebae9711ec`.][r13-approval]

```text
PASS: tested Round 13 execution is an ancestor of the closure base
PASS: approval-lands preparation is an ancestor of the closure base
PASS: denied-or-absent preparation is outside closure base ancestry
PASS: replay inputs match the tested Round 13 trees and files
PASS: both approval test files match the approved preparation blobs
```

The source inspection used `git merge-base --is-ancestor` and
`git diff --exit-code`. The replay comparison covered `supabase/`,
`.github/workflows/platform-validation.yml` and the generated contract files
under `apps/platform/src/lib/{partners,fundraising-allocation,money-board}/`.
The preparation comparison covered `phase3a_security.sql` and
`phase6b_public_projection_contract.sql`.

Round 13 ran the focused contract on a Git archive in a fresh private-socket PostgreSQL 17.11 cluster with container networking disabled. The recorded focused command was `bash supabase/tests/run-local.sh --test phase6b_public_projection_contract.sql`. It applied 139 migrations and exited 0. Its logged result follows. [Round 13 owning execution record.][r13-approval]

```text
Testing phase6b_public_projection_contract.sql
 passed_assertions
-------------------
                40
(1 row)

Focused SQL test passed: phase6b_public_projection_contract.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

## Current SQL replay

### Former Phase 3A stop

Round 12 classified the original stopped assertion as **REPLAY-HARNESS ARTIFACT**, with the cause “calendar-only projector inventory predates intentional Engage widget publication.” Its additional projector expectation was `{}` and its measured result was `{boss_calendar_public.engage_widget_public(uuid)}`. The security-definer helper projects explicitly published, unrevoked schedule, standings and registration widgets from `boss_private.engage_widgets` and the approved sources. The corresponding invoker wrapper lives in `public`. The synthetic SQL catalog evidence established that inventory. Hosted Data API exposure is a separate check. [Round 12 exact diagnostic record on `build/r12-3` at `084cdaae788219cfbe8014a24ec2d7ffb62bc22e`.][r12-sql]

The original source assertion at line 23 raised the error reported at line 29.

```sql
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='boss_calendar_public' AND p.proname<>'read_schedule') THEN RAISE EXCEPTION 'FAIL unexpected public projector';END IF;v_passed:=v_passed+1;
```

Round 13's default replay passed the repaired inventory and proceeded to the next file. This closes the former projector stop in C7. [Round 13 owning candidate replay on `build/r13-3` at `bf234b315f3ae4facd36609342b7b7ebae9711ec`.][r13-current]

```text
Testing phase3a_security.sql
 passed_assertions
-------------------
                74
(1 row)

Testing phase3b_acceptance.sql
```

### Later Phase 7E stop

The default runner applied 139 migrations and completed 136 of 176 selected files, reporting 20,111 passing assertions in the completed files. It exited 3 on the 137th file. The failed file emitted no passed-assertions count. The subsequent 39 files and checks were not run. This is the committed output from the exact tested Round 13 merge. [Round 13 owning candidate replay.][r13-current]

```text
Testing phase7e_inventory_performance.sql
 passed_assertions |                 suite
-------------------+----------------------------------------
                 9 | Phase 7E 6000-card bounded performance
(1 row)

Testing phase7e_membership_foundation.sql
psql:/workspace/supabase/tests/phase7e_membership_foundation.sql:12: ERROR:  FAIL Phase5A [ACL] only signed read/mutate private routines callable
```

The owning record classifies this as a **REPLAY-HARNESS ARTIFACT**. The ACL assertion expects an empty set of additional callable private membership routines. The wildcard in `LIKE 'discount_%'` also matches the plural discovery routines. The synthetic catalog had exactly the following two matching signatures, with authenticated execute only among the four tested roles and no added anonymous grant. These are the matching catalog rows from the owning run. [Round 13 owning catalog and signed migration citation.][r13-diagnosis]

```text
                                     signature                                     | definer | anon | authenticated | service_role | worker
-----------------------------------------------------------------------------------+---------+------+---------------+--------------+--------
 boss_private.discounts_save_location(uuid,uuid,double precision,double precision) | t       | f    | t             | f            | f
 boss_private.discounts_discover(text,uuid,text,double precision,double precision) | t       | f    | t             | f            | f
(2 rows)
```

The closure base verification found the Supabase tree, generated database contracts and workflow inputs unchanged from this tested source. The governing changed-input rule carries the owning result. C-3's closure records update evidence and approvals, with no fresh SQL replay on those identical inputs. C7 and C26 remain **DIAGNOSED-AND-OWNED** at the Phase 7E stop under the actions in the per-row table.

## Historical database replay

Round 13's owning status was **NOT RUN** and quoted the earlier closing finding.

> Suite selection remains the exact source gap. The original
> assertion selection or equivalent manifest, runnable invocation and synthetic
> fixture set remain absent from the retrievable inputs. No historical mismatch
> was measured or classified.

[R13-3 historical source audit on `build/r13-3` at `bf234b315f3ae4facd36609342b7b7ebae9711ec`.][r13-historical]

The local checkout did not resolve Round 3's abbreviated commit `6a64675e`.
GitHub advertised no `refs/heads/build/r3-*` or tags in the fresh ref
inventory. The closure base's `docs/` and `supabase/` matches for
`754.assertion`, `754/754` or `6a64675e` were evidence and carry records.
The matching historical replay, manifest and fixture filenames yielded no
original artifact. The local file inventory supplied only the current bundle.

The source trail behind the gap is the R12-3 source audit, the R11-3,
R10-3 and R9-3 SQL replay records, R8-5's historical gap record, R7-2's DB
replay verification, and R6-4's mismatch attribution. R13-3 also recorded
its GitHub Round 3 commit and ref lookups and the workflow artifact search.
Each identifies the suite selection, runnable invocation and synthetic
fixtures as the missing pieces. [R12-3 source audit][r12-historical] [R13-3 source trail and GitHub searches][r13-historical]

The 754 target remains historical. The documents and harnesses for current SQL coverage provide different selections. No historical mismatch is measured, so there is no DATA DEFECT, REPLAY-HARNESS ARTIFACT or GENUINE BEHAVIOR DIFFERENCE determination for C2. Recovering a suite identity list and runnable synthetic inputs is required to produce that evidence.

[r12-sql]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md
[r12-historical]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md#historical-754-assertion-db-replay
[r13-approval]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#approval-execution
[r13-current]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#candidate-sql-replay
[r13-diagnosis]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#new-stop-diagnosis
[r13-historical]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#historical-754-assertion-db-replay
