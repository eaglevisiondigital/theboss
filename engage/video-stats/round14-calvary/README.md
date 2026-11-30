# R14-3 · Calvary acceptance package re-verification

The authorized checkout is `eaglevisiondigital/theboss`. This handoff started from the GitHub-verified R13 final integrated line after the R14-1 record landed. The supplied presentation-standard document `BOSS_Basketball_Simulation.html` was received at SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. [R14-1 established location](https://github.com/eaglevisiondigital/theboss/blob/3c09225f414ec168f84359070964ed0a2d7fbee2/engage/video-stats/round14-autopsy/README.md#calvary-acceptance-package)

```text
$ git remote get-url origin
https://github.com/eaglevisiondigital/theboss.git
$ git ls-remote origin refs/heads/codex/engage-ai-stats-r13-calvary refs/heads/codex/engage-ai-stats-r13-e2e refs/heads/codex/engage-ai-stats-r14-autopsy
c9876bdbee3be68419c285f8c959fcdf45611c47 refs/heads/codex/engage-ai-stats-r13-calvary
88d8664859a4a8767e8d17138afc3da81f3fa9c8 refs/heads/codex/engage-ai-stats-r13-e2e
3c09225f414ec168f84359070964ed0a2d7fbee2 refs/heads/codex/engage-ai-stats-r14-autopsy
$ git ls-tree -r c9876bdbee3be68419c285f8c959fcdf45611c47 -- engage/video-stats/round13-calvary
100644 blob 9948e0e56aa9f192e19e9c48c41c95e9e16d0bf3 engage/video-stats/round13-calvary/README.md
100644 blob b68a542c9ef313b60f49d59513d4cd99ba2be9ca engage/video-stats/round13-calvary/dry-self-check.txt
$ git diff --quiet c9876bdbee3be68419c285f8c959fcdf45611c47 88d8664859a4a8767e8d17138afc3da81f3fa9c8 -- engage/video-stats/round13-calvary
Exit 0.
```

## Original components

All six components resolved within the original entry blob. The original package is available on GitHub at `c9876bdbee3be68419c285f8c959fcdf45611c47`. The checked-out integrated base carried its identical two blobs.

| Component | Original entry at the verified SHA |
| --- | --- |
| Readiness pack confirmation | [Lines 7–19](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L7-L19) |
| Film intake checklist | [Lines 21–39](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L21-L39) |
| Independent stat book intake | [Lines 41–54](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L41-L54) |
| Calvary run procedure | [Lines 56–230](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L56-L230) |
| Accuracy measurement definition | [Lines 232–258](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L232-L258) |
| Game Center REAL report and closing form | [Lines 260–308](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L260-L308) |

## Intake re-verification

These are checklist definitions from [§1](../round13-calvary/README.md#1-film-intake) and [§2](../round13-calvary/README.md#2-independent-stat-book-intake). The intake fields remain blank pending the named inputs.

| Check | PASS condition | FAIL consequence |
| --- | --- | --- |
| Calvary game | Calvary Christian basketball game confirmed against Engage game and independent book | Stop and resolve identity or obtain matching material |
| Stats view | Fixed, elevated, wide, all ten players throughout play, both baskets and court lines | Name the deviation and spans. A moving, zooming, tracking or broadcast view or material coverage loss fails intake |
| Scorer’s table | Reporting area in frame with visible counted/waved-off gestures readable | Name missing area or illegible scoring signals and spans. Foul observations are optional |
| Game identity | Organization/game ID, teams, division, ruleset, revision, separate family watch-source and authorized owning-team scorekeeper | Stop and name the missing or conflicting field or access |
| Film span | Opening tip to final horn, including overtime, with coverage, score and usable clock crops | Stop and name every missing span or unreadable required scoreboard field |
| Rosters | Both roster revisions, player identities and precise jersey strings, with colors and ambiguities logged | Stop if either roster or required mapping is absent |
| Delivery | Original local MP4, WebM or QuickTime MOV with a usable video track and local browser playback | Stop and request a playable copy through the input owner |
| Book provenance and form | Calvary’s independently kept book for the same game, with its received format recorded | Fail intake if game match, provenance or independence cannot be established |
| Book categories and scope | Inventory Home, Guest, player and team-only FGM, FGA, 3PM, 3PA, FTM, FTA and points, plus period and final totals. Verify attempts, outcomes, values and identity scope | Missing required coverage or an independently timestampable ledger fails intake. Record the unavailable comparison and gate before draft generation |
| Exclusions and frozen ledger | Preserve unknown fields and optional exclusions in the source inventory. Freeze scoped event and anchor rows, with source IDs, before draft exposure | Missing required row coverage or a valid independent scoreboard anchor fails intake. Log unavailable optional diagnostics separately |

Film and images are identified in the intake and reporting records by filename and count only. Timecodes and spans identify observations. The David-supplied amendment resolves at its pinned path and matches the readiness intake and entry verbatim. [Framing amendment](https://github.com/eaglevisiondigital/theboss/blob/fc8c12b9876b2e750bf62cef0e0003922cbcf6cf/engage/video-stats/round11-autonomy/framing-amendment.md)

> the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.

## Measurement and report re-verification

The passage from accepted film to `run.json` uses the existing postgame upload adapter and film-derived calibration and final-score target. The book is frozen separately, blind to the AI draft, and is withheld from the draft preparer and human reviewer. The original draft stays immutable through certification and the comparison. Judgment display is additive in the inherited Review. A v1 footage-only run uses the same route, controls, permissions, state shape and certification workflow. [R14-2 closing evidence](../round14-consolidation/README.md) · [Procedure](../round13-calvary/README.md#3-execute-the-postgame-run)

| Pilot gate | Procedural check and pass threshold |
| --- | --- |
| Shot-attempt precision and recall | Match one-to-one by side and value within 500 ms, maximizing pair count and then minimizing absolute timestamp error. Matched pairs are TP, unmatched draft events FP and unmatched book events FN. Unknown-side or unknown-value draft attempts remain in the precision denominator. Shooter identity and outcome leave pairing unchanged. Precision = TP/(TP+FP). Recall = TP/(TP+FN). Both measured ratios must reach 95%. |
| Shooter attribution | Correct draft roster IDs divided by matched pairs whose book shooter is an identifiable roster ID. Null, ambiguous and wrong draft IDs count as misses on eligible pairs. Team-only book attempts and unmatched attempts are outside this denominator. The measured ratio must reach 95%. |
| Exact agreement after review | Certify first with the independent film scoreboard target. Reconcile the certified v1 Home, Guest, player and team-only rows against the independent book by kind, team and player. Compare each shooting field and points, list each residual and independently reconcile period and final lines. Every compared box-score row and field must agree. |
| Median active review | Start at active film playback or queue work, whichever occurs first. Sum disjoint whole-ms active intervals through certification, following the playback-to-certification basis of the prior SYNTHETIC audit. Use the sole game’s measured time or the complete cohort median. The gate is ≤300,000 ms. |

The procedure has explicit dispositions for zero denominators, missing certification and incomplete cohort timing. Fouls occupy an optional, ungated observation, including when both sources carry them. Minutes, rebounds, assists, steals, blocks and other non-v1 categories are excluded before running. Source-defined legitimate zero rows, absent data, and comparisons requiring unavailable categories have distinct inventory entries. [Gate definitions](../round13-calvary/README.md#4-apply-the-pilot-gates)

The [Game Center and Stats form](../round13-calvary/README.md#6-game-center-and-stats--real-report-form) carries game and run identity, grouped intake PASS/FAIL results, AI Draft and Confirmed Box Score, the four gates with raw denominators and measured verdicts, elapsed review intervals, each residual and the run’s closing lines. Every result is marked REAL with its game or cohort identity. Optional diagnostics have a separate table. The pilot form remains blank.

## Package defects closed

- The R13 dry transcript names two temporary helper programs. Both are absent from the R13 Calvary tree and from the current environment. The Round 14 package includes a committed structural runner for the same readiness, syntax, fixture shape and authenticated route checks, plus the delivered R14-2 browser asset. The original transcript remains available as historical evidence. [R13 receipt](../round13-calvary/dry-self-check.txt) · [R14 runner](../round13-calvary/dry-self-check.mjs)
- The v1 validator requires `sourceId` on each book event and anchor. The R13 intake directed the operator to reserve the ID without listing it among each row’s required fields. The entry now specifies it explicitly and states the required anchor coverage before draft generation. [Repaired book intake](../round13-calvary/README.md#2-independent-stat-book-intake)
- Updated the runtime pin to the exact R14-2 landing. The gate formulas and tool interfaces are unchanged. The report commands now retain each game ID beside the REAL diagnostic and cohort timing rows, and the checklist spells out the handling of source-only zero-attempt player rows. [Runtime and procedure](../round13-calvary/README.md#31-pin-the-development-checkout-and-set-up-the-case)

## Fresh dry execution

The worktree was advanced directly from the verified R13 integrated ancestor to the verified R14-2 head before checking the package. The dry runner compares the actual runtime files to that exact tree.

```text
$ git ls-remote --exit-code origin refs/heads/codex/engage-ai-stats-r14-consolidation
9b879a370123075bacd40c2adcd46976015151a8 refs/heads/codex/engage-ai-stats-r14-consolidation
```

The dry self-check passed once. It matched 27 runtime files to the exact R14-2 SHA and parsed 25 of those Node modules. It syntax-checked all 11 embedded Bash/Node blocks, compiled all 11 jq filters without evaluating them, matched the frozen Phase 1 contract and box-score blobs, resolved the 15 local references and four pinned GitHub file targets, and checked the operator template with game, actor and calibration placeholders alone. The authenticated loopback entry returned 302, and the Review screen, state and R14-2 projection asset returned 200. The v1 fixture had zero events and no certification. [Exact command and output](dry-self-check.txt)

```text
  Bash/Node syntax: 11 blocks
  jq compilation only: 11 filters
{"scope":"SYNTHETIC route shape only","root":302,"entry":"/engage/video-stats/review-preview/","screen":200,"state":200,"projectionAsset":200,"regionControls":["video","coverage","certify","certification-status"],"exportedStateKeys":["game","runId","expectedFinalScore","draft","events","official","media"],"draftEvents":0,"official":null}
PASS. Package steps and interfaces resolve. REAL report remains blank.
```

## Armed statement

**ARMED.** The re-verified package is committed on `codex/engage-ai-stats-r14-calvary` at this evidence record’s commit. Its entry document is `engage/video-stats/round13-calvary/README.md`. The runtime is `9b879a370123075bacd40c2adcd46976015151a8` on `codex/engage-ai-stats-r14-consolidation`.

> Execute when both a Calvary Christian basketball game film that passes §1 and the independent Calvary stat book for the same game that passes §2 have arrived. **David and Calvary own these inputs** and David provides the owning-team human scorekeeper for the timed review.

The run needs no further preparation and no further round. Real accuracy remains **0/7, UNPROVEN**. The real test has never run. This handoff executed the structural dry self-check only.
