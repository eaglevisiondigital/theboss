# Round 8 final gate

**GATE FAIL.** BOSS is not live and is not processing funds. No candidate or handoff pull request was opened. The cumulative code candidate is `b785519a35322ba0f7ef4e8c57ea9a2a303dca8e` on `build/r8-6`. GitHub advertised that SHA when the integrated candidate was pushed. This closing record is a documentation-only successor.

## Candidate and handoff evidence

The octopus merge took all four downstream branches without a conflict. `git diff --check origin/build/r8-1..HEAD` exited 0. The only application change since R8-1 is the R8-3 public Account entry page. The held draft migration and website package remain excluded, as documented in R8-1. The hosted recheck uses this integrated SHA.

| Handoff | GitHub branch | Verified commit and evidence |
| --- | --- | --- |
| R8-1 | `build/r8-1` | [`39465f23f02bcba1fa65e5b54fa6a3930fbd8a30`](ROUND_8_BUILD_RECORD.md) |
| R8-2 | `build/r8-2` | [`2d4e884c8214839e109d396dcc555a4278fd390d`](ROUND_8_APP_TEST_SCOPE.md) |
| R8-3 | `build/r8-3` | [`d4325e252c74ac9a85e73319444d237171ccc709`](ROUND_8_PREVIEW_ROUTES.md) |
| R8-4 | `build/r8-4` | [`282d383fa3d209cc6f0d1afc17bc49bee7935166`](ROUND_8_HOSTED_RECORD.md) |
| R8-5 | `build/r8-5` | [`dd2fa18e5ba3442b7f6ab0a182076d6000b813fe`](ROUND_8_HISTORICAL_GAPS.md) |
| R8-6 David-input | `build/r8-6` | [`4eaed4c483577704f56dd30b0a39b0b31fc1150d`](ROUND_8_DAVID_INPUT.md) |

R8-1 found no 47/47 build claim in either of the two owning records. R7-1 reported an application test run and R7-2 reported separate SQL checks. R8-1's executed typecheck, lint and build support the committed R7-5 build result, and the fresh final candidate build below supersedes R8-1 for the integrated code SHA.

The final branch ran the app suite again because the added route changes the app tree from R8-2. The R8-3 route results carry forward because `git diff --exit-code origin/build/r8-3..HEAD -- apps supabase .github` exited 0 with empty output. Fresh targeted PostgreSQL and Decision #67 checks use the final candidate's repository bootstrap, type probes, migrations and suite assertions. A separate broader run checks the inherited projector-inventory failure. Historical checks use the owning evidence by reference where the required historic inputs are unavailable. R8-4 rechecked both hosted surfaces after the candidate SHA was fixed.

## Final gate against Round 3

