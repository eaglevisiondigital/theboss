# Round 6 cumulative candidate and final gate

**GATE FAIL.** All reproducible local checks passed. Round 3 equivalence remains unverified because the historical application test manifest, the reported R5-1 replay mismatch, the original preview guard suite, and a compatible signed hosted execution path are unavailable. BOSS is not live and is not processing funds.

## Round 5 closeout on the exact GitHub base

The GitHub head of `build/r5-6-cumulative-candidate` was `8fdde93b796338d9e04c3d598eafe8c3d429650b`. Its [committed gate record](ROUND_5_CUMULATIVE_GATE.md) already records a finished local build and PostgreSQL run at `ba5cf1fc4d8e1c129f421e211762e407ed6a32f2`. The only subsequent change was the record itself. Fresh checks ran on the exact branch head before integration.

| Check | Final outcome |
| --- | --- |
| Application validation | PASS. Typecheck, lint and production compilation passed. 753 tests passed, zero failed and zero skipped. |
| Targeted PostgreSQL replay | PASS. All 138 migrations applied. The eight baseline suites passed 143 assertions, the Decision #67 suite passed 35, and the supplemental local signed-session suite passed 14. |
| Netlify preview | NOT FOUND. R6-2 found no corresponding deployment in the accessible Netlify records and no combined GitHub status on either Round 5 head. The Round 5 record supplies no deploy ID. |
| Bounded preview | R6-2 opened the exact base in shared Cloud Chrome, tab 1, at cloud-local `http://localhost:3000/`. The public landing page returned HTTP 200 and anonymous fundraising redirected to login with HTTP 307. The portal advertised SSH port 22 only and there was no forwarding tool or independent HTTP URL. [Hosted verification](ROUND_6_HOSTED_ACCEPTANCE.md) |

The baseline application check used the repository's format-only CI fixture, a loopback origin, Node 24.22.3, and umask 022 to reproduce the fixture's intended permissions. The database run used the CI-pinned PostgreSQL 17.11 container with networking disabled, the repository bootstrap and type probes, and the suites listed below selected from the local harness. The same isolation and suite selection were used for Round 6.

## R5-1 reported replay mismatch

The [R5-1 record](ROUND_5_BASE_RECONSTRUCTION.md) at `1a713356bc51b1f3dfbb3f8b55682270cf1f846c` reports 753 passing **application tests** and separate passing PostgreSQL totals of 143 baseline and 35 Decision #67 assertions. It contains no 753/754 database replay, failing assertion name, or comparison output. A fresh targeted run on that exact source applied 138 migrations and reproduced 143/143 and 35/35 with zero failures. The supplemental local signed-session suite was added after R5-1. The reported mismatch remains a source gap. Its assertion name, expected and actual values, and defect classification are unknown, and available evidence cannot establish its relationship to the application-test deficit. Resolving it requires the 754-assertion suite identity and original runner output or replay fixture.

## Integrated GitHub heads

| Handoff | Branch | Verified head |
| --- | --- | --- |
| [R6-1 Decisions remainder](ROUND_6_DECISIONS_68_72_REMAINDER.md) | `build/r6-1-decisions-remainder` | `f298790febf1516b8307495a726eecc6a284d926` |
| [R6-2 Hosted acceptance](ROUND_6_HOSTED_ACCEPTANCE.md) | `build/r6-2-hosted-remainder` | `c85b689b6ea505e9fa50bfc0dfbbda2242bf23a9` |
| [R6-3 Engage remainder](ROUND_6_ENGAGE_REMAINDER.md) | `build/r6-3-engage-remainder` | `b234b93eafd5f84b5c1f3798957bd85025cec850` |

The three handoff heads integrated conflict-free at `975850ccccba0e8dd8aba9abb34995c26f9bcbb2`. That integration commit is the tested application and SQL revision. The final record is the only subsequent change.
GitHub returned HTTP 422 for the original Round 3 baseline and the held heads `4b26194` and `60095ba`. The candidate adds no migration or website package. Its migration tree is identical to the exact Round 5 base.

## Final gate against Round 3

| Gate | Round 3 baseline supplied in the bundle | Exact Round 5 candidate rerun | Round 6 candidate |
| --- | ---: | ---: | ---: |
| Application tests | 756 passed | 753 passed, 0 failed, 0 skipped | 753 passed, 0 failed, 0 skipped |
| Typecheck | PASS | PASS | PASS |
| Lint | PASS | PASS | PASS |
| Build | PASS | PASS | PASS |
| Targeted PostgreSQL assertions | 143 passed | 143 passed | 143 passed |
| Decision #67 PostgreSQL assertions | 35 passed | 35 passed | 35 passed |
| Preview guard tests | 4 passed | 0 run | 0 run |
| Signed hosted integration | 9 passed | 0 run | 0 run |
| Supplemental local signed-session SQL | No baseline supplied | 14 passed | 14 passed |

| Targeted PostgreSQL suite | Round 6 passed |
| --- | ---: |
| `phase4b_engage_parity.sql` | 18 |
| `phase4b_engage_video.sql` | 20 |
| `phase5a_engage_pack_two.sql` | 11 |
| `phase6b_engage_widgets.sql` | 7 |
| `phase3a_family_hub.sql` | 12 |
| `phase8a_discounts_discovery.sql` | 17 |
| `global_fundraising_card_economics.sql` | 27 |
| `money_board_grouped_core.sql` | 31 |
| **Baseline suite total** | **143** |
| `decision_67_quarantine.sql` | 35 |
| `round5_signed_sessions.sql` | 14 |

### Regression attribution and named gate failures

There were zero observed Round 6 regressions on executable gates. Both cumulative application replays passed 753 tests with the same set of names and per-name result counts, and the three local SQL groups retained counts of 143, 35 and 14 with no migration changes. R6-1 set the intended mode on a deliberately unsafe synthetic file in a private fixture directory. At the workspace's default umask 077 the exact R5-6 base can fail `operator retrieval admits finite payment denial schema and denies unprotected exports` in `payment-diagnostics.test.ts`, because the test's requested mode 0644 becomes 0600. The test passes on R6-1 and on the integration at default umask. R6-2 and R6-3 add verification records only. The cumulative diff changes no visual component or style.

1. **Round 3 application-test equivalence.** The three-test deficit was already present at R5-1, which reported 753 against 756. Both current runs have zero failures and zero skips. The original baseline `6a64675e` returned GitHub HTTP 422 and neither its manifest nor a per-test record is present in the fetched branch histories. This leaves the three test names, suites and removed/renamed/gated/failing classification unverified. Nothing in the Round 6 handoff diffs introduces the deficit.
2. **R5-1 replay equivalence.** The bundle's 753/754 database result cannot be reproduced or reconciled from the available suite and record, which show 143 and 35 passing PostgreSQL assertions. The unnamed mismatch is carried from R5-1 as described above.
3. **Preview guards.** NOT RUN, 0/4. The original Round 3 preview configuration and test suite are missing from the reconstructed baseline. A public anonymous smoke request supplies no guard-test result.
4. **Signed hosted integration.** NOT RUN, 0/9. [R6-2](ROUND_6_HOSTED_ACCEPTANCE.md) records the missing Round 3 issuer and compatible isolated backend, the egress proxy's HTTP 403, no independent HTTP forwarding, and the eleven individually named reconstructed business checks blocked before a signed application request. The local signed-session SQL and economic separation checks completed on synthetic fixtures. The nine historical hosted assertion names and positive hosted evidence remain unavailable.

The gate verdict reflects missing required evidence for the Round 3 equivalence target. All locally executable gates passed.
