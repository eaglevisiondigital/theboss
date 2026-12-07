# Round 12 per-item remainder verification

BOSS is not live and is not processing funds.

## Round 11 records and lineage

GitHub advertised all eight Round 11 refs in the table. I read the owning
records at the advertised commits, then compared R11-5's closing table and
R11-6's gate against them. R11-6's tested commit
`4743bdebe8c16c06c878a140be285bb6baa984be` precedes its evidence-only tip
`ebd6ae41512972e51f7f6fc175786a36e4e314f5`. The tip adds
`docs/ROUND_11_FINAL_GATE.md` and `docs/ROUND_11_DAVID_INPUT.md`. Git
ancestry places R11-1 through R11-5 in both the R11-6 tip and the verified
R12-1 base `196ecd92ce57acc1cb2388f95dca3337bcb1ae28`. It places neither preparation in those lines.

| GitHub branch | Advertised SHA | Owning record |
| --- | --- | --- |
| `build/r11-1` | `773f621ddaf2454183cb405266134b39d31ef238` | [Build][r11-build] and [record establishment][r11-establishment] |
| `build/r11-2` | `7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2` | [Application scope][r11-app] and [named runner inventory][r11-inventory] |
| `build/r11-3` | `5ee569af619997aaca9d3a44ca4fa76d3e245595` | [SQL and historical replay][r11-sql] and [projector decision][r11-projector] |
| `build/r11-3-approval-lands` | `042308b9b98a87955ce5cac63c171dee57c87c10` | [Approval preparation][approval] |
| `build/r11-3-approval-denied-or-absent` | `05c297aef5693a8cc41da894711adc50753de383` | [Denial or absence preparation][withdrawal] |
| `build/r11-4` | `f8abecd320b4e3ae7ba0d9247705014e53fcec7a` | [Execution][r11-preview], [platform designation][r11-platform], and [bossplus designation][r11-bossplus] |
| `build/r11-5` | `91a5f449cdc67ee613e6a5221c39ce219d2c4763` | [Per-item closing table][r11-remainders] |
| `build/r11-6` | `ebd6ae41512972e51f7f6fc175786a36e4e314f5` | [Final gate][r11-gate] and [David record][r11-david], established by [R12-1][r12-establishment] |

R11-5 recorded three closed rows and eight open rows. The four historical
gaps were open. R11-6's verdict, count and ownership for those gaps agree
with the owning records. R12-1's establishment governs Decisions #68–#72.
[R11-5 closing table][r11-remainders] [R11-6 final gate][r11-gate]
[R12-1 establishment][r12-establishment]

## Four historical gaps

| Item | R11-5 closing state | Verification against Round 11 owning records |
| --- | --- | --- |
| Three application baseline entries | **OPEN**, original identities and selection missing. | R11-2's full run reported 753 passed, 0 failed, and 0 skipped. I independently checked the committed JSONL, which contains 753 distinct test outcomes across 70 files. Recomputing the Round 7 tuple/count digest produced `0ab6be9323853e1a57b8508d49ae14327927edfc60101a926ea8e5218b4373ad`. The Round 3 baseline is still 756. [R11-2][r11-app] [Inventory][r11-inventory] [R7-1 computation][r7-app] |
| Historical 754-assertion DB replay and mismatch | **OPEN, NOT RUN**, exact selection or equivalent manifest, harness and synthetic fixtures missing. | R11-3's source audit confirms the missing inputs and that no historical mismatch was measured. Its separate current candidate replay reported 12,882 passes before the projector assertion stopped the fail-fast run. The two excluded preparations recorded 40 and 4 focused passes respectively and reached a later missing-index assertion in full runs. [R11-3][r11-sql] [Approval record][approval] [Denial or absence record][withdrawal] |
| Four original preview guards | **OPEN, NOT RUN**, 0/4. | R11-4 establishes missing case identities, expectations and runner/configuration. It separately executed 4/4 current local gate checks per surface and 2/2 additional controls. An eventual hosted run needs the platform preview's owner-only candidate host. [R11-4 execution][r11-preview] [Platform package][r11-platform] |
| Nine original signed hosted assertions | **OPEN, NOT RUN**, 0/9. | R11-4 identifies Org A versus Org B denial, merchant versus guardian, household and youth denial, and the separate-balance case by subject. Six case definitions remain unavailable. The historical runner and exact roles, expectations and fixtures also remain missing, including the signed financial workflow and reviewed synthetic hosted seed. Local synthetic fixture checks returned 6/6 and financial SQL 27/27. The separate current 0/2 signed pack requires the designated platform managed issuer and verified synthetic fixtures. [R11-4 execution][r11-preview] [Platform package][r11-platform] |

