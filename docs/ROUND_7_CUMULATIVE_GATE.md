# Round 7 cumulative candidate and final gate

**GATE FAIL.** BOSS is not live and is not processing funds. The candidate has four unresolved Round 3 equivalence gaps. The current broader PostgreSQL runner also found a separate projector-inventory failure already present on the inherited base. No candidate or handoff PR was opened under this verdict.

## Integration and evidence

The GitHub head of the Round 6 consolidation branch was `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db`. I confirmed all five handoff refs on GitHub before integrating them in `152a69858da658e6e8a37425d720aa8d983f70b0`, without merge conflicts.

| Handoff | GitHub branch | Verified head and evidence |
| --- | --- | --- |
| R7-1 | `build/r7-1-app-test-reconciliation` | [`ab34a79f5f1773df0896d352b3be0f26ade8af84`](ROUND_7_APP_TEST_RECONCILIATION.md) |
| R7-2 | `build/r7-2-db-replay` | [`9cb58b67d548f07d91931e0a798dba1dbd59ce9b`](ROUND_7_DB_REPLAY.md) |
| R7-3 | `build/r7-3-preview-guards` | [`cacd4f3b253e545f9d27caf8721d9a2e84932108`](ROUND_7_PREVIEW_GUARDS.md) |
| R7-4 | `build/r7-4-signed-hosted` | [`ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde`](ROUND_7_SIGNED_HOSTED_ASSERTIONS.md) |
| R7-6 | `build/r7-6-david-input` | [`2d4d019ab70d2d7f7b757debf678483087ad3e5e`](ROUND_7_DAVID_INPUT.md) |

The integrated candidate adds the five linked evidence documents. The application, migration, SQL test and CI trees are identical to the verified base. Both `git diff --exit-code aa1e4d94..152a6985 -- apps supabase .github` and `git diff --check aa1e4d94..152a6985` exited 0 with empty output. The R3-5 held migration and R3-8 held website package remain excluded. The consolidation branch is `build/r7-5-cumulative-candidate`.

Application validation and the targeted SQL checks were executed fresh on the integrated candidate for the final gate. The historical replay, preview, and signed-hosted rows use the committed evidence from R7-2, R7-3, and R7-4. The evidence-only integration changed no input to those checks. The broader PostgreSQL replay results also carry forward from R7-2 on the identical SQL and migration trees.

## Final gate against Round 3

