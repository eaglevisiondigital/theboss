# Round 7 application test reconciliation

BOSS is not live and is not processing funds.

## Three-test delta

The Round 3 target is 756 passing application tests. The fresh Round 6 candidate run reports 753 passing tests. The three rows below account for the numerical difference only. The source records supply no ordering or identities for those rows.

| Baseline count difference | Closing disposition | Suite, test name and cause |
| --- | --- | --- |
| 1 of 3 | FINDING against the Round 6 gate record | No suite or test name can be established. The historical source supplies a total without a named inventory, and the local comparison of pushed Round 5 and Round 6 trees identifies no disappearing test. The record cannot support a REMOVED, RENAMED, GATED or FAILING classification. |
| 2 of 3 | FINDING against the Round 6 gate record | No suite or test name can be established. The historical source supplies no old-to-new identity or test selection record. The current inventories agree by file and name and provide no evidence for classifying this row. |
| 3 of 3 | FINDING against the Round 6 gate record | No suite or test name can be established. The historical source supplies no per-test output to compare with the fresh candidate run, which has zero failures and zero skips. The record cannot establish this row's classification. |

The evidence does not establish whether any of the three represents a genuine loss of coverage or which behavior it would affect. Round 3 equivalence remains unverified. Closing the delta requires the Round 3 application-test manifest or the original runner output with suite and test names and its test selection configuration.

## Alternate source route

Cloned the pushed repository and enumerated `apps/platform/tests` locally from the R5-1 reconstruction, the Round 5 cumulative candidate, and the Round 6 cumulative candidate. The baseline side uses the Round 3 aggregate reproduced in the [R5-1 reconstruction record](ROUND_5_BASE_RECONSTRUCTION.md) and the [R6-4 gate record](ROUND_6_CUMULATIVE_GATE.md). No original Round 3 named application-test inventory was located in the cloned remote branch histories. A repository-scoped GitHub issue search for the historical SHA and commit search for Round 3 cumulative records returned no matches. The earlier commit-resolution request was not repeated.

The candidate side uses the fresh run on `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` and the [R6-1 record](ROUND_6_DECISIONS_68_72_REMAINDER.md) at `f298790febf1516b8307495a726eecc6a284d926`. R6-1's documented diagnostics failure concerned an intentionally unprotected fixture masked by umask. The verified R6-1 fix retains the same test name and count. The only three test files modified over the comparison range were `discounts-discovery.test.ts`, `money-board.test.ts` and `payment-diagnostics.test.ts`. Their diffs retain their test names and test registrations.

## Fresh application run

Ran `npm test` on the pushed Round 6 consolidation code with Node v24.22.3, the repository's format-only CI fixtures and a loopback application origin. The run exited successfully.

```text
ℹ tests 753
ℹ suites 0
ℹ pass 753
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

A separate Node test reporter captured test events from the same `tests/*.test.ts` runner with `--test-concurrency=4`. Each inventory counts events by the relative test file, exact test name and outcome. R5 runs used umask 0022 as documented by R6-4. The R6 run used umask 0077.

| GitHub source | Tested head | Files with named tests | Passed | Failed | Skipped |
| --- | --- | ---: | ---: | ---: | ---: |
| `build/r5-1-base-reconstruction` | `1a713356bc51b1f3dfbb3f8b55682270cf1f846c` | 70 | 753 | 0 | 0 |
| `build/r5-6-cumulative-candidate` | `8fdde93b796338d9e04c3d598eafe8c3d429650b` | 70 | 753 | 0 | 0 |
| `build/r6-4-cumulative-candidate` | `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` | 70 | 753 | 0 | 0 |

The runner emitted this aggregate on each revision.

```json
{"summary":{"tests":753,"failed":0,"passed":753,"cancelled":0,"skipped":0,"todo":0,"topLevel":753,"suites":0},"success":true}
```

Both comparisons returned zero entries present on only one side. All three inventories gave the same SHA-256, `0ab6be9323853e1a57b8508d49ae14327927edfc60101a926ea8e5218b4373ad`, computed from UTF-8 compact JSON of the sorted list of pairs consisting of the three-field test identity and outcome tuple and its occurrence count.
