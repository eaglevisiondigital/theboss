# Round 12 application test scope

BOSS is not live and is not processing funds.

## Round 11 establishment

GitHub showed `build/r11-2` at `7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2`
and `build/r12-1` at `196ecd92ce57acc1cb2388f95dca3337bcb1ae28` before
`build/r12-2` was created. R12-1 established the Round 11 gate statement
and confirmed the application item from R11-2's owning record. The owning
record's closing table reads as follows. [R11-2 scope][r11-app] · [R12-1 establishment][r12-establishment]

> | Arithmetic entry | Disposition | Exact remainder |
> | --- | --- | --- |
> | First | OPEN finding. Historical test file and name unestablished. | R11-2 needs the original Round 3 named inventory or original per-test runner output with its selection to match this row. |
> | Second | OPEN finding. Historical test file and name unestablished. | R11-2 needs the same historical source to establish the entry and its disposition. |
> | Third | OPEN finding. Historical test file and name unestablished. | R11-2 needs the same historical source to establish the entry and its disposition. |

## Reconciliation and exact remainder

The checks below compared the current full scope to the oldest available
named evidence and searched for the Round 3 comparison input.

| Source or check | Result |
| --- | --- |
| `build/r11-2` at `7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2`, [owning inventory][r11-inventory] | Recomputed 753 unique file, exact test name and outcome tuples across 70 files. The sorted tuple and count digest is `0ab6be9323853e1a57b8508d49ae14327927edfc60101a926ea8e5218b4373ad`, equal to the R11-2 record. |
| `build/r7-1-app-test-reconciliation` at `ab34a79f5f1773df0896d352b3be0f26ade8af84`, [named scope evidence][r7-app] | The same digest is recorded for the reconstructed R5-1, R5-6 and R6-4 runs. This identifies the collected tests as far back as the Round 5 reconstruction. |
| R11-2 to R12-1 and fresh R12-2 runner output | `git diff --quiet` exited 0 with empty output for `apps/platform` and `.github/workflows/platform-validation.yml`. Comparing the fresh Node spec reporter's exact passed-name multiset to the 753 names in R11-2's inventory reported `Previous names total: 753; current names total: 753` and `Only in the previous run: 0; only in the current run: 0`. |
| `build/r5-1-base-reconstruction` at `1a713356bc51b1f3dfbb3f8b55682270cf1f846c`, [reconstruction][r5-base], and `build/r6-4-cumulative-candidate` at `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db`, [gate evidence][r6-gate] | Both preserve the 756-pass historical aggregate and identify the current collection as 753. R6-4 records the HTTP 422 for the original Round 3 head and the unavailable inventory. |
| GitHub heads, tags and PR heads, fetched commit and path history, and supplied Round 12 file | `git ls-remote` found zero refs matching `6a64675e` or a BOSS Round 3 ref. The fetched commit-subject and path searches, and a document search for `6a64675e`, found successor records and the R11 inventory. The attachment supplies the aggregate and historical candidate identifier. The original named selection and output remain unavailable across these sources. |

The baseline remains **756 historical passes**, with failed and skipped
counts unavailable. An individual disposition requires an identified test.
Each entry below remains a supply finding with owner **ENGINEER**. The row
numbers represent the arithmetic difference.

| Baseline entry | Round 12 finding | Evidence required to close |
| --- | --- | --- |
| First | Historical file and test name unidentified. | Recover the original Round 3 named inventory and selection, or original per-test runner output and its exact selection. Match the entry to the current inventory and record its disposition. |
| Second | Historical file and test name unidentified. | Match the second unresolved entry using the same original runner evidence and record its disposition. |
| Third | Historical file and test name unidentified. | Match the third unresolved entry using the same original runner evidence and record its disposition. |

The separate attributed 90-test run remains open for historical attribution.
R7-1 and R7-5 record the configured full scope as 753 passed, zero failed
and zero skipped. R8-2 and R11-5 identify the original 90-test invocation or
selection and named output for both attributed unit failures as the missing
evidence. The fresh Round 12 configured full run is quoted below.
[R7-1 full run][r7-app] · [R7-5 full run][r7-gate] · [R8-2 attribution][r8-app] · [R11-5 closing table][r11-gaps]

## Fresh full application run

The run used `build/r12-2` at exact source
`196ecd92ce57acc1cb2388f95dca3337bcb1ae28`, Node `v24.22.3`, npm
`11.19.1`, umask 022 and a clean process environment with the workflow's
format-only fixtures, a loopback application origin and disabled Next.js
telemetry. The first `npm ci --ignore-scripts --no-audit --no-fund`
attempt exited 254 because npm could not write the default cache. The
same command with a writable workspace cache exited 0 and reported
`added 201 packages in 7s`. The configured glob selects 70 files.
`npm run validate` invokes the same unfiltered `npm test` command in the
platform workflow. [Package test script][package] · [Platform workflow][workflow]

`npm test` exited 0. No individual failures were reported.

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
ℹ duration_ms 16382.917257
```

| Scope | Round 3 baseline retained | Round 12 configured full scope |
| --- | --- | --- |
| Application tests | 756 passed. Failed and skipped counts unavailable. | 753 passed, 0 failed, 0 skipped across 70 files. Three historical baseline identities remain open. |

This commit adds the scope record only. R12-1's build record at
`196ecd92ce57acc1cb2388f95dca3337bcb1ae28` applies to the identical app
and validation-workflow tree. [R12-1 build evidence][r12-build]

[r11-app]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_SCOPE.md#closing-disposition
[r11-inventory]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl
[r12-establishment]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md#per-item-restatement
[r7-app]: https://github.com/eaglevisiondigital/theboss/blob/ab34a79f5f1773df0896d352b3be0f26ade8af84/docs/ROUND_7_APP_TEST_RECONCILIATION.md#fresh-application-run
[r5-base]: https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md
[r6-gate]: https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md
[r7-gate]: https://github.com/eaglevisiondigital/theboss/blob/0c2d8239b2adb08aa504768c7ea908452482b663/docs/ROUND_7_CUMULATIVE_GATE.md#fresh-candidate-run-evidence
[r8-app]: https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md
[r11-gaps]: https://github.com/eaglevisiondigital/theboss/blob/91a5f449cdc67ee613e6a5221c39ce219d2c4763/docs/ROUND_11_GAP_RECONCILIATION.md
[package]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/apps/platform/package.json#L17-L18
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/.github/workflows/platform-validation.yml#L85-L105
[r12-build]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md
