# Round 13 application test scope

BOSS is not live and is not processing funds.

## Round 12 establishment

GitHub advertised `build/r12-2` at `d2990f4a60c6f6eca0973115ae94ffdcd4a25ece`
and `build/r13-1` at `786bbd98afabbe928364fe6d1520294a2549fec6` before
`build/r13-2` branched from the latter. R13-1's gate establishment confirms
the historical application gap against the R12-2 record. R12-2 reported
753 passed, 0 failed and 0 skipped across 70 files, and left these three
baseline entries open. Its closing table reads as follows.
[R12-2 scope record][r12] · [R13-1 gate establishment][r13-gate]

> | Baseline entry | Round 12 finding | Evidence required to close |
> | --- | --- | --- |
> | First | Historical file and test name unidentified. | Recover the original Round 3 named inventory and selection, or original per-test runner output and its exact selection. Match the entry to the current inventory and record its disposition. |
> | Second | Historical file and test name unidentified. | Match the second unresolved entry using the same original runner evidence and record its disposition. |
> | Third | Historical file and test name unidentified. | Match the third unresolved entry using the same original runner evidence and record its disposition. |

## Reconciliation

| Search or comparison | Observed result |
| --- | --- |
| GitHub heads, tags, and pull-request heads | `git ls-remote` advertised 137 refs. Zero advertised refs identified `6a64675e`. The BOSS Round 2 and Round 5 reconstruction refs were present, with no BOSS Round 3 candidate ref. |
| GitHub commit and PR-triggered workflow runs for `6a64675e` | Commit lookup returned HTTP 422 with `No commit found for SHA: 6a64675e`. Workflow-run lookup returned an empty list. |
| GitHub repository commit and issue/PR queries | Commit search for `"Round 3" "756"` and issue/PR search for `"6a64675e" OR "756" "Round 3"` returned zero results. |
| Fetched history of GitHub heads and pull-request heads | Commit-subject search for the candidate identifier, 756-count application results and Round 3 application or cumulative-gate subjects returned no matches. Tracked path search under `docs`, `apps/platform/tests` and `.github/workflows` found the Round 11 JSONL inventory as the only matching named result artifact. A search of current tracked records found successor accounts of the historical aggregate. |
| Round 5 reconstruction and Round 6–7 app checks | The R5-1 record at `1a713356bc51b1f3dfbb3f8b55682270cf1f846c` and R6-4 record at `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` preserve the 756 historical passes. R7-1 records identical named runs for the R5-1 reconstruction, the R5-6 candidate `8fdde93b796338d9e04c3d598eafe8c3d429650b` and the R6-4 candidate. [R5-1][r5] · [R6-4][r6] · [R7-1][r7] |
| Round 11 named inventory and Round 13 configured run | The independent digest below matches R7-1, R11-2 and R12-2. The fresh spec reporter's passed-name multiset matches the committed R11-2 inventory. The R11-2 and R13-2 tested source trees have identical test, package manifest and lockfile paths. The R12-2 and R13-2 source trees also have identical `apps/platform` and validation workflow paths. [R11-2 inventory][inventory] · [R12-2][r12] |

The digest covers compact UTF-8 JSON of the sorted file, exact test name and
Node outcome tuples with their occurrence counts. The names comparison
counts duplicate names by occurrence.

```text
Named inventory: 753 unique tuples, 70 files, SHA-256 0ab6be9323853e1a57b8508d49ae14327927edfc60101a926ea8e5218b4373ad
Previous names total: 753; current names total: 753
Only in the previous run: 0; only in the current run: 0
```

| Baseline entry | Round 13 closing state | Exact outstanding evidence and owner |
| --- | --- | --- |
| First | **OPEN FINDING.** File and test name unidentified, as cited in R12-2 and confirmed by the searches above. | **ENGINEER**, app scope. Recover the original Round 3 named inventory and exact selection, or original per-test runner output and exact selection, and compare to the current named scope to identify and dispose of the first missing entry. |
| Second | **OPEN FINDING.** File and test name unidentified, as cited in R12-2 and confirmed by the searches above. | **ENGINEER**, app scope. The same original source is needed to identify and dispose of the second missing entry. |
| Third | **OPEN FINDING.** File and test name unidentified, as cited in R12-2 and confirmed by the searches above. | **ENGINEER**, app scope. The same original source is needed to identify and dispose of the third missing entry. |

The entries account for the arithmetic difference. Their order and
individual identities are unavailable. The evidence supports no baseline
correction. Round 3 equivalence remains open against 756 historical passes.

## Fresh full-scope run

The run used `build/r13-2` at exact source
`786bbd98afabbe928364fe6d1520294a2549fec6` with Node `v24.22.3`, npm
`11.19.1`, umask 022, a clean process environment, format-only synthetic
Supabase settings, a loopback application origin and disabled Next.js
telemetry. `npm ci --offline --ignore-scripts --no-audit --no-fund`
exited 0 and reported `added 201 packages in 7s`. The package's unfiltered
script selected all 70 tracked `tests/*.test.ts` files. The platform
workflow invokes the same script through `npm run validate`.
[Package test script][package] · [Platform workflow][workflow]

`npm test` exited 0. The runner reported zero individual failures.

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
ℹ duration_ms 19878.488276
```

| Scope | Round 3 baseline retained | Round 13 configured full scope |
| --- | --- | --- |
| Application tests | 756 passed. Failed and skipped counts unavailable. | 753 passed, 0 failed, 0 skipped across 70 files. Three historical baseline identities remain open. |

This commit adds the scope record only. R13-1's build record at
`786bbd98afabbe928364fe6d1520294a2549fec6` covers the unchanged app and
validation-workflow trees. [R13-1 build record][build]

[r12]: https://github.com/eaglevisiondigital/theboss/blob/d2990f4a60c6f6eca0973115ae94ffdcd4a25ece/docs/ROUND_12_APP_TEST_SCOPE.md
[r13-gate]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_R12_ESTABLISHMENT.md#six-historical-evidence-gaps
[r5]: https://github.com/eaglevisiondigital/theboss/blob/1a713356bc51b1f3dfbb3f8b55682270cf1f846c/docs/ROUND_5_BASE_RECONSTRUCTION.md
[r6]: https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md
[r7]: https://github.com/eaglevisiondigital/theboss/blob/ab34a79f5f1773df0896d352b3be0f26ade8af84/docs/ROUND_7_APP_TEST_RECONCILIATION.md
[inventory]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl
[package]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/apps/platform/package.json#L17-L18
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/.github/workflows/platform-validation.yml#L85-L105
[build]: https://github.com/eaglevisiondigital/theboss/blob/786bbd98afabbe928364fe6d1520294a2549fec6/docs/ROUND_13_BUILD_RECORD.md
