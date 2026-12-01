# N14-1 boss-next13 establishment and round base

BOSS is not live and is not processing funds.

## Inputs and scope

Received `engineer-bundle-boss-next14-20261201.md`. Its SHA-256 is `b9affe04e461351b92f079f2e33a98c34c46080d4962060396d8586c1dde33d5`. The sent owner ruling is David Fowler's “Merge PR #19”, recorded December 1, 2026 at 01:59 CST. The PR #19 gate is assigned to N14-3 and applies to the target recorded in the packet, `build/next-1`. The opening `main` head is recorded below for GitHub readback.

The claimed separate `boss-decisions-66-82-approved-text.md` attachment and all six claimed inline images were absent from the received inputs. Image receipt was 0 of 6: `boss-money-board-mockup-1.jpg`, `boss-money-board-mockup-2.jpg`, `boss-money-board-mockup-3.jpg`, `boss-bucks-discounts-mockup.jpg`, `boss-bucks-icon.jpg`, and `boss-plus-icon.jpg`. The N13-1 record includes its receipt of the decisions document and its approved-text citations. [N13-1 receipt and decisions][pre-est]

`codex cloud status 6b0e712c-2bf8-83e9-8c88-0925be64300e` exited 1 before returning the predecessor transcript: `get_task_details failed ... 403 Forbidden; content-type=text/plain; body=Domain forbidden`. The current bundle supplies its stated sweep. The predecessor branches and PRs establish the operative records directly. Claims available only in that transcript remain unestablished.

The [action table](NEXT14_1_ACTION_TABLE.md) pins all ten exact owner actions, return searches, carry origins and assignments. N14-1 closes zero owner actions. The [David table](NEXT14_1_DAVID_TABLE.md) pins the verbatim seven choices covering eight inherited rows, their prepared paths and their sent-input status. AC16 and AC18 share the one ruling and execution path. The future branch structure and attributed DT recommendation stand outside the inherited count.

## Boss-next13 branch and pull request provenance

GitHub `git ls-remote` returned the five full branch heads below, and `git log --format='%H %P %s' --no-walk` confirmed each handoff commit, lineage and change.

| Handoff branch | GitHub head and handoff commit | Parent and committed scope |
| --- | --- | --- |
| `build/next13-1` | [`85d822c0e98a170a6f9df21b20b2614b4393dbb0`][pre-est-commit] | Parent `9b6b2fb40497b3290da799832e480c30fb8d2298`. Establishes the thirteenth-round inventory and base in `docs/NEXT13_1_ESTABLISHMENT.md` and `docs/NEXT13_1_WORK_TABLE.md`. |
| `build/next13-2` | [`36e6c756ef33f39c1437e381d1621979771f9b97`][pre-action-commit] | Parent `85d822c0e98a170a6f9df21b20b2614b4393dbb0`. Converts ten source gaps to named-owner actions in `docs/NEXT13_2_NAMED_OWNER_ACTIONS.md`. |
| `build/next13-3` | [`5663eea71989a6cfcd13171ffab887d21c11b67a`][pre-packet-commit] | Parent `7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0`. Prepares the PR #19 packet in `docs/NEXT13_3_PR19_MERGE_PACKET.md`. |
| `build/next13-4` | [`b6f8a4a91dfd7a78616fd818dfb485eab708dc18`][pre-david-commit] | Parent `85d822c0e98a170a6f9df21b20b2614b4393dbb0`. Issues the David queue in `docs/NEXT13_4_DAVID_DECISION_QUEUE.md`. |
| `build/next13-5` | [`3f8b268ead513695c309631f6f97430b4e2780e9`][pre-close-commit] | Parent `36e6c756ef33f39c1437e381d1621979771f9b97`. Records the thirteenth-round closing statement in `docs/NEXT13_5_CLOSING_STATEMENT.md`. |