The Round 12 brief describes the hosted assertions as waiting on the two
designations. The owning evidence identifies additional engineering input
gaps for the **historical** four guards, nine signed assertions and original
route suite. The **current** prepared hosted packs carry the specifically
named pending designations. The final table reflects both states.
[R11-4 itemized evidence][r11-preview] [R12-4 execution][r12-preview]

## Build and application scope verification

R11-1's single committed build record at
`773f621ddaf2454183cb405266134b39d31ef238` ran on
`36dccb2c0a92862d8420c6bf577e8338ff8d1387`. The only intervening paths are
the build record and source establishment under `docs/`. It records each
step exiting zero, in order, with the following output excerpts. R12-1
records the Round 12 build separately. [R11-1 build][r11-build]
[R12-1 build][r12-build]

```text
> next typegen && tsc --noEmit
Generating route types...
✓ Types generated successfully
> eslint . --max-warnings=0
✓ Generating static pages using 4 workers (17/17) in 303ms
```

The current platform package sets `npm test` to
`node --import tsx --test tests/*.test.ts`. Its `validate` script calls that
test script unfiltered. The CI workflow runs `npm run validate` in
`apps/platform`. Independent Git tree enumeration returned exactly 70 files
matching `apps/platform/tests/*.test.ts`. The Round 12 owning full-scope
record is [R12-2][r12-app]. [Package][package] [Workflow][workflow]

R8-2 records the attributed 90 tests, 47 passes, and two unit failures as
opening-brief figures. R7-1 and R7-5 each quote the actual configured full
run as 753 passed, 0 failed, and 0 skipped. I searched the six Round 7
owning records at their remote commits and found no attributed original
invocation, filter, runner output or named unit failure. Searches of the
fetched commit subjects and repository documentation produced the later
attribution records only. GitHub searches for `"90-test" "Round 7"` and
`"47 passes"` each returned `{"commits":[]}`. GitHub's
pull-request-triggered workflow queries for the R7-1 and R7-5 heads each
returned `{"workflow_runs":[]}`. The supplied bundle contains no original
selection or output. Exact replay of the attributed 90-test run remains
**NOT RUN** for those missing inputs. [R7-1][r7-app] [R7-5][r7-gate]
[R8-2 attribution][r8-app] [R11-2 scope][r11-app]

## Independent foreign-key index finding

R11-5 and R11-6 carried the later 11-index finding from both excluded
preparations. **CLOSED for index coverage.** R12-3's verified source
`133104fe5bad1393566214b5854ad17b09ecf706` adds the independent index
migration. Its disposable catalog probe reported 11 missing rows on
R12-1 and zero after the migration. The unchanged focused security file
reported 74 passing assertions with the published approval preparation
overlaid in scratch and 45 with the published withdrawal preparation
overlaid in scratch. Neither preparation is in the candidate ancestry.
[R11-3 preparation evidence][r11-sql] [R12-3 catalog and focused output][r12-sql]

The fresh full default candidate replay applied 139 migrations and
reported 12,882 passes before the same diagnosed projector stop at
`phase3a_security.sql:29`. The later 166 selected SQL files and subsequent
checks remain **NOT RUN, BY DAVID DECISION PENDING** under the standing
projector package. The original 754-assertion replay has the separate
engineering input gap stated in the table. [R12-3 full run][r12-sql]
[Standing projector package][r11-projector]

## Hosted surface cross-check

