# Round 9 gap reconciliation

BOSS is not live and is not processing funds.

## Opening evidence

GitHub advertised these Round 8 branch heads. The closing statements were checked against each handoff's own committed record. R9-5 starts from the verified `build/r9-1` head and [build record](ROUND_9_BUILD_RECORD.md) at `c7222154af2c62d00caaac4eaab2af39dc3e7f4f`. This record changes documentation only.

| Handoff | GitHub branch and full SHA | Committed record |
| --- | --- | --- |
| R8-1 | `build/r8-1` at `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` | [Consolidated build](ROUND_8_BUILD_RECORD.md) |
| R8-2 | `build/r8-2` at `2d4e884c8214839e109d396dcc555a4278fd390d` | [App test scope](ROUND_8_APP_TEST_SCOPE.md) |
| R8-3 | `build/r8-3` at `d4325e252c74ac9a85e73319444d237171ccc709` | [Preview routes](ROUND_8_PREVIEW_ROUTES.md) |
| R8-4 | `build/r8-4` at `282d383fa3d209cc6f0d1afc17bc49bee7935166` | [Hosted deployment](ROUND_8_HOSTED_RECORD.md) |
| R8-5 | `build/r8-5` at `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe` | [Historical gaps](ROUND_8_HISTORICAL_GAPS.md) |
| R8-6 | `build/r8-6` at `8c8305e76728dd925a45df4a5e6b208384a757fe` | [Final gate](ROUND_8_FINAL_GATE.md) |

R8-2 and R8-6 both quote `ℹ pass 753`, `ℹ fail 0`, and `ℹ skipped 0` from their respective Round 8 runs. The three-test difference is a comparison to 756 historical passes. The attribution of three runner failures in the opening brief conflicts with both committed records. R8-5 also established that the four Round 7 source records leave all four carry items open.

R8-3 reproduced an absent platform route with HTTP 404 before applying the fix and documented six successful anonymous loopback checks afterward. The six locally selected routes and the historical preview session have separate evidence. The historical manifest and the reported original home redirect trace are missing.

## Closing dispositions

| Item | Status | Evidence and exact remainder |
| --- | --- | --- |
| 1a. Three-test application delta | **OPEN** | R8-5 and `build/r7-1-app-test-reconciliation` at `ab34a79f5f1773df0896d352b3be0f26ade8af84` record three arithmetic slots. [R9-2](https://github.com/eaglevisiondigital/theboss/blob/5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1/docs/ROUND_9_APP_TEST_SCOPE.md) on `build/r9-2` at `5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1` confirms `ℹ tests 753`, `ℹ pass 753`, `ℹ fail 0`, `ℹ skipped 0` over the same full scope. For each slot, obtain the historical Round 3 named inventory and selection or the original per-test output and selection, then match the identity to the current suite. |
| 1b. Historical 754-assertion DB replay | **OPEN — NOT RUN** | R8-5 and `build/r7-2-db-replay` at `9cb58b67d548f07d91931e0a798dba1dbd59ce9b` stop at suite selection. [R9-3](https://github.com/eaglevisiondigital/theboss/blob/5b674a5641f5a7769f57abeb8cd025c231702f4e/docs/ROUND_9_SQL_REPLAY.md) on `build/r9-3` at `5b674a5641f5a7769f57abeb8cd025c231702f4e` confirms the same missing inputs and re-observes the independent current replay failure at `phase3a_security.sql` after 12,882 passes. Obtain the historical manifest, runner and fixtures, or original per-assertion evidence sufficient to identify and select the same cases. The current CI SQL replay has an independent security inventory failure and cannot identify a historical mismatch. |
| 1c. Four historical preview guards | **OPEN — NOT RUN** | R8-5 and `build/r7-3-preview-guards` at `cacd4f3b253e545f9d27caf8721d9a2e84932108` stop at test discovery. [R9-4](https://github.com/eaglevisiondigital/theboss/blob/13f061011ae3bd52d32cd599f1167d6d99a80367/docs/ROUND_9_PREVIEW_HOSTED_RECORD.md) on `build/r9-4` at `13f061011ae3bd52d32cd599f1167d6d99a80367` confirms that all four are still blocked at discovery and records a separate fresh six-route loopback pass. Each of slots 1–4 needs its original identity, case and compatible preview runner configuration. |
| 1d. Nine signed hosted assertions | **OPEN — NOT RUN** | R8-5 and `build/r7-4-signed-hosted` at `ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde` identify three historical behaviors and six missing cases. R9-4 on `build/r9-4` at `13f061011ae3bd52d32cd599f1167d6d99a80367` confirms 0/9 executed and records fresh GitHub HTTP 422 responses for issuer `8bb1ec9` and evidence `07705e5`. The three known behaviors need the original runner, compatible synthetic issuer, and isolated hosted app/backend with matching synthetic fixtures and controls. The other six also need their original identity, roles and fixtures before execution. |
| 2. Round 7 build attribution | **CLOSED** | R8-1 reconciles commits `ab34a79f5f1773df0896d352b3be0f26ade8af84` on `build/r7-1-app-test-reconciliation`, `9cb58b67d548f07d91931e0a798dba1dbd59ce9b` on `build/r7-2-db-replay` and `0c2d8239b2adb08aa504768c7ea908452482b663` on `build/r7-5-cumulative-candidate`. R7-1 recorded the app test run. R7-2 recorded PostgreSQL checks and no app build outcome. The alleged 47/47 build attribution is unsupported. The consolidated Round 8 build record quotes all three successful commands and independently supports the R7-5 build disposition. |
| 3. Attributed 90-test scope | **OPEN for historical attribution** | R8-2 establishes the full scope. In `apps/platform`, `npm test` expands to `node --import tsx --test tests/*.test.ts`, and `npm run validate` calls it unfiltered. The glob selects 70 test files at R8-2, confirmed by Git tree inventory. The historical 90-test invocation, filter, selected cases, runner output and owner are unavailable. Supply the original command and selection or original output with test identities to establish why 90 ran, how the run relates to the full scope, and reconcile the two attributed failures. |
| 4. Per-surface hosted deployment | **OPEN** | R8-4 and R9-4 on `build/r9-4` at `13f061011ae3bd52d32cd599f1167d6d99a80367` agree on current build metadata and the absence of an independently served candidate preview. The related `thebossplatform` context was production, and the separate design preview used a drop deploy without a Git commit. That preview remainder requires a protected non-production target, isolated synthetic backend and issuer, and a candidate deployment mechanism. The `bossplus` current pointer was deploy `6ac65a86ff66630008c4f254`, build `6ac65a86ff66630008c4f252`, and source `2956a394c6025009560ce969d75fea8e5d5f4f03`. Its owner needs to designate a protected preview with the matching nested platform pipeline. Changing the primary pointer is a website publication requiring David's authorization. |

## Reconciliation findings

R8-6's committed gate and the owning R8-5 record agree on the three-test count gap and the unexecuted historical DB replay, guards and signed assertions. The Round 9 owner records leave the same historical remainders and add fresh current-run evidence where their scopes permit. The current SQL suite failure stays under R9-3's documented projector-inventory ruling. The R8-3 and R9-4 anonymous loopback results agree route by route. Neither dated hosted metadata snapshot establishes that the current candidate serves on an isolated host.

R9-5 did not duplicate the app, replay, route or hosted verification. The quoted outputs and deployment metadata reside in their owners' committed verification records.
