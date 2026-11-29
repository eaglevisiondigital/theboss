# Round 9 application test scope and historical reconciliation

BOSS is not live and is not processing funds.

## Round 7 to Round 8 reconciliation

GitHub advertised the owning records at the heads below before this
handoff branched from the R9-1 consolidation.

| Record | GitHub branch and verified head | Executed application evidence |
| --- | --- | --- |
| [R7-1](ROUND_7_APP_TEST_RECONCILIATION.md#fresh-application-run) | `build/r7-1-app-test-reconciliation` at `ab34a79f5f1773df0896d352b3be0f26ade8af84` | 753 passed, zero failed, zero skipped on the Round 6 base. Its separate named-inventory comparisons found no unmatched entries across three Round 5 and 6 revisions. |
| [R7-5](ROUND_7_CUMULATIVE_GATE.md#fresh-candidate-run-evidence) | `build/r7-5-cumulative-candidate` at `0c2d8239b2adb08aa504768c7ea908452482b663` | 753 passed, zero failed, zero skipped in the cumulative candidate's full validation. |
| [R8-2](ROUND_8_APP_TEST_SCOPE.md#full-application-run) | `build/r8-2` at `2d4e884c8214839e109d396dcc555a4278fd390d` | Ran all 70 matching files on R8-1. Runner reported `ℹ pass 753`, `ℹ fail 0`, `ℹ skipped 0`. |
| [R8-5](ROUND_8_HISTORICAL_GAPS.md#closing-record) | `build/r8-5` at `dd2fa18e5ba3442b7f6ab0a182076d6000b813fe` | Documents three unattributed entries in the baseline comparison. |
| [R8-6](ROUND_8_FINAL_GATE.md#executed-application-output) | `build/r8-6` at `8c8305e76728dd925a45df4a5e6b208384a757fe` | Repeated the full suite after the Account route change. Runner reported `ℹ pass 753`, `ℹ fail 0`, `ℹ skipped 0`. |

**Record-integrity finding.** The Round 9 bundle attributes three failed
app tests to Round 8. Both owning Round 8 records quote zero test failures.
The three is the difference between the candidate's 753 passes and the
reported Round 3 aggregate of 756. No Round 8 failure has a suite, file,
name, output or cause to classify. There is no current failure to fix.

R8-2 explicitly found no command, filter or output for the attributed
Round 7 90-test run. The independently committed R7-1 and R7-5 results
document the full run. R7-2's [projector inventory error](ROUND_7_DB_REPLAY.md#current-repository-replay),
on `build/r7-2-db-replay` at `9cb58b67d548f07d91931e0a798dba1dbd59ce9b`,
belongs to a PostgreSQL run.

| Attributed Round 7 failure | Round 8 disposition and remaining evidence |
| --- | --- |
| First unit failure | OPEN supply gap. R8-2 found no suite, file, test name or failure output. The owning records cannot establish whether it was fixed, still failing, renamed, removed or gated. Supply original output identifying the test and the partial run's command or selection. |
| Second unit failure | OPEN supply gap. The identity and failure evidence are also absent for this item. The owning records cannot establish whether it was fixed, still failing, renamed, removed or gated. Supply original output identifying this test and the partial run's command or selection. |

The test tree, package scripts, lockfile and platform workflow are
unchanged between R7-5 and this candidate and between R8-1 and this
candidate. Both scoped `git diff --exit-code` comparisons returned exit
0 with empty output. The only application-tree change since R7-5 is
the added public Account route. With the partial run's selection
unavailable, its claimed 90 tests cannot be mapped to the current suite.

## Executed Round 9 full scope

R9-1's pushed [build record](ROUND_9_BUILD_RECORD.md) is
`c7222154af2c62d00caaac4eaab2af39dc3e7f4f` on `build/r9-1`.
This is also the exact candidate tested here. With Node `v24.22.3`,
npm `11.19.1`, umask 022, the platform workflow's format-only fixture
key and URL and a loopback app origin, I installed locked dependencies
and ran `npm test` in `apps/platform`. The glob matched 70 files. The
platform workflow invokes the same unfiltered command through
`npm run validate`. The test process exited 0.

```text
> @boss/platform@0.1.0 test
> node --import tsx --test tests/*.test.ts

ℹ tests 753
ℹ suites 0
ℹ pass 753
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 11702.764648
```

| Scope | Round 3 baseline | Round 8 consolidated | Round 9 |
| --- | --- | --- | --- |
| Full application tests | 756 passes reported. Failed and skipped counts are unavailable in the cited baseline. | 753 passed, 0 failed, 0 skipped. | 753 passed, 0 failed, 0 skipped. |

The full current suite passed. Historical equivalence remains OPEN for
each of the three baseline entries documented by R8-5. They have no
established order or identities, so the record supports no individual defect
or environment classification. Closing the delta requires the Round 3 named
test manifest or original named runner output and test selection configuration
to reconcile each entry against the current run. No test or implementation
changes were necessary, and no R9-1 build check was superseded.
