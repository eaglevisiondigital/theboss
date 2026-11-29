# Round 8 historical evidence gaps

BOSS is not live and is not processing funds.

The four owning Round 7 records agree with the dispositions in the committed R7-5 gate at `0c2d8239b2adb08aa504768c7ea908452482b663`. Each owner documented an open gap. The Round 8 bundle's descriptions of the historical mismatch as named and the preview guards as executed are contradicted by the owning records. The distinct current SQL projector finding supplies no attribution to the historical replay.

## Closing record

| Item | Status | Owning evidence and exact remainder |
| --- | --- | --- |
| Three-test application delta | **OPEN** | `build/r7-1-app-test-reconciliation` at `ab34a79f5f1773df0896d352b3be0f26ade8af84` contains three FINDING rows. The alternate published-history search described below found no Round 3 named manifest, original per-test output or selection configuration. Each slot requires the historical inventory and selection configuration before it can be matched and classified. |
| Historical 754-assertion DB replay | **OPEN — NOT RUN** | `build/r7-2-db-replay` at `9cb58b67d548f07d91931e0a798dba1dbd59ce9b` documents a block at suite selection. The published records give no original 754-assertion replay manifest, runner and fixtures, or original per-assertion results. Capture and bisection need one of those inputs to select the same assertions and identify expected versus actual results. The separate current CI suite produced `FAIL unexpected public projector: expected {}, actual {boss_calendar_public.engage_widget_public(uuid)}` in `phase3a_security.sql`. That inventory difference requires a ruling on the approved projector inventory and coverage before the assertion or schema changes. |
| Four historical preview guards | **OPEN — 0/4 executed** | `build/r7-3-preview-guards` at `cacd4f3b253e545f9d27caf8721d9a2e84932108` records all four missing at test discovery. Published history still supplies no guard identities, suite or compatible preview runner configuration. Each slot needs the original case and its runner configuration to execute. |
| Nine signed hosted assertions | **OPEN — 0/9 executed** | `build/r7-4-signed-hosted` at `ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde` records three known behaviors and six missing identities. Fresh GitHub API lookups of issuer `8bb1ec9` and evidence record `07705e5` both returned HTTP 422 with `No commit found for SHA`. The known behaviors require an archived runner and synthetic issuer plus authorized isolated hosted app and backend access. The other six also require the original assertion inventory. |

## Source verification

The repository was cloned from GitHub. Published heads and the advertised pull request head and merge refs were included in the read-only audit. The four owner SHAs matched GitHub's advertised branch heads. History searches for preview guards, historical replay, and the two signed machinery SHAs located follow-up evidence documents. They yielded no original source or assertion inventory. The only preview-related SQL test path was `supabase/tests/phase7b_policy_preview.sql`, which the owning record identifies as a Wallet policy suite. The app-test and SQL-test trees compare equal across the Round 6 consolidation, Round 7 gate and R8-1 evidence heads. The two commands `git diff --exit-code aa1e4d94 0c2d8239 -- apps/platform/tests supabase/tests` and `git diff --exit-code 0c2d8239 39465f23 -- apps/platform/tests supabase/tests` both exited 0 with empty output.

| Round 3 application delta slot | Closing finding |
| --- | --- |
| 1 of 3 | The historical source supplies the 756 total. No historical suite or test identity exists in the retrieved evidence for this slot, so REMOVED cannot be established. |
| 2 of 3 | No baseline-to-candidate identity mapping or test selection record was recovered, so RENAMED or GATED cannot be established. |
| 3 of 3 | No historical named output was recovered to compare against the current runner, so FAILING cannot be established. |

The slots are arithmetic entries and carry no historical order. R7-1 verified equal 753-item inventories at the R5-1, R5-6 and R6-4 heads. R8-2 ran the full application suite on `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` and exited 0. The runner reported `ℹ tests 753`, `ℹ pass 753`, `ℹ fail 0`, `ℹ cancelled 0`, `ℹ skipped 0` and `ℹ todo 0` across 70 matching test files. The count difference of three persists. These counts supply no identities on the historical side.

| Historical guard | Result | Blocked step and capability needed |
| --- | --- | --- |
| Slot 1 of 4 | NOT RUN | Test discovery cannot map slot 1 to a callable case. Supply its original test and compatible preview runner configuration. |
| Slot 2 of 4 | NOT RUN | Test discovery cannot map slot 2 to a callable case. Supply its original test and compatible preview runner configuration. |
| Slot 3 of 4 | NOT RUN | Test discovery cannot map slot 3 to a callable case. Supply its original test and compatible preview runner configuration. |
| Slot 4 of 4 | NOT RUN | Test discovery cannot map slot 4 to a callable case. Supply its original test and compatible preview runner configuration. |

| Historical signed assertion | Result | Blocked step and capability needed |
| --- | --- | --- |
| Org A denied Org B data at RLS | NOT RUN | Stopped before signing an Org A request. Requires original runner, compatible synthetic issuer and isolated endpoint with synthetic Org A and Org B fixtures and an own-row control. |
| Merchant denied guardian, household and youth data | NOT RUN | Stopped before signing a merchant request. Requires original runner, compatible synthetic issuer and isolated endpoint with synthetic protected data and a control showing the fixture rows exist. |
| Proceeds, commissions, platform revenue, refunds, recognition and Wallet value remain separate | NOT RUN | Stopped before signing a request to the hosted projections. Requires original runner, compatible synthetic issuer and isolated financial and Wallet fixtures for the permitted projections. |
| Unknown baseline case 1 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |
| Unknown baseline case 2 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |
| Unknown baseline case 3 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |
| Unknown baseline case 4 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |
| Unknown baseline case 5 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |
| Unknown baseline case 6 of 6 | NOT RUN | Assertion discovery requires its original case, role and fixtures. Running it then requires an isolated signed endpoint. |

The local signed SQL test and anonymous route smoke tests exercise distinct surfaces. Neither supplies historical signed hosted or preview guard assertions.
