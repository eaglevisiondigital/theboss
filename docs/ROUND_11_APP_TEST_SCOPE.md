# Round 11 application test scope

BOSS is not live and is not processing funds.

## Round 10 establishment

GitHub advertised `build/r10-2` at `f8baa509b0b174792692584e7ad11a6f54203994`
and the consolidated `build/r11-1` at `773f621ddaf2454183cb405266134b39d31ef238`.
The latter is this handoff's exact tested source. Its gate establishment
confirms R10-2's finding and cites the source record that governs it.
[R11-1 gate establishment][r11-initial] · [R10-2 owning record][r10-app]

R10-2 reported the three entries as unidentified. Its closing table and
qualification read as follows.

> | Entry | State | Exact remainder and owner |
> | --- | --- | --- |
> | First arithmetic entry | OPEN supply gap | Identity and disposition unavailable. To reconcile this entry, R10-2 needs the Round 3 named test inventory and its selection, or original runner output with per-test identities and the original selection. |
> | Second arithmetic entry | OPEN supply gap | Identity and disposition unavailable. The same historical source is necessary to match this entry to the current scope. R10-2 owns the reconciliation. |
> | Third arithmetic entry | OPEN supply gap | Identity and disposition unavailable. The same historical source is necessary to match this entry to the current scope. R10-2 owns the reconciliation. |
>
> The row numbers count the aggregate difference. No test ordering, failure
> identity or defect classification is supported by the available records.

## Fresh full-scope run

