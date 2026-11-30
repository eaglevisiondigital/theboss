# Closure round C-2 application scope and attribution

BOSS is not live and is not processing funds.

## Comparison and closing record

The rows below use the [C-1 comparison][c1] at `build/closure-1`
`7e0dc236041262ccb3efc295efcdd44708b3058a`, also the exact C-2 test source.
The current configured scope is verified. Historical equivalence still needs
the original named selection and results. The baseline remains 756 historical
passes, with no established failure or skip totals for that baseline.

| Row | Closing state | Diagnosis and exact closing action | Owner |
| --- | --- | --- | --- |
| C1 | **DIAGNOSED-AND-OWNED** | The unfiltered run measured 753 passing tests across 70 files, with zero failures or skips. It matches the available named inventory. Round 3's 756-pass record only supplies the aggregate. Recover the original named selection or per-test output with the exact invocation and compare it against the current named scope, then resolve C23–C25 individually. | ENGINEER, C-2. The historical selection and named results are absent from the sources checked below. |
| C6 | **DIAGNOSED-AND-OWNED** | The 90-test claim traces to an opening brief. No original command, selection, or output identifying either attributed failure was found. Recover the original command or exact test selection and the runner output naming both failures and their results. Attribute each failure to its test, source and cause once that evidence is available. | ENGINEER, C-2. The two documented Round 7 application runs measured the configured scope, and the historical partial run cannot be reproduced from their records. |
| C23 | **DIAGNOSED-AND-OWNED** | First arithmetic entry. The Round 3 file and exact test name are unestablished. Compare the original named inventory and selection, or named runner output and selection, to the current scope. Identify the first unmatched entry by file and exact name, then record its evidenced disposition. | ENGINEER, C-2. The original named inputs are absent, so no test-level omission mechanism can be established here. |
| C24 | **DIAGNOSED-AND-OWNED** | Second arithmetic entry. The Round 3 file and exact test name are unestablished. Use the same original named source to identify the second unmatched entry by file and exact name, and record its evidenced disposition independently of C23. | ENGINEER, C-2. The original named inputs are absent, so no test-level omission mechanism can be established here. |
| C25 | **DIAGNOSED-AND-OWNED** | Third arithmetic entry. The Round 3 file and exact test name are unestablished. Use the same original named source to identify the third unmatched entry by file and exact name, and record its evidenced disposition independently of C23 and C24. | ENGINEER, C-2. The original named inputs are absent, so no test-level omission mechanism can be established here. |

First, Second and Third are placeholders for the arithmetic difference. The
owning records supply neither their identities nor their historical order.
The evidence supports no claimed restoration, removal or baseline correction.

## Owning evidence

For C1 and C23–C25, [R12-2][r12-app] on `build/r12-2`
`d2990f4a60c6f6eca0973115ae94ffdcd4a25ece` records the finding for each
entry as “Historical file and test name unidentified.” [R13-2][r13-app]
on `build/r13-2` `b82eda1484d90c2934cd8f7a3461cf4f4de6cf25` repeats
for each the disposition “**OPEN FINDING.** File and test name unidentified,
as cited in R12-2 and confirmed by the searches above.” R13-2 states
“The entries account for the arithmetic difference. Their order and
individual identities are unavailable.” The [Round 12 gate][r12-gate] and
[Round 13 gate][r13-gate] agree with those owning results for this distinction
between the measured configured scope and the historical comparison.

For C6, [R12-5][r12-gaps] on `build/r12-5`
`41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd` states “Exact replay of the
attributed 90-test run remains **NOT RUN** for those missing inputs.”
[R13-5][r13-gaps] on `build/r13-5`
`9d3e3c4980874281f06a488fa22aff5b98a805ab` reports “**OPEN, NOT RUN,
ENGINEER (R13-5)**. The bounded search below retrieved no original command
or exact selection and no named results for either attributed failure.”
[R8-2][r8-app] at `2d4e884c8214839e109d396dcc555a4278fd390d` attributes
the 90 tests, 47 passes and two failing unit tests to the opening brief.
[R7-1][r7-app] and [R7-5][r7-gate] each quote an unfiltered application run
with 753 passes, zero failures and zero skips. The two gate statements agree
with their owning records. The brief's counts have no equivalent runner
evidence, and the two confirmed full-scope runs cannot attribute that claim.

## Bounded source verification

