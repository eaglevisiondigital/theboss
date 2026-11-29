# Round 8 application test scope and failure attribution

BOSS is not live and is not processing funds.

## Round 7 opening state

The opening brief attributes a 90-test scope with 47 passes and two failing unit tests to Round 7. The committed Round 7 candidate record documents a different run. At `0c2d8239b2adb08aa504768c7ea908452482b663`, [R7-5](ROUND_7_CUMULATIVE_GATE.md#fresh-candidate-run-evidence) quotes the unfiltered `npm run validate` with 753 application tests passed, zero failed and zero skipped. [R7-1](ROUND_7_APP_TEST_RECONCILIATION.md#fresh-application-run), at `ab34a79f5f1773df0896d352b3be0f26ade8af84`, independently quotes 753 passed, zero failed and zero skipped on the Round 6 base. [R7-2](ROUND_7_DB_REPLAY.md#current-repository-replay), at `9cb58b67d548f07d91931e0a798dba1dbd59ce9b`, gives a separate PostgreSQL projector inventory failure. It supplies no application unit failure.

I checked the six Round 7 handoff documents at the GitHub-verified heads, the package scripts and the workflow on the candidate. No source supplied the attributed partial run's command, filter, runner output, owning handoff, or either failing test's identity. The committed Round 7 run therefore establishes the full current application run. The attributed partial run cannot be classified as a subset, smoke run or mis-scoped run without its selection evidence. Exact reproduction of the attributed scope was **NOT RUN** because the command or selected file and test list was unavailable.

| Attributed failure | Test identity, output and cause | Disposition |
| --- | --- | --- |
| First unit failure | Unavailable. No suite, file, test name or failure output appears in the Round 7 records. A defect or environment classification requires that evidence. | OPEN supply gap. Supply the original run output or exact selection so the failure can be identified and diagnosed. |
| Second unit failure | Unavailable. No suite, file, test name or failure output appears in the Round 7 records. A defect or environment classification requires that evidence. | OPEN supply gap. Supply the original run output or exact selection so the failure can be identified and diagnosed. |

No test or implementation changes were made. Neither missing identity qualifies as a named gate exception.

## Full application run

The package's `npm test` expands to `node --import tsx --test tests/*.test.ts`. The glob matched 70 files. The GitHub platform workflow calls `npm run validate`, which invokes the same unfiltered test command between lint and build. The Round 3 equivalence target is 756 passing application tests. The PostgreSQL assertion suite, supplemental Decision #67 assertions, historical database replay, preview guards and signed hosted assertions are separate checks.

Executed `npm test` in `apps/platform` at `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` using Node `v24.22.3`, npm `11.19.1`, the workflow's format-only fixture key and URL, a loopback app origin and umask 022. Exit code was 0.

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
ℹ duration_ms 10992.952894
```

| Scope | Round 3 baseline | Round 8 R8-2 run | R8-5 reconciliation |
| --- | --- | --- | --- |
| Full application suite | 756 passed | 753 passed, 0 failed, 0 skipped | OPEN. Three count-difference rows remain findings because the historical named manifest and selection are unavailable. |

The run reported no failing tests. It leaves the same three-test numerical difference documented by R7-1. A historical named inventory or original runner output and selection is needed to attribute each difference. The R8-1 build record is `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30`.