| GitHub PR | Head ref @ SHA | Base ref @ SHA | Exact title, contents and character |
| --- | --- | --- | --- |
| [#38][pr38] | `build/next13-4` @ `b6f8a4a91dfd7a78616fd818dfb485eab708dc18` | `build/next13-1` @ `85d822c0e98a170a6f9df21b20b2614b4393dbb0` | BOSS standing David decision queue, N13-4 records scope [skip ci] [skip netlify]. Open draft, unmerged, one changed file, the committed N13-4 queue. Supersedes #37 as the standing record. [David queue][pre-david] |
| [#39][pr39] | `build/next13-3` @ `5663eea71989a6cfcd13171ffab887d21c11b67a` | `build/next6-3` @ `7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0` | BOSS Money Board PR #19 merge-ready packet, N13-3 records scope [skip ci] [skip netlify]. Open draft, unmerged, one changed file containing the fix scope, run attribution and conditional execution checklist. [Merge packet][pre-packet] |
| [#40][pr40] | `build/next13-5` @ `3f8b268ead513695c309631f6f97430b4e2780e9` | `build/next-5` @ `a4e69fe13dc8d550d9aadc11ffafeb04839146fa` | BOSS post-closure candidate, thirteenth processing round [skip ci] [skip netlify]. Open draft, unmerged, cumulative successor to #35 with 53 commits and 72 changed files, including the committed closing statement and round inventory. [Candidate files][pr40-files] · [Closing record][pre-close] |

## Predecessor closing statement and run attribution

The statement committed in #40 says, “N13-1 establishes 18 inherited rows. A converted action has an outstanding return. A stated decision records the choice for David.” Its four dispositions are “FORM 1 · CLOSED ON EVIDENCE” 0, “FORM 2 · CONVERTED TO NAMED-OWNER ACTIONS” 10, “FORM 3 · DAVID DECISIONS STATED” 8, and “CHARTER FAILURES” 0. It reconciles as `0 + 10 + 8 + 0 = 18`. Ten separate action records are in N13-2. The eight David rows are seven choices in N13-4, with the AC16 consequence covering AC18. [N13-5 closing inventory][pre-close] · [N13-2 action records][pre-actions] · [N13-4 David queue][pre-david]

N13-5's committed native outputs identify its assembled source `36e6c756ef33f39c1437e381d1621979771f9b97`, Node `v24.22.3`, npm `11.19.1`, and process-cleared format-only compilation configuration. Its published successor head `3f8b268` adds `docs/NEXT13_5_CLOSING_STATEMENT.md` only. `git diff --quiet 36e6c75 3f8b268 -- .github apps supabase` exited 0. [N13-5 candidate checks][pre-runs]

| N13-5 run | Exit | Native output excerpt |
| --- | ---: | --- |
| `npm run typecheck` | 0 | `next typegen && tsc --noEmit`, `✓ Types generated successfully` |
| `npm run lint` | 0 | `eslint . --max-warnings=0` |
| `npm run build` | 0 | `Platform public and server environment validation passed.`, `✓ Compiled successfully in 4.8s`, `✓ Generating static pages using 4 workers (17/17) in 178ms` |
| `npm test` | 0 | `ℹ tests 754`, `ℹ pass 754`, `ℹ fail 0`, `ℹ skipped 0` |
| PostgreSQL, historical replay, hosted perimeter, routes and signed checks | NOT RUN | N13-5 used the governing owner and private-runtime gates. |

## PR #19 packet establishment

[PR #39][pr39] contains the complete source packet, [`docs/NEXT13_3_PR19_MERGE_PACKET.md` @ `5663eea71989a6cfcd13171ffab887d21c11b67a`][pre-packet]. The GitHub branch behind PR #39 is a direct child of the certified PR #19 head. The packet is the delegated checklist source for N14-3.

### GitHub identity and defect basis

At the N14-1 opening check, GitHub reported [PR #19][pr19] open draft, unmerged and mergeable from `build/next6-3` at `7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0` into `build/next-1` at `ffe67fecaf60156867a2a64abd4e5cdff76d8d45`. These are the refs the packet certifies. The two commits are `e61a8792642130f6599a9e2840717f6776835198` and `7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0`. `git diff --name-status ffe67fec 7e1727c` returned:

```text
M	docs/NEXT2_3_PR8_RECORD.md
M	docs/NEXT3_3_PR8_RECORD.md
M	docs/NEXT4_3_PR8_RECORD.md
M	docs/NEXT5_3_PR8_RECORD.md
A	docs/NEXT6_3_LANDED_VERIFICATION.md
M	docs/NEXT_3_MONEY_BOARD_BUILD_RECORD.md
```

N6-3 classified the PR #8 landed record **LANDED WITH NAMED DEFECTS**. It cites the operative Money Board build record lines 89–91 and the dated N5-3 report for the stale awaiting-ruling status. The four packet findings quote N6-3: allocation's approved form “is a rule set per campaign using the eligible, verified and linked transaction trail inside that campaign”; “The Boss Engage blueprint's approved recommended package supplies the posting trigger”; that same package “supplies the reversal authority” and “supplies the fan visibility.” [Packet defect table][packet-defects] · [N6-3 verification][n63]

### What the merge lands and item 12 standing

The first fix commit replaces the operative wording with the approved per-campaign rule and references the approved blueprint package for the other three mechanics. It records David's original item-12 approval of the blueprint recommendations and the original-detail source boundary for those mechanics. The second commit adds N6-3's verification and annotated supersession in the four dated reports. The packet cites the candidate's verified approved item-12 wording and tracks the old live wording on `build/next-1` as AC18, with the correction inside PR #19. That is the N13 per-record position and it matches the bundle. AC18 clears on AC16's PR #19 execution. [What the merge lands][packet-lands] · [N12-2 per-record disposition][n12-item12]

The packet pins the standing behavior verified in the candidate: Money Board placement exclusively in Boss Engage Fundraising, Family Hub campaign/sharing context, the discounts crossover and David's pre-launch discounts naming review. Campaign proceeds, family allocations and posted credits remain separate linked records. Pending proceeds and allocations add zero available value, and only posted credits count as family compensation in the internal noncash Boss Bucks ledger. Payouts require verified settlement, reconciliation, contract and approval. The provider and private payment runtime resolve to `null` and `payment_available` is `false`. This action is a documentation merge under the governing no-deploy, no-funds-activation terms. [Packet scope and behavior][packet-lands]

### Verification standing and execution checklist

The packet's verification table cites the native N6-3 typecheck/lint/build on `ffe67fec` and `e61a879` (all exit 0, 17/17 pages) and the N7-3 native check on the exact PR candidate (typecheck/lint exit 0, initial environment check exit 1 before compilation, sole format-only fixture compilation exit 0 with 17/17 pages). N8-3 and N9-3 recorded identity, ancestry and scope with no new suites. N10-3, N11-3 and N12-3 recorded scope comparisons and/or dated-report byte equivalence, with no new suites. The N2-3 original native record at tested source `bdf9fcffa6a32671be6fe57a250b21aa70b58565` is the source for `ℹ tests 754`, `ℹ pass 754`, `ℹ fail 0`, `ℹ skipped 0`. Its four SQL selections exited 0 with 157 grouped Money Board, 180 global fundraising, 324 Wallet and 12 Family Hub passing assertions, totaling 673, with 35 races and no emitted skipped count. The packet cites the inputs-equality comparisons that support attribution. These figures are historical, with fresh candidate suites and post-merge outcomes for N14-3 to attribute as directed by the packet. [Verification table and native run citations][packet-runs] · [Original N2-3 run][n23-runs]

The checklist requires N14-3 to preserve the sent ruling and freshly match the pinned refs, unmerged draft, mergeability and six-document scope. It authorizes the GitHub merge-commit path pinned to the exact head, ready conversion during the operation and `[skip ci] [skip netlify]` in the merge subject. It then calls for closed-and-merged GitHub readback, the new `build/next-1` SHA, first parent `ffe67fecaf60156867a2a64abd4e5cdff76d8d45`, second parent `7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0`, tree `a6e14935a3ffd4a7f35cfd81f3c96f6016275bfc`, an empty candidate-to-merge diff, six-path old-base-to-merge diff and clean `git diff --check`. Verify the `main` pin separately. Inspect the operative approval, four mechanics, AC18 wording, all four supersession annotations and N6-3 record in the merged tree. Compare app, test, SQL, workflow and deployment inputs. Quote actual evidence, attribute equivalent-tree historical runs to their tested SHAs, mark fresh suites NOT RUN on equivalence, and pause closeout on any failed check or divergence. Commit the verification on the executing round evidence branch. [Full checklist][packet-execution]

The candidate tree's only GitHub workflow is `.github/workflows/platform-validation.yml`. Its push trigger is scoped to `build/boss-platform-v1` and its jobs validate without a deploy job. PR #19's six documentation paths leave executable, workflow and deployment configuration untouched. [Pinned workflow][workflow] · [PR #19 files][pr19-files]

## Decisions #68–#72 and the four approvals

Decisions #68–#72 stand ESTABLISHED, as stated in N13-1 and N13-5. The committed N13-1 citations reference approved-text lines 32–42 for #68, 44–54 for #69, 56–69 for #70, 71–85 for #71, and 87–99 for #72. The current attached bundle affirms the standing. Its claimed separate approved-text file is unavailable for a direct citation in this task. The live records checked were `docs/DECISIONS.md` on the platform branch and candidate, `docs/CURRENT_BUILD_STATE.md`, `docs/NEXT12_1_BUILD_RECORD.md`, and N13-1, N13-4 and N13-5 operative records. No live line was identified to correct. AC12 is David's original Round 10 historical attribution. [N13-1 established decisions][pre-est] · [N13-4 AC12][pre-ac12] · [N13-5 controls][pre-controls]

- **C8 projector preparations** are DECIDED, landed and executed on approval-lands. The approval-lands commit `042308b9b98a87955ce5cac63c171dee57c87c10` is a PR #40 candidate ancestor (ancestry check exit 0). This approval stands outside the action and decision tables. [N13 approval evidence][pre-est]
- **C9 calendar and Engage widget signatures and RPC wrappers** are DECIDED, landed and executed on approval-lands. This approval stands outside both tables. [N13 approval evidence][pre-est]
- **C10 platform preview** is DECIDED, owner-only. The private hosted execution remains gated in AC7, AC9 and AC11. Relevant archive returns are AC3–AC5. [Owner-only designation and gates][pre-est] · [David table](NEXT14_1_DAVID_TABLE.md)
- **C11 bossplus preview** is DECIDED, separate owner-only. The private hosted execution remains gated in AC8 and AC10. AC4 uses the designated eligible target under its historical evidence. AC17's owner return concerns the already-recorded synthetic event only. [Owner-only designation and gates][pre-est] · [David table](NEXT14_1_DAVID_TABLE.md)

## GitHub opening state and round base

[PR #8][pr8] is closed and merged. GitHub identifies its merge commit as `ffe67fecaf60156867a2a64abd4e5cdff76d8d45`, the opening `build/next-1` ref. The opening [`main` ref][main] is `47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4` and its tree lists `README.md` only. N14-3 is the executing handoff for the subsequent readback after the approved PR #19 operation.

The round base takes PR #40's GitHub head `3f8b268ead513695c309631f6f97430b4e2780e9` directly as parent. Its application and SQL trees are `6343913c75cb1c68eec4c04732d76d80b0754af7` and `225e3c19332e297d1b6d58d7d40cb96f3895c4ab`. This N14-1 commit adds the three establishment records only. That assembly preserves the predecessor's R3-5 draft migration exclusion and R3-8 package hold. Decision #75 remains HELD. Candidate suites are NOT RUN by N14-1 and are assigned to N14-5 on the assembled candidate. [Verified base head][pre-close-commit] · [N13 assembly record][pre-assembly]

[pr8]: https://github.com/eaglevisiondigital/theboss/pull/8
[pr19]: https://github.com/eaglevisiondigital/theboss/pull/19
[pr19-files]: https://github.com/eaglevisiondigital/theboss/pull/19/files
[pr38]: https://github.com/eaglevisiondigital/theboss/pull/38
[pr39]: https://github.com/eaglevisiondigital/theboss/pull/39
[pr40]: https://github.com/eaglevisiondigital/theboss/pull/40
[pr40-files]: https://github.com/eaglevisiondigital/theboss/pull/40/files
[main]: https://github.com/eaglevisiondigital/theboss/tree/47eb2f94a86737bae0a0dc5ecb0a083dac9a0aa4
[pre-est-commit]: https://github.com/eaglevisiondigital/theboss/commit/85d822c0e98a170a6f9df21b20b2614b4393dbb0
[pre-action-commit]: https://github.com/eaglevisiondigital/theboss/commit/36e6c756ef33f39c1437e381d1621979771f9b97
[pre-packet-commit]: https://github.com/eaglevisiondigital/theboss/commit/5663eea71989a6cfcd13171ffab887d21c11b67a
[pre-david-commit]: https://github.com/eaglevisiondigital/theboss/commit/b6f8a4a91dfd7a78616fd818dfb485eab708dc18
[pre-close-commit]: https://github.com/eaglevisiondigital/theboss/commit/3f8b268ead513695c309631f6f97430b4e2780e9
[pre-est]: https://github.com/eaglevisiondigital/theboss/blob/85d822c0e98a170a6f9df21b20b2614b4393dbb0/docs/NEXT13_1_ESTABLISHMENT.md
[pre-actions]: https://github.com/eaglevisiondigital/theboss/blob/36e6c756ef33f39c1437e381d1621979771f9b97/docs/NEXT13_2_NAMED_OWNER_ACTIONS.md
[pre-packet]: https://github.com/eaglevisiondigital/theboss/blob/5663eea71989a6cfcd13171ffab887d21c11b67a/docs/NEXT13_3_PR19_MERGE_PACKET.md
[pre-david]: https://github.com/eaglevisiondigital/theboss/blob/b6f8a4a91dfd7a78616fd818dfb485eab708dc18/docs/NEXT13_4_DAVID_DECISION_QUEUE.md
[pre-ac12]: https://github.com/eaglevisiondigital/theboss/blob/b6f8a4a91dfd7a78616fd818dfb485eab708dc18/docs/NEXT13_4_DAVID_DECISION_QUEUE.md#ac12-decisions-6872-historical-four-number-attribution
[pre-close]: https://github.com/eaglevisiondigital/theboss/blob/3f8b268ead513695c309631f6f97430b4e2780e9/docs/NEXT13_5_CLOSING_STATEMENT.md
[pre-runs]: https://github.com/eaglevisiondigital/theboss/blob/3f8b268ead513695c309631f6f97430b4e2780e9/docs/NEXT13_5_CLOSING_STATEMENT.md#candidate-checks
[pre-controls]: https://github.com/eaglevisiondigital/theboss/blob/3f8b268ead513695c309631f6f97430b4e2780e9/docs/NEXT13_5_CLOSING_STATEMENT.md#standing-controls-and-next-round
[pre-assembly]: https://github.com/eaglevisiondigital/theboss/blob/3f8b268ead513695c309631f6f97430b4e2780e9/docs/NEXT13_5_CLOSING_STATEMENT.md#candidate-assembly-and-draft-pull-requests
[packet-defects]: https://github.com/eaglevisiondigital/theboss/blob/5663eea71989a6cfcd13171ffab887d21c11b67a/docs/NEXT13_3_PR19_MERGE_PACKET.md#defects-on-the-merged-base
[packet-lands]: https://github.com/eaglevisiondigital/theboss/blob/5663eea71989a6cfcd13171ffab887d21c11b67a/docs/NEXT13_3_PR19_MERGE_PACKET.md#what-the-merge-lands
[packet-runs]: https://github.com/eaglevisiondigital/theboss/blob/5663eea71989a6cfcd13171ffab887d21c11b67a/docs/NEXT13_3_PR19_MERGE_PACKET.md#verification-standing
[packet-execution]: https://github.com/eaglevisiondigital/theboss/blob/5663eea71989a6cfcd13171ffab887d21c11b67a/docs/NEXT13_3_PR19_MERGE_PACKET.md#authorized-execution-checklist
[n63]: https://github.com/eaglevisiondigital/theboss/blob/7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0/docs/NEXT6_3_LANDED_VERIFICATION.md
[n12-item12]: https://github.com/eaglevisiondigital/theboss/blob/202c4709b7573020886c66e5aaad0c130c7548dc/docs/NEXT12_2_CLOSING_RECORD.md#form-b-disposition-of-ac18-merged-line-residue
[n23-runs]: https://github.com/eaglevisiondigital/theboss/blob/b03650a1f1bbd8a0d0a5e640790e4015be46a010/docs/NEXT2_3_PR8_RECORD.md#fresh-local-checks
[workflow]: https://github.com/eaglevisiondigital/theboss/blob/7e1727cc11b5a12a1cdc35ed3a98d672385cf3c0/.github/workflows/platform-validation.yml