| Source checked | Result |
| --- | --- |
| GitHub advertised refs, fetched git history and exact commit lookup for the Round 3 source `6a64675e` | `git ls-remote origin` returned 159 refs. No branch or tag matched the Round 3 build pattern or contained that SHA. Local `git rev-parse --verify '6a64675e^{commit}'` returned `fatal: Needed a single revision`. GitHub's direct commit lookup returned HTTP 422, `No commit found for SHA: 6a64675e`. |
| GitHub commit search and PR-triggered workflow lookup | GitHub returned `{"commits":[]}` for each repository-scoped query `"Round 3" "756"`, `"90-test" "Round 7"`, `"47 passes"` and `"two unit failures"`. PR-triggered runs returned `{"workflow_runs":[]}` for `6a64675e`, R7-1 `ab34a79f5f1773df0896d352b3be0f26ade8af84`, R7-5 `0c2d8239b2adb08aa504768c7ea908452482b663` and R8-2 `2d4e884c8214839e109d396dcc555a4278fd390d`. |
| All six Round 7 owning branches and the R8-2 attribution | The searches against `docs/ROUND_7*` at `ab34a79f`, `9cb58b67`, `cacd4f3b`, `ccee2149`, `0c2d8239`, and `2d4d019a` returned zero matches for the 90-test, 47-pass and two-unit-failure attribution. R8-2 records the claim and both unidentified failures. [R8-2][r8-app] |
| Committed named evidence and the supplied bundle | R12-2 and R13-2 trace 753 named results to the [R11-2 inventory][inventory] and the earlier reconstruction results. The supplied bundle cites the historical aggregate. The exact Round 3 selection and the attributed Round 7 command or selection and output were not available among these sources. |

## One configured application scope run

The C1 and C23–C25 closure-scope run used `build/closure-2` at
`7e0dc236041262ccb3efc295efcdd44708b3058a`, Node `v24.22.3` and npm
`11.19.1`. Offline, lockfile-based dependency setup with lifecycle scripts
disabled exited 0 and reported `added 201 packages in 5s`. The test process
started with a clean environment, the validation workflow's format-only
configuration values and telemetry disabled. The committed npm script selected
70 tracked `tests/*.test.ts` files. The one unfiltered `npm test` run exited 0.
No individual failures were reported.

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
ℹ duration_ms 7602.974156
```

A read-only comparison extracted the exact passed names from the existing
runner output and counted duplicate names by occurrence against the committed
R11-2 inventory.

```text
Committed R11-2 inventory: 753 passed names across 70 files
C-2 runner output: 753 passed names
Only in R11-2 inventory: 0
Only in C-2 output: 0
```

The historical Round 3 comparison and the attributed Round 7 partial run
were **NOT RUN** because the original selections remain unavailable. The
closure commit adds this record only. No source or configuration change
required a different verification run. C-1 assigned no separate gate or
build record, configured-scope answer, Round 8 source-account row or
residual Decisions search to C-2.

[c1]: https://github.com/eaglevisiondigital/theboss/blob/7e0dc236041262ccb3efc295efcdd44708b3058a/docs/CLOSURE_1_ESTABLISHMENT.md#comparison-table
[r12-gate]: https://github.com/eaglevisiondigital/theboss/blob/c4dabf65a2d00c369108c2d422bce9c85c655153/docs/ROUND_12_FINAL_GATE.md
[r13-gate]: https://github.com/eaglevisiondigital/theboss/blob/6e09bfb3008842bf02218b1f27eab73c19b868b4/docs/ROUND_13_FINAL_GATE.md
[r12-app]: https://github.com/eaglevisiondigital/theboss/blob/d2990f4a60c6f6eca0973115ae94ffdcd4a25ece/docs/ROUND_12_APP_TEST_SCOPE.md
[r13-app]: https://github.com/eaglevisiondigital/theboss/blob/b82eda1484d90c2934cd8f7a3461cf4f4de6cf25/docs/ROUND_13_APP_TEST_SCOPE.md
[r12-gaps]: https://github.com/eaglevisiondigital/theboss/blob/41ac3e6c90e336c848330dfbba0c1c3fcae3e6bd/docs/ROUND_12_GAP_RECONCILIATION.md
[r13-gaps]: https://github.com/eaglevisiondigital/theboss/blob/9d3e3c4980874281f06a488fa22aff5b98a805ab/docs/ROUND_13_GAP_RECONCILIATION.md
[r7-app]: https://github.com/eaglevisiondigital/theboss/blob/ab34a79f5f1773df0896d352b3be0f26ade8af84/docs/ROUND_7_APP_TEST_RECONCILIATION.md#fresh-application-run
[r7-gate]: https://github.com/eaglevisiondigital/theboss/blob/0c2d8239b2adb08aa504768c7ea908452482b663/docs/ROUND_7_CUMULATIVE_GATE.md#fresh-candidate-run-evidence
[r8-app]: https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md#round-7-opening-state
[inventory]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl
