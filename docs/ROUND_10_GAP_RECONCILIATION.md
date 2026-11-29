# Round 10 per-item gap reconciliation

BOSS is not live and is not processing funds.

## Source verification

`git ls-remote` advertised the six Round 9 heads below before the
read-only establishment started. The owning records were read at those
heads. R7 and R8 evidence cited by R9-5 was matched to the remote
branches and read where it supported a disputed or open item.

| Handoff | GitHub branch | Verified head and committed evidence |
| --- | --- | --- |
| R9-1 | `build/r9-1` | [`c7222154af2c62d00caaac4eaab2af39dc3e7f4f`](ROUND_9_BUILD_RECORD.md) |
| R9-2 | `build/r9-2` | [`5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1`](ROUND_9_APP_TEST_SCOPE.md) |
| R9-3 | `build/r9-3` | [`5b674a5641f5a7769f57abeb8cd025c231702f4e`](ROUND_9_SQL_REPLAY.md) |
| R9-4 | `build/r9-4` | [`13f061011ae3bd52d32cd599f1167d6d99a80367`](ROUND_9_PREVIEW_HOSTED_RECORD.md) |
| R9-5 | `build/r9-5` | [`79f085099fde90fb69b1a326d8e2b3d294a15a9a`](ROUND_9_GAP_RECONCILIATION.md) |
| R9-6 | `build/r9-6` | [`5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630`](ROUND_9_FINAL_GATE.md) |

[R10-1 on `build/r10-1` at `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`](ROUND_10_R9_ESTABLISHMENT.md) independently establishes the Round 9 gate and candidate. The Round 9 gate's dispositions for the four gap rows agree with the
owning records. The bundle's attribution of three failing Round 8 tests
conflicts with R8-2 and R8-6, which both quote 753 passes, zero failures
and zero skips. R9-2 quotes the same result. The independently committed
R7-1 and R7-5 full runs also reported 753 passes, zero failures and zero
skips. The two alleged failures from the attributed 90-test invocation
have no original test identities or failure output in these records.

R7-2 described the additional projector as a genuine behavior difference
in the available CI suite. R9-3 subsequently classified the current
failure as a replay-harness artifact and documented the intentional
widget publication and the earlier calendar-only predicate. Both
records describe the same measured inventory difference. The historical
754-assertion replay has no measured mismatch in either record.

R10-4 independently re-established the R9-4 record and agrees on the
two dated pointers. Its fresh canonical and locally protected route
sets each report six passes. Original historical equivalence still
requires the six-route manifest and the reported home-redirect trace.
The two locally protected builds prove read-back only for their local
URLs and local deploy IDs. Hosted read-back is 0/2 and hosted current
routes are 0/6 per surface.

## Closing table