| Gate | Round 3 baseline | Round 7 candidate |
| --- | --- | --- |
| Application tests | 756 passed | 753 passed, 0 failed, 0 skipped. Equivalence OPEN. |
| Typecheck | PASS | PASS. Fresh candidate run. |
| Lint | PASS | PASS. Fresh candidate run. |
| Build | PASS | PASS. Fresh candidate run. |
| Targeted PostgreSQL assertions | 143 passed | 143/143 passed. Fresh candidate run. |
| Decision #67 PostgreSQL assertions | 35 passed | 35/35 passed. Fresh candidate run. |
| Historical database replay | 754 passed | NOT RUN. Original test selection and historical output unavailable. |
| Preview guard tests | 4 passed | NOT RUN. See the four per-guard blockers in [R7-3](ROUND_7_PREVIEW_GUARDS.md#per-guard-closing-record). |
| Signed hosted integration assertions | 9 passed | EXECUTED 0/9. See the nine individual blockers in [R7-4](ROUND_7_SIGNED_HOSTED_ASSERTIONS.md#per-assertion-closing-record). |
| Supplemental local signed-session SQL | No baseline supplied | 14/14 passed. Fresh candidate run. |
| Broader current repository SQL runner | No comparable baseline supplied | FAIL at `phase3a_security.sql` after 12,882 reported passing assertions across eight suites. Later checks in that run were NOT RUN due to fail-fast. [R7-2](ROUND_7_DB_REPLAY.md#current-repository-replay) |

## Fresh candidate run evidence

The candidate app run used `npm run validate`, Node v24.22.3, the repository's format-only CI fixture, loopback application origin and umask 022. It ran typecheck, lint, tests and build in sequence.

The command exited 0. The lint invocation emitted no findings and advanced to the test stage. Relevant output follows.

```text
> npm run typecheck && npm run lint && npm test && npm run build
> next typegen && tsc --noEmit
✓ Types generated successfully
> eslint . --max-warnings=0
ℹ tests 753
ℹ pass 753
ℹ fail 0
ℹ skipped 0
✓ Compiled successfully in 8.6s
✓ Generating static pages using 4 workers (16/16) in 267ms
```

The isolated targeted run used the repository bootstrap, type probes, and the R6-4 suite selection with the CI-pinned PostgreSQL 17.11 image at `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`. The container used a read-only candidate source archive and no network. The temporary suite-selection wrapper was kept outside the branch. The runner applied all 138 candidate migrations and reported the following `passed_assertions` values and completed with `Ephemeral PostgreSQL cluster removed.`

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
| **Targeted baseline** | **143** |
| `decision_67_quarantine.sql` | **35** |
| `round5_signed_sessions.sql` | **14** |

## Round closing statement

| Gate gap | Closing disposition | Carry branch and Round 8 requirement |
| --- | --- | --- |
| 1. Three-test application delta | **OPEN.** The three comparison rows remain findings. R7-1 found identical test inventories across the three retrievable revisions. The Round 3 named inventory is missing. | `build/r7-1-app-test-reconciliation`. Supply the historical named manifest or runner output and test selection configuration to classify each delta. [R7-1](ROUND_7_APP_TEST_RECONCILIATION.md#three-test-delta) |
| 2. Historical database replay | **OPEN.** The R5-1 source has separate app and targeted SQL totals. It supplies no historical replay manifest or per-assertion output, so the mismatch cannot be selected, reproduced or named. | `build/r7-2-db-replay`. Supply the original runner, fixture and manifest or original per-assertion output. [R7-2](ROUND_7_DB_REPLAY.md#source-audit) |
| 3. Four preview guards | **OPEN.** All four stopped at test discovery. The historical suite, identities and compatible preview configuration were not retrievable. | `build/r7-3-preview-guards`. Supply the original suite and runner configuration to execute the guards. [R7-3](ROUND_7_PREVIEW_GUARDS.md#per-guard-closing-record) |
| 4. Nine signed hosted assertions | **OPEN.** Three known behaviors stopped before signed access. Six historical assertion identities were unavailable. The original issuer and a reachable isolated signed test environment were unavailable. | `build/r7-4-signed-hosted`. Supply the archived assertion inventory, runner and compatible synthetic issuer, plus an authorized isolated hosted application and backend reachable from this environment. [R7-4](ROUND_7_SIGNED_HOSTED_ASSERTIONS.md#per-assertion-closing-record) |

The broader PostgreSQL runner exposed a separate inherited failure carried by `build/r7-2-db-replay`. Its focused replay reported `FAIL unexpected public projector: expected {}, actual {boss_calendar_public.engage_widget_public(uuid)}`. Round 8 needs a ruling on the approved projector inventory and corresponding coverage before changing the old assertion or schema. R7-2 establishes an inventory difference and makes no attribution to the historical replay. [R7-2 current runner evidence](ROUND_7_DB_REPLAY.md#current-repository-replay)

The Decisions #68 through #72 David-input list is carried in the verbatim R6-1 restatement on `build/r7-6-david-input`. The source lists five decisions as UNDERIVABLE with identical causes and supplies no four-decision subset or split between no source and no evidence. The missing mapping and exact decision text remain with DT. [R7-6 David-input record](ROUND_7_DAVID_INPUT.md)

The required equivalence checks remain open and the broader runner failure remains unresolved, so no PR was opened. BOSS is not live and is not processing funds.