| Check | Round 3 baseline | Final Round 8 |
| --- | --- | --- |
| Typecheck | PASS | PASS, executed on the final candidate. |
| Lint | PASS | PASS, executed with zero warnings permitted and no findings. |
| Build | PASS | PASS, compiled and generated 17/17 static pages. |
| Full application tests | 756 passed | 753 passed, 0 failed, 0 skipped. The three-test difference and historical failure attribution remain open in R8-2 and R8-5. |
| Targeted PostgreSQL assertions | 143 passed | 143/143 passed. |
| Supplemental Decision #67 | 35 passed | 35/35 passed. |
| Historical database replay | 754 passed | NOT RUN. Original manifest, runner and fixtures or original per-assertion output unavailable. [R8-5](ROUND_8_HISTORICAL_GAPS.md) |
| Historical preview guards | 4 passed | NOT RUN, 0/4. Original identities, cases and compatible runner configuration unavailable. [R8-5](ROUND_8_HISTORICAL_GAPS.md) |
| Signed hosted assertions | 9 passed | NOT RUN, 0/9. Six identities, archived runner, compatible synthetic issuer and isolated hosted access unavailable. [R8-5](ROUND_8_HISTORICAL_GAPS.md) |
| Historical six-route preview | No comparable Round 3 baseline supplied | NOT RUN. The route manifest and response trace are unavailable. A fresh anonymous loopback set passed 6/6. [R8-3 per-route output](ROUND_8_PREVIEW_ROUTES.md#closing-loopback-smoke-checks) |
| Broader current PostgreSQL suite | No comparable Round 3 baseline supplied | FAIL at the projector inventory following 12,882 reported passes across eight suites. Later suites and concurrency checks were NOT RUN because the runner stopped at the first SQL error. |

### Executed application output

Node `v24.22.3` and npm `11.19.1`; `apps/platform` using the workflow's format-only Supabase fixtures, loopback app origin, disabled telemetry and umask 022. The commands ran in the order shown, each exiting 0.

```text
> next typegen && tsc --noEmit
Generating route types...
✓ Types generated successfully

> eslint . --max-warnings=0

Platform public and server environment validation passed.
▲ Next.js 16.3.7 (Turbopack)
✓ Compiled successfully in 12.5s
  Finished TypeScript in 13.5s ...
✓ Generating static pages using 4 workers (17/17) in 308ms
├ ○ /boss-bucks-account

> node --import tsx --test tests/*.test.ts
ℹ tests 753
ℹ suites 0
ℹ pass 753
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 13504.480101
```

### Executed PostgreSQL output

Both runs used the CI-pinned PostgreSQL 17.11 image at `sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f` with network disabled, read-only source and an ephemeral cluster. Both initial launches stopped before bootstrap with `bash: supabase/tests/run-local.sh: Permission denied`. The source archive inherited directory permissions that excluded the container's unprivileged postgres user. Read and traverse permissions were corrected in the disposable snapshots before rerun. Candidate source permissions were untouched. Both completed attempts applied all 138 migrations.

The targeted run used a temporary wrapper selecting the eight baseline suites from the R7-5 record and the supplemental Decision #67 suite. It exited 0 with the following PostgreSQL `passed_assertions` values.

| Suite | Reported passes |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |
| **Targeted total** | **143** |
| `decision_67_quarantine.sql` | **35** |

```text
Ephemeral PostgreSQL cluster removed.
```

The unmodified broader run exited 3. Its eight completed suite totals were 3,482, 3,393, 3,438, 1,943, 208, 12, 300 and 106. Closing output follows.

```text
Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

The focused R7-2 capture identifies an expected empty set and the actual additional `boss_calendar_public.engage_widget_public(uuid)`. The final candidate SQL tree is identical to the R8-1 SQL tree. The approved projector inventory and corresponding coverage require a ruling before the schema or assertion changes. [R8-5](ROUND_8_HISTORICAL_GAPS.md)

### Hosted comparison after final integration

R8-4 re-read the current Netlify pointers and deploy records after GitHub advertised the integrated SHA. The latest five deploy records per project did not include a Round 8 branch. The read-only cross-check compared the following current metadata to the final SHA.

| Surface | Deployment and build | Current source commit | Candidate match |
| --- | --- | --- | --- |
| `thebossplatform`, production | `6acb788162318600085314a2` / `6acb788162318600085314a0` | `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b` | false |
| `boss-money-board-design-preview`, production | `6ac966a0db28a6fe94bf4eed` / null | null | false |
| `bossplus`, deploy-preview | `6ac65a86ff66630008c4f254` / `6ac65a86ff66630008c4f252` | `2956a394c6025009560ce969d75fea8e5d5f4f03` | false |

The older bossplus pointer persisted through this check. Deployment and served-candidate verification were **NOT RUN**. The platform needs an access-gated non-production target, isolated synthetic backend and issuer, and a candidate deployment mechanism. Replacing the bossplus primary pointer would publish to the public website. The project owner needs to designate a protected preview and matching nested-platform pipeline. [R8-4 per-surface evidence and ownership](ROUND_8_HOSTED_RECORD.md)

## Round closing statement

| Round 7 gate item | Round 8 disposition | Carry branch and requirement |
| --- | --- | --- |
| Contradicted build attribution and complete build evidence | **CLOSED.** The alleged 47/47 conflict has no support in the owning records. Application typecheck, lint and build passed on the integrated candidate. | [R8-1 finding](ROUND_8_BUILD_RECORD.md#round-7-attribution-finding) and final run above. |
| Full app scope and two attributed unit failures | **OPEN.** The full supported command ran, producing 753 passes and zero failures. The historical partial-run selection and both attributed failures remain unlocated. Three baseline entries remain missing from comparison. | `build/r8-2` and `build/r8-5`. Supply historical command or test output with each failed test and the Round 3 named inventory and selection. [R8-2](ROUND_8_APP_TEST_SCOPE.md) |
| Preview account route and historical route set | **OPEN for historical equivalence.** The fresh candidate's missing page is fixed, and six current loopback checks passed. The historical route set and home redirect attribution cannot be checked from the owning record. | `build/r8-3`. Supply the six historical routes, expected results and original redirect response and listener evidence. [R8-3](ROUND_8_PREVIEW_ROUTES.md) |
| Signed hosted deploy and older bossplus pointer | **OPEN.** Neither surface could be verified serving the integrated candidate. | `build/r8-4`. David or the project owner supplies the protected synthetic target, matching deploy mechanism and owner access described above. [R8-4](ROUND_8_HOSTED_RECORD.md) |
| Four individual historical evidence gaps | **OPEN.** The three-test delta, historical DB replay, historical preview guards and signed hosted assertions each have the blocker documented by the owning handoff. | `build/r8-5`. Obtain named inventories, selection and runner configuration for each check. For signed hosted execution, also obtain the archived issuer and isolated deployment. [R8-5 four-row disposition](ROUND_8_HISTORICAL_GAPS.md#closing-record) |

The separate current PostgreSQL projector failure carries on `build/r8-5` and in the final evidence above. The requested four-entry David-input list cannot be attributed from the owning Round 7 record. The source and shared verbatim language are preserved on `build/r8-6` in [the committed David-input record](ROUND_8_DAVID_INPUT.md).

No PR was opened because the mandatory gate checks remain open and the broader current SQL runner failed. GitHub advertised main at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and PR #4's head at `bbd620f4d197cc66040d37e0eb880a02408990d7` during closing verification.