R12-4's fresh read-only Netlify project and deploy metadata agrees with
R11-4 on both existing pointers and the separate design drop. Its lookup
did not list the proposed designation projects in the connected team.
The local protected loopback run separately returned 3/3 build challenge,
invalid-owner and exact SHA checks and 6/6 known routes per surface. The
6/6 SQL access fixture checks and 27/27 financial SQL checks carry forward
from the unchanged R11-4 run. [R11-4 execution][r11-preview]
[R12-4 execution and exact metadata][r12-preview]

| Surface | R11-4 and R12-4 matching metadata | Named pending owner decision |
| --- | --- | --- |
| Platform | Related deploy `6acb788162318600085314a2`, build `6acb788162318600085314a0`, source `4a545fb8ea4809e2d21ee4cb7833e0c97b53e26b`. Separate design drop `6ac966a0db28a6fe94bf4eed` has no build ID or Git source. | PLATFORM PREVIEW owner-only host, isolated managed synthetic Auth, owner visitor session, and deploy proof for the exact Round 12 candidate. [Platform designation package][r12-platform] |
| Bossplus | Existing deploy `6ac65a86ff66630008c4f254`, build `6ac65a86ff66630008c4f252`, source `2956a394c6025009560ce969d75fea8e5d5f4f03`. | BOSSPLUS PREVIEW separately protected host, owner visitor session, and deploy proof for the exact Round 12 candidate. [Bossplus designation package][r12-bossplus] |

The historical route manifest, expectations and home-redirect trace
remain a distinct engineer-owned source gap. The six known current
routes have fresh loopback evidence and their hosted execution awaits
each preview's designated candidate host. [R12-4 historical and current
route rows][r12-preview]

## Round 8 attribution and GitHub PR inventory

**CLOSED.** R9-1's committed account on `build/r9-1` at
`c7222154af2c62d00caaac4eaab2af39dc3e7f4f`, confirmed by R10-5 and R11-5,
records `b785519a35322ba0f7ef4e8c57ea9a2a303dca8e` as the Round 8 tested
code commit directly preceding `8c8305e76728dd925a45df4a5e6b208384a757fe`.
The successor added only `docs/ROUND_8_FINAL_GATE.md`. The earlier
advertisement is attributed to the Round 8 record. [R9-1 account][r9-build]
[R10-5 verification][r10-remainders] [R11-5 verification][r11-remainders]

