# Round 10 SQL and historical database replay

BOSS is not live and is not processing funds.

## Round 9 evidence

GitHub advertised `build/r9-3` at `5b674a5641f5a7769f57abeb8cd025c231702f4e`. Its [owning replay record](https://github.com/eaglevisiondigital/theboss/blob/5b674a5641f5a7769f57abeb8cd025c231702f4e/docs/ROUND_9_SQL_REPLAY.md) classified the current SQL failure **REPLAY-HARNESS ARTIFACT — calendar-only projector inventory predates intentional Engage widget publication**. The line 23 predicate in `phase3a_security.sql` expects no functions other than `read_schedule` in `boss_calendar_public`. Its catalog observation reported `{}` expected and `{boss_calendar_public.engage_widget_public(uuid)}` observed. The source for the additional projector and grants is the widget migration carried in `2512dc754e22d49a191d3f928549a9e8005c3c47`. Round 9 reported 12,882 passes across eight SQL files, stopped at the ninth file, and quoted seven passes in a separate focused widget check.

GitHub also advertised the historical evidence chain at `build/r8-5` `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe`, `build/r7-2-db-replay` `9cb58b67d548f07d91931e0a798dba1dbd59ce9b`, `build/r6-4-cumulative-candidate` `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` and `build/r5-1-base-reconstruction` `1a713356bc51b1f3dfbb3f8b55682270cf1f846c`. The [R7-2 owning record](https://github.com/eaglevisiondigital/theboss/blob/9cb58b67d548f07d91931e0a798dba1dbd59ce9b/docs/ROUND_7_DB_REPLAY.md) traces the purported historical DB discrepancy to the Round 5 app test count. The original historical DB assertion inputs and any measured historical mismatch are a supply gap.

## Fresh current SQL replay

R10-3 ran the unmodified `bash supabase/tests/run-local.sh` on an archived copy of the GitHub-verified R10-1 candidate `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`, using the CI-pinned PostgreSQL 17.11 image `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`. The container ran unprivileged with no network, a read-only source mount, and disposable PostgreSQL initialized by the synthetic local harness. The archive contained both `supabase` and `apps/platform` for the type-contract probes. Two container setup attempts stopped before tests due to archived file permissions and an unmapped numeric user. Giving the read-only archive traversal permissions and using the image's named postgres user resolved these environment errors without changing repository files.

The run applied all 138 migrations and emitted these eight `passed_assertions` counts:

| SQL file in execution order | Runner output |
| --- | ---: |
| `phase2a_authorization.sql` | `3482` |
| `phase2a_live_verification.sql` | `3393` |
| `phase2b_live_verification.sql` | `3438` |
| `phase2b_operations.sql` | `1943` |
| `phase3a_acceptance.sql` | `208` |
| `phase3a_family_hub.sql` | `12` |
| `phase3a_live_verification.sql` | `300` |
| `phase3a_recurrence.sql` | `106` |

The run exited 3 with 12,882 reported passes and one observed failure before the ninth file could emit a count. Closing output:

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

The general invocation correctly stops on its first SQL error. The remaining 166 SQL files and subsequent gates and concurrency checks were **NOT RUN, BY DAVID DECISION PENDING**, under the [projector decision](ROUND_10_PROJECTOR_DECISION.md). The full assertion denominator remains **UNESTABLISHED**. The 12,882 count describes only pre-decision diagnosis.

The same pinned isolated harness ran `bash supabase/tests/run-local.sh --test phase6b_engage_widgets.sql` separately on the same candidate and exited 0:

```text
Testing phase6b_engage_widgets.sql
 passed_assertions
-------------------
                 7
(1 row)

Focused SQL test passed: phase6b_engage_widgets.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The focused seven checks are distinct from the uncompleted full run. The Round 9 comparison through R10-1 exhibited no changes in `supabase` or `apps/platform/src/lib/supabase`, and R10-3 changes only these records. There is no independent runner defect established by the completed attempts. The current CI runner is ready to invoke in one pass after the approved test or schema update; success through all later suites still requires that run. The focused evidence does not establish the full tenant/field matrix set out in the decision package.

## Historical 754-assertion database replay

**NOT RUN — source gap at suite selection.** The replay manifest or equivalent exact suite selection, runnable original harness, and required fixtures have not been recovered from the verified evidence chain or R10-1 tree. No replay final count, failing assertion, expected/actual pair, or historical defect classification is established. Original assertion-level output with suite identities could identify a claimed mismatch and help recover the invocation. A newly selected set of 754 assertions would not establish continuity.

Remainder owner is the engineer once the original source material is supplied. The exact next execution is the original 754 selected assertions against a disposable clone using only its required synthetic fixtures, recording the final count and each actual mismatch by name, expected/actual and classification. Approval of the projector inventory alone cannot restore the missing replay inputs.