| Item | State | Evidence, exact remainder and owner |
| --- | --- | --- |
| 1a. Three-test historical delta | **OPEN** | R9-5 and R9-2 establish the numerical difference between 756 historical passes and 753 current-scope passes, with no identities or order for the three slots. [R10-2](https://github.com/eaglevisiondigital/theboss/blob/f8baa509b0b174792692584e7ad11a6f54203994/docs/ROUND_10_APP_TEST_SCOPE.md) on `build/r10-2` at `f8baa509b0b174792692584e7ad11a6f54203994` confirms a fresh `ℹ tests 753`, `ℹ pass 753`, `ℹ fail 0`, and `ℹ skipped 0` on R10-1. Owner R10-2. Obtain the Round 3 named inventory or named runner output and its selection, then match and classify each of the three baseline entries. |
| 1b. Historical 754-assertion DB replay | **OPEN, NOT RUN** | R9-5 and R9-3 stop at suite selection. [R10-3](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_SQL_REPLAY.md) on `build/r10-3` at `2ebe721ce997678967b9f053d1683cde578ab836` confirms the historical source gap. Its separate current SQL run stopped at `phase3a_security.sql:29` after 12,882 reported passes and its focused widget run reported seven passes. The remaining current cases depend on the [projector decision](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_PROJECTOR_DECISION.md). Owner R10-3. Obtain the historical 754-case manifest, runner and fixtures. Original per-assertion evidence with suite identities and expected/actual values could identify any historical mismatch and support reconstructing the invocation. |
| 1c. Four historical preview guards | **OPEN, NOT RUN** | R9-5 and R9-4 record 0/4, with each slot blocked before case selection. [R10-4](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_PREVIEW_EXECUTION.md) on `build/r10-4` at `2e77b4894f2dd1dad610abd351636c9bb5e855af` confirms historical 0/4 and quotes four new local access-gate checks per surface. The historical cases remain unavailable. Owner R10-4. Supply each original callable guard, expected outcome and compatible runner/configuration. Guard-specific hosted dependencies can be confirmed from that configuration. |
| 1d. Nine signed hosted assertions | **OPEN, NOT RUN** | R9-5 and R9-4 record 0/9. Three descriptions survive: Org A session denied Org B data at RLS, merchant sessions denied guardian/household/youth data, and financial/Wallet balances stay separate. The remaining six need their original definitions, roles and fixtures. [R10-4](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_PREVIEW_EXECUTION.md) confirms historical 0/9. The new two-case access pack awaits the designated synthetic target, and the financial case still needs the exact signed workflow and hosted synthetic campaign/Wallet seed. Owner R10-4 for runner, compatible synthetic issuer, and isolated backend fixtures and positive controls. David owns the protected platform preview designation. |
| 2a. R9-1 single build record | **CLOSED** | [R9-1](ROUND_9_BUILD_RECORD.md) quotes sequential successful typecheck, lint and build, with `17/17` generated pages. Its recorded test target is `8c8305e76728dd925a45df4a5e6b208384a757fe`. The [R10-1 build record](ROUND_10_BUILD_RECORD.md) at `build/r10-1` / `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5` quotes fresh passing typecheck, lint and build on `5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630`, with `17/17` static pages. |
| 2b. Attributed 90-test scope | **OPEN for historical attribution** | R9-2 and R9-5 identify the configured full scope. `apps/platform/package.json` defines `node --import tsx --test tests/*.test.ts`; the versioned tree has 70 matching files and `validate` calls the same full test script. [R10-2](https://github.com/eaglevisiondigital/theboss/blob/f8baa509b0b174792692584e7ad11a6f54203994/docs/ROUND_10_APP_TEST_SCOPE.md) confirms the same unfiltered command and 70-file execution on the pushed Round 10 base. Owner R10-5. Obtain the original 90-test selection or command and original named runner output, including identities and output for both attributed failures, to map that run to the full scope. |
| 2c. 753 vs. 756 final accounting | **OPEN for historical equivalence** | R9-2 establishes the current full suite's passing count and the three unattributed historical entries. [R10-2](https://github.com/eaglevisiondigital/theboss/blob/f8baa509b0b174792692584e7ad11a6f54203994/docs/ROUND_10_APP_TEST_SCOPE.md) confirms the same three-entry difference after the fresh 753-pass run with zero failures and zero skips. Owner R10-2. The named historical inventory and selection needed for 1a also close this row. |
| 3a. Platform preview served candidate | **OPEN** | R9-4 records no separately designated protected preview serving the candidate. The related platform deploy reported production source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b` and build `6acb788162318600085314a0`. The separate design preview reported a drop deploy with null build and commit fields. [R10-4](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_PREVIEW_EXECUTION.md) cites the same platform and design-preview metadata, quotes local SHA read-back and leaves hosted candidate proof NOT RUN. The [platform designation](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_PLATFORM_PREVIEW_DESIGNATION.md) identifies the separate proposed host. No fresh hosted pointer measurement is recorded. David owns the access-gated nonproduction platform designation and binding to an isolated synthetic backend and app-compatible issuer. R10-4 owns preview preparation and, once authorized, exact served-SHA verification. |
| 3b. Bossplus preview served candidate | **OPEN** | R9-4 records the public site's deploy `6ac65a86ff66630008c4f254`, build `6ac65a86ff66630008c4f252`, and source `2956a394c6025009560ce969d75fea8e5d5f4f03`. [R10-4](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_PREVIEW_EXECUTION.md) cites the same published bossplus source, quotes local SHA read-back and leaves hosted candidate proof and current hosted route execution NOT RUN. The [bossplus designation](https://github.com/eaglevisiondigital/theboss/blob/2e77b4894f2dd1dad610abd351636c9bb5e855af/docs/ROUND_10_BOSSPLUS_PREVIEW_DESIGNATION.md) identifies the separate proposed host. No fresh hosted pointer measurement is recorded. David owns the separate protected bossplus preview designation. R10-4 owns preview preparation and, once authorized, verification of the exact served website SHA and hosted routes. |
| 4. Round 8 candidate discrepancy | **CLOSED** | [R9-1](ROUND_9_BUILD_RECORD.md#round-8-candidate-integrity-finding) establishes that `b785519a35322ba0f7ef4e8c57ea9a2a303dca8e`, the Round 8 final message's historical code SHA, directly precedes `build/r8-6`'s GitHub tip `8c8305e76728dd925a45df4a5e6b208384a757fe`, which added only `docs/ROUND_8_FINAL_GATE.md`. I independently verified the parent and one-path diff. The initial advertisement is attributed to the Round 8 record. |

The pushed R9-2 and R10-1 trees had no differences in the app
tests, package manifest, lockfile or platform validation workflow.
Enumerating the R10-1 test tree independently returned 70 matching
files. The workflow runs `npm run validate` in `apps/platform`.
Run results are attributed to their executing handoffs.