**CLOSED.** GitHub reports PR #5 open, draft and unmerged. Its one commit
has head `build/r10-1` at `34efe40392ccb3cd3d4b19fc90c8c802437c6ef5`
and base `build/r9-6` at `5f2e802fa6b70b10a9990f2d2cd1dac03d3cf630`.
GitHub lists exactly `docs/ROUND_10_BUILD_RECORD.md` and
`docs/ROUND_10_R9_ESTABLISHMENT.md` in its diff. PR #5 is the R10-1 records
PR. GitHub's all-state repository search returned PRs #1 through #5, which
agreed with the pull-head refs. Round 11 opened no candidate or scope draft
PRs. Both excluded R11-3 preparation refs lack a draft PR and remain
carried as preparations by R12-3. All other Round 11 heads are ancestors of
the verified Round 12 base. GitHub also reports PR #4 open, draft and
unmerged at `bbd620f4d197cc66040d37e0eb880a02408990d7` and advertises
`main` at `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4`.
[GitHub PR inventory][prs] [Draft #5][pr5] [Changed files][pr5-files]
[Draft #4][pr4] [Round 11 PR disposition][r11-gate] [R12-3][r12-sql]

## Closing table

The Round 12 evidence comes from the owning records at the GitHub-advertised
heads below. Direct scoped tree comparisons returned exit zero with empty
output for the R11-2 to R12-1 app and validation workflow, and the R11-4
tested source to R12-1 app, Supabase and workflow trees. R12-2 and R12-4
add only their evidence and designation records on that base. This branch
adds this verification record.

| Item | State | Evidence, exact remainder and owner |
| --- | --- | --- |
| 1a. Three application baseline entries | **OPEN, ENGINEER** | R12-2 owns obtaining the original Round 3 named inventory and exact selection, or original named runner output with its selection, so each of the three currently unidentified entries can be matched and assigned a disposition. [R11-2][r11-app] [R12-2][r12-app] |
| 1b. Historical 754-assertion DB replay and mismatch | **OPEN, NOT RUN, ENGINEER** | R12-3 owns recovery of the 754-assertion selection or equivalent manifest, runnable historical invocation and synthetic fixtures, then running that suite and classifying any measured mismatch. No historical mismatch was measured. The current replay and focused checks remain separate. [R11-3][r11-sql] [R12-3][r12-sql] |
| 1c. Four historical preview guards | **OPEN, NOT RUN, ENGINEER**, 0/4 | R12-4 owns recovery of four original callable case definitions and expectations and their compatible runner/configuration. Their eventual hosted execution also needs David's PLATFORM PREVIEW designation for the access-gated candidate host and valid owner visitor session. Current local and hosted pack checks have separate evidence. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 1d. Nine historical signed hosted assertions | **OPEN, NOT RUN, ENGINEER**, 0/9 | R12-4 owns obtaining the historical signed runner or qualified successor evidence, six unidentified cases and their role/expectation/fixture definitions, and the exact signed financial workflow and reviewed synthetic campaign and Wallet seed. Their eventual hosted replay also needs David's PLATFORM PREVIEW designation for the isolated candidate host, compatible managed issuer and signed synthetic sessions. The separate current 0/2 pack is **NOT RUN, BY DAVID DECISION PENDING** under the platform package. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 2a. Single R11-1 build record | **CLOSED** | R11-1's own build record at the pinned branch and SHA names its tested source and quotes exit zero for typecheck, lint, and build with 17/17 static pages. [R11-1][r11-build] |
| 2b. Attributed 90-test scope | **OPEN, ENGINEER** for historical attribution | R12-5 verified the configured full scope. To attribute the separate historical run, obtain the original command or exact selection and named runner output, including both failure identities and results. The Round 7 owning records only support the configured 753-pass runs. [R7-1][r7-app] [R7-5][r7-gate] [R8-2][r8-app] [R12-2][r12-app] |
| 2c. 753 versus 756 accounting | **OPEN, ENGINEER** for historical equivalence | The fresh configured R12-2 run reported 753 tests, 753 passes, 0 failures, and 0 skipped across 70 files, with zero passed names exclusive to either R11 or R12. The historical baseline remains 756. The three-entry named comparison still needs the original input in 1a. R12-2 owns the reconciliation. [R11-2][r11-app] [R12-2][r12-app] |
| 3a. Protected platform preview and candidate served build | **OPEN, NOT RUN, BY DAVID DECISION PENDING** | David owns the PLATFORM PREVIEW designation providing the separate owner-only host, compatible isolated synthetic issuer and exact candidate deployment read-back. Current hosted perimeter/SHA 0/4, known routes 0/6, and signed pack 0/2. The historical route suite has the separate R12-4 **ENGINEER** gap of its original route manifest, expectations, and home-redirect trace. [R11-4][r11-preview] [R12-4][r12-preview] [Platform package][r12-platform] |
| 3b. Protected bossplus preview and candidate served build | **OPEN, NOT RUN, BY DAVID DECISION PENDING** | David owns the BOSSPLUS PREVIEW designation providing the separate owner-only host, valid visitor session and exact candidate deploy read-back. Current hosted perimeter/SHA 0/4 and known routes 0/6. Existing source is `2956a394c6025009560ce969d75fea8e5d5f4f03`. [R11-4][r11-preview] [R12-4][r12-preview] [Bossplus package][r12-bossplus] |
| 4. Round 8 tested commit and branch tip | **CLOSED** | R9-1's committed account stands, confirmed in both successor verification records. [R9-1][r9-build] [R10-5][r10-remainders] [R11-5][r11-remainders] |
| 5. Draft PR #5 and Round 11 head inventory | **CLOSED** | GitHub lists the two R10-1 records in draft #5 and no Round 11 draft PRs. R12-1 includes all six Round 11 handoff heads. The two separate preparation heads are verified, excluded, and have no draft PR. [Draft #5][pr5] [Changed files][pr5-files] [PR inventory][prs] [R12-1][r12-establishment] [R12-3][r12-sql] |

The 11-row table has three closed rows and eight open rows. R12-3 also
closed the separate index-coverage finding above.

[r7-app]: https://github.com/eaglevisiondigital/theboss/blob/ab34a79f5f1773df0896d352b3be0f26ade8af84/docs/ROUND_7_APP_TEST_RECONCILIATION.md
[r7-gate]: https://github.com/eaglevisiondigital/theboss/blob/0c2d8239b2adb08aa504768c7ea908452482b663/docs/ROUND_7_CUMULATIVE_GATE.md
[r8-app]: https://github.com/eaglevisiondigital/theboss/blob/2d4e884c8214839e109d396dcc555a4278fd390d/docs/ROUND_8_APP_TEST_SCOPE.md
[r9-build]: https://github.com/eaglevisiondigital/theboss/blob/c7222154af2c62d00caaac4eaab2af39dc3e7f4f/docs/ROUND_9_BUILD_RECORD.md#round-8-candidate-integrity-finding
[r10-remainders]: https://github.com/eaglevisiondigital/theboss/blob/35e4b71f01cc7211017a1ff0a22244faca721015/docs/ROUND_10_GAP_RECONCILIATION.md
[r11-build]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/docs/ROUND_11_BUILD_RECORD.md
[r11-establishment]: https://github.com/eaglevisiondigital/theboss/blob/773f621ddaf2454183cb405266134b39d31ef238/docs/ROUND_11_R10_ESTABLISHMENT.md
[r11-app]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_SCOPE.md
[r11-inventory]: https://github.com/eaglevisiondigital/theboss/blob/7bfd20aab3d9dcb1e2ddcd42980b0693b3f66ef2/docs/ROUND_11_APP_TEST_INVENTORY.jsonl
[r11-sql]: https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md
[r11-projector]: https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md
[approval]: https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md
[withdrawal]: https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md
[r11-preview]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PREVIEW_EXECUTION.md
[r11-platform]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_PLATFORM_PREVIEW_DESIGNATION.md
[r11-bossplus]: https://github.com/eaglevisiondigital/theboss/blob/f8abecd320b4e3ae7ba0d9247705014e53fcec7a/docs/ROUND_11_BOSSPLUS_PREVIEW_DESIGNATION.md
[r11-remainders]: https://github.com/eaglevisiondigital/theboss/blob/91a5f449cdc67ee613e6a5221c39ce219d2c4763/docs/ROUND_11_GAP_RECONCILIATION.md#round-11-closing-table
[r11-gate]: https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_FINAL_GATE.md
[r11-david]: https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_DAVID_INPUT.md
[package]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/apps/platform/package.json#L17-L18
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/.github/workflows/platform-validation.yml#L82-L105
[prs]: https://github.com/eaglevisiondigital/theboss/pulls?q=is%3Apr
[pr4]: https://github.com/eaglevisiondigital/theboss/pull/4
[pr5]: https://github.com/eaglevisiondigital/theboss/pull/5
[pr5-files]: https://github.com/eaglevisiondigital/theboss/pull/5/files
[r12-establishment]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_R11_ESTABLISHMENT.md
[r12-build]: https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md
[r12-app]: https://github.com/eaglevisiondigital/theboss/blob/d2990f4a60c6f6eca0973115ae94ffdcd4a25ece/docs/ROUND_12_APP_TEST_SCOPE.md
[r12-sql]: https://github.com/eaglevisiondigital/theboss/blob/084cdaae788219cfbe8014a24ec2d7ffb62bc22e/docs/ROUND_12_SQL_REPLAY.md
[r12-preview]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PREVIEW_EXECUTION.md
[r12-platform]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_PLATFORM_PREVIEW_DESIGNATION.md
[r12-bossplus]: https://github.com/eaglevisiondigital/theboss/blob/dcfc75474454c60a38b1d41ab42bf1ac2939fe28/docs/ROUND_12_BOSSPLUS_PREVIEW_DESIGNATION.md
