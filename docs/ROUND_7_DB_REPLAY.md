# Round 7 DB replay verification

**Historical replay NOT RUN. R7-2 acceptance unmet.** BOSS is not live and is not processing funds.

## Source audit

GitHub advertised `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` as the head of `build/r6-4-cumulative-candidate`. The [R6-4 gate record](ROUND_6_CUMULATIVE_GATE.md#r5-1-reported-replay-mismatch) traces the reported database mismatch to a missing source. The [R5-1 source record](https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md) lists 753 passing application tests, 143 targeted PostgreSQL assertions and 35 supplemental Decision #67 assertions. It supplies neither a 754-assertion database suite definition nor an assertion-level result. Searching the retrieved build-branch records for the replay attribution found the mentions in the R6-4 gate and R6-5 closing records. Both identify the same missing source.

Execution of the historical replay is blocked at suite selection. The required input is the original 754-assertion manifest plus its runner and fixture, or the original per-assertion output with suite/file identity and expected and actual values. With no original assertion set, bisection of the current repository harness cannot isolate the historical mismatch. No historical assertion identity, expected or actual value, or cause classification was established. This handoff does not qualify as a named gate exception.

## Current repository replay

The current CI SQL/RLS runner was executed on the verified Round 6 base, using the repository bootstrap and PostgreSQL 17.11 at the CI-pinned digest `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`. The container had no network, a read-only source tree and a private disposable cluster. The temporary wrapper used verbose error reporting and retained the runner's fail-fast behavior. All 138 candidate migrations applied, then eight SQL suites reported a combined 12,882 passing assertions before the ninth suite stopped the run. Later suites and concurrency checks in this full run were NOT RUN because the runner exits on the first SQL error.

```text
Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  P0001: FAIL unexpected public projector
CONTEXT:  PL/pgSQL function inline_code_block line 21 at RAISE
```

A fresh focused replay used a temporary copy of `phase3a_security.sql` with the same predicate and additional output at the failure site. This printed the expected and actual sets of projectors other than `read_schedule`.

```text
Testing phase3a_projector_capture.sql
psql:/workspace/supabase/tests/phase3a_projector_capture.sql:34: ERROR:  P0001: FAIL unexpected public projector: expected {}, actual {boss_calendar_public.engage_widget_public(uuid)}
```

**GENUINE BEHAVIOR DIFFERENCE in the available CI suite.** The migrated schema contains an additional function in `boss_calendar_public`, which the older exact inventory assertion rejects. The assertion is at line 23 of `supabase/tests/phase3a_security.sql`. The widget migration `20261129131007_r2_5_website_widgets.sql` defines the function. The R5-1 and Round 6 consolidation trees have identical migrations and identical copies of this suite, as verified by an empty diff. This is a schema inventory finding. The runs do not connect it to the historical 754-assertion replay or establish a failure of the function's authorization controls. No schema, behavior, or committed harness changes were made on this branch. Resolving the current CI failure requires a ruling on the approved projector inventory and coverage.

## Targeted SQL replay

A second isolated run on the same source used the same bootstrap, 138 migrations, and verbose errors. Its temporary wrapper selected the ten suites listed in the R6-4 record. The last line was `Ephemeral PostgreSQL cluster removed.` The `passed_assertions` values emitted by PostgreSQL were:

| Suite | `passed_assertions` |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |
| **Targeted baseline** | **143/143** |
| `decision_67_quarantine.sql` | **35/35** |
| `round5_signed_sessions.sql` | **14/14** |