The package script resolves to `node --import tsx --test tests/*.test.ts`.
`npm run validate` invokes that same unfiltered script in the platform
workflow. The shell expanded the test glob to 70 files, matching the Git
tree. The run in `apps/platform` used Node `v24.22.3`, npm `11.19.1`,
umask 022, a clean process environment with the workflow's format-only
fixture settings, a loopback application origin and disabled Next.js
telemetry. `npm ci --ignore-scripts --no-audit --no-fund` exited 0 and
reported `added 201 packages in 8s`. The configured `npm test` exited 0.
[Package manifest][package] · [Platform workflow][workflow]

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
ℹ duration_ms 12057.599351
```

| Scope | Round 3 baseline retained | Round 11 run |
| --- | --- | --- |
| Application tests | 756 passed. Failed and skipped counts unavailable. | 753 passed, 0 failed, 0 skipped across 70 files. |

This branch adds the scope record and runner inventory. The build evidence
for the underlying application is R11-1's committed record at
`773f621ddaf2454183cb405266134b39d31ef238`. [Round 11 build record][r11-build]

## Named collection and source reconciliation

A separate run of `node --import tsx --test --test-concurrency=4` selected
the identical `tests/*.test.ts` glob and used a Node test-event reporter.
The reporter wrote each individual test result as a JSON array containing
the package-relative file, exact test name and outcome. The last line is
the runner's global summary. It exited 0 and emitted 753 unique test
identities across 70 files. The complete file is the direct reporter
output. [R11-2 runner inventory](ROUND_11_APP_TEST_INVENTORY.jsonl)

```jsonl
["tests/achievements.test.ts","achievement commands reject forged authority, formula and unknown actions","pass"]
["tests/achievements.test.ts","historical revisions can be refreshed without rewriting definition history","pass"]
["tests/achievements.test.ts","finite definition parser closes formula and SVG fields","pass"]
{"summary":{"tests":753,"failed":0,"passed":753,"cancelled":0,"skipped":0,"todo":0,"topLevel":753,"suites":0},"success":true}
```

For comparison with R7-1, the 753 output rows were counted by the tuple
of file, exact name and Node event type `test:pass`. Serializing the
sorted tuple/count pairs as compact UTF-8 JSON gave SHA-256
`0ab6be9323853e1a57b8508d49ae14327927edfc60101a926ea8e5218b4373ad`.
That exactly matches the named outcome inventories R7-1 ran and recorded
for `build/r5-1-base-reconstruction` at
`1a713356bc51b1f3dfbb3f8b55682270cf1f846c`,
`build/r5-6-cumulative-candidate` at
`8fdde93b796338d9e04c3d598eafe8c3d429650b`, and
`build/r6-4-cumulative-candidate` at
`aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db`. [R7-1 inventory evidence][r7-app]

The tree comparison covered the tests, package manifest, lockfile and
platform validation workflow. R5-1 differs only in
`discounts-discovery.test.ts`, `money-board.test.ts` and
`payment-diagnostics.test.ts`. Their diffs preserve the individual
registrations while modifying assertions or setup. R5-6 differs only in
the payment diagnostics fixture setup. R6-4, R7-5, R8-1, R8-6, R9-1,
R10-1, R10-2 and R10-6 each returned empty scoped diffs against the tested
source. The result establishes test identity back to the earliest
published reconstruction and leaves the pre-reconstruction baseline
unmapped. [R5 Discounts edit][r5-discounts] · [R5 Money Board edit][r5-board] · [R6 diagnostics edit][r6-diagnostics]

The historical source checks produced the following evidence.

| Search | Result |
| --- | --- |
| R5-1 base reconstruction and R5-6 gate | 756 historical passes beside the separate 753-pass reconstruction. These records supply the target as a count and describe the original Round 3 evidence gap. [R5-1][r5-base] · [R5-6][r5-gate] |
| R6-4 gate and R7-1 reconciliation | R6-4 attributes the difference to an already-existing evidence gap and records the unavailable historical manifest. R7-1 reports no original inventory after searching the fetched histories and GitHub. Its named comparison begins at the R5-1 reconstruction. [R6-4][r6-gate] · [R7-1][r7-app] |
| R8-2, R9-2 and R10-2 scope records | Each quotes 753 passed, zero failed and zero skipped and records the missing baseline identities. R8-2 and R9-2 also document the absence of the attributed 90-test invocation, selection and two failure identities. [R8-2][r8-app] · [R9-2][r9-app] · [R10-2][r10-app] |
| GitHub refs and fetched Git objects | The GitHub heads, tags and PR heads advertise no BOSS Round 3 candidate ref. Commit-subject search for the Round 3 cumulative gate, `6a64675e` and the 756-test count supplied zero matching commits. Tracked path and record text searches for Round 3, test manifests, runner output, the SHA and the count yielded the successor records and no Round 3 named runner list. |
| GitHub repository searches and Actions | The GitHub connector returned empty results for the commit search `"Round 3" "756"` and the issue/PR search `"6a64675e" OR "756" "Round 3"`. The Actions runs query for historical source `6a64675e` returned `Forbidden`, so it supplied no CI evidence. |
| Supplied Round 11 attachment and available task files | The attachment identifies the 756-pass target and historical candidate. The available task files include no original Round 3 runner inventory or exact selection. |

## Closing disposition

The baseline remains 756 historical passes. The gap is a record finding
about a missing historical comparison input. The current run has zero
individual failures. The three rows represent the difference in counts
with no established order or identities.

| Arithmetic entry | Disposition | Exact remainder |
| --- | --- | --- |
| First | OPEN finding. Historical test file and name unestablished. | R11-2 needs the original Round 3 named inventory or original per-test runner output with its selection to match this row. |
| Second | OPEN finding. Historical test file and name unestablished. | R11-2 needs the same historical source to establish the entry and its disposition. |
| Third | OPEN finding. Historical test file and name unestablished. | R11-2 needs the same historical source to establish the entry and its disposition. |

The records support no evidence-based removal, restoration or named
collection cause for any row. The configured full scope is established by
the run above. Historical attribution of the separate 90-test scope still
requires its original command or selection and named output for both
attributed failures. [R10-2 historical remainder][r10-app] · [R8-2 attribution][r8-app]

[r11-initial]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/docs/ROUND_11_R10_ESTABLISHMENT.md#per-item-restatement
[r11-build]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/docs/ROUND_11_BUILD_RECORD.md
[r10-app]: https://github.com/eaglevisiondigital/theboss/blob/f8baa509b0b174792692584e7ad11a6f54203994/docs/ROUND_10_APP_TEST_SCOPE.md
[package]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/apps/platform/package.json#L17-L18
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/.github/workflows/platform-validation.yml#L101-L105
[r5-base]: https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md
[r5-gate]: https://github.com/eaglevisiondigital/theboss/blob/8fdde93b796338d9e04c3d598eafe8c3d429650b/docs/ROUND_5_CUMULATIVE_GATE.md
[r5-discounts]: https://github.com/eaglevisiondigital/theboss/commit/09865b096024752b1b9c824b317e4f8489b38d9b
[r5-board]: https://github.com/eaglevisiondigital/theboss/commit/d4d301e7780c63c3783df51c1fb14ac2a39697e1
[r6-diagnostics]: https://github.com/eaglevisiondigital/theboss/commit/f298790febf1516b8307495a726eecc6a284d926
[r6-gate]: https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md
[r7-app]: https://github.com/eaglevisiondigital/theboss/blob/ab34a79f5f1773df0896d352b3be0f26ade8af84/docs/ROUND_7_APP_TEST_RECONCILIATION.md#fresh-application-run
[r8-app]: https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md
[r9-app]: https://github.com/eaglevisiondigital/theboss/blob/5db8a9c1d37969acf8c4ff14541cc0a6b6fc7cf1/docs/ROUND_9_APP_TEST_SCOPE.md
