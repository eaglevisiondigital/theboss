# Boss Stats Round 10 acceptance and dependencies

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Tested line

The integrated acceptance head is `ea1b7815bbf7d6c55062ea4237791fe207bea620` in the `eaglevisiondigital/theboss` checkout. It includes R10-1 directly and the GitHub-verified R10-2 and R10-3 evidence via cherry-picks `f8d1d5ea63f912022a3379152212b7443b9aa18d` and `ea1b7815bbf7d6c55062ea4237791fe207bea620`. The diff from the Round 9 final integrated head `7e3cf9b186a2c9bb94892d0d3bf2bf7a613799d3` consists of evidence records. The running code and the corrected S1a and V2 executable checks match their prior revisions. [Checkout and GitHub head verification](checkout.txt)

## Acceptance results

The full acceptance suite ran on the integrated head. The integration and closing suite rows are separate invocations with the same test selection. The canonical SYNTHETIC game clip matches SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The [Round 5 authored SYNTHETIC reference](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) supplies reference shot attempts and anchors independently of this run's draft and review. The [canonical command and output](canonical.txt) records renderer and harness commits, full playback, executed review actions and the measured grader fields.

| Measure | Round 9 SYNTHETIC baseline | Round 10 SYNTHETIC result | Output |
| --- | ---: | ---: | --- |
| Shots component | 9/9 | 9/9 | `ℹ tests 9`, `ℹ pass 9`, `ℹ fail 0`, `Exit 0`. [Transcript](shots.txt) |
| Review component | 9/9 | 9/9 | `ℹ tests 9`, `ℹ pass 9`, `ℹ fail 0`, `Exit 0`. [Transcript](review.txt) |
| Integration suite | 38/38 | 38/38 | `ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`, `Exit 0`. [Transcript](integration.txt) |
| Closing suite | 38/38 | 38/38 | `ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`, `Exit 0`. [Transcript](closing.txt) |
| OCR anchor matches | 48/48 | 48/48 | `"matched":48,"draftCount":48,"humanCount":48`. [Canonical transcript](canonical.txt) |
| Shot-attempt precision / recall | 16/16 each | 16/16 each | `"matched":16,"draftCount":16,"humanCount":16`. [Canonical transcript](canonical.txt) |
| Makes precision / recall | 12/12 each | 12/12 each | `"matched":12,"draftCount":12,"humanCount":12`. [Canonical transcript](canonical.txt) |
| Identifiable matched shooter attribution | 8/8 | 8/8 | `"identifiableMatched":8,"correct":8`. [Canonical transcript](canonical.txt) |

Every listed SYNTHETIC count matches Round 9. Both browser suites used the verified canonical clip. The current SYNTHETIC Shots browser check passed qualified fixed-view source separation, unique attributed tracking and certified ambiguous-jersey abstention. The current SYNTHETIC Review browser check passed all six corrected V2 behavioral cases. [Browser input receipt](input-hash.txt) · [Shots browser assertions](shots-browser.txt) · [Review browser assertions](review-browser.txt) · [Round 9 rollup](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/README.md#final-conformance)

## Item closings

| Item | Closing state | Evidence |
| --- | --- | --- |
| Shots S2 | **INCOMPLETE**, with the R10-1 closing form **PROVEN UNCLASSIFIABLE IN-LANE**. | The Lane 9 Round 4 task-record custodian owns the original three Shots acceptance images and per-image replay record from task `6b0c6e0c`, including assertions, fixture seed, rendering target and failed observations, or a faithful equivalent export. The current SYNTHETIC runs exercise specified behaviors independently of the archive. [R10-1 closing evidence](../round10-autopsy/README.md#s2--original-round-4-shots-acceptance-screenshots) · [R10-2 artifact request](../round10-s2/README.md) |
| NETLIFY-CONNECT | **INCOMPLETE**, with the R10-1 closing form **PROVEN UNCLASSIFIABLE IN-LANE**. | The Lane 9 Round 7 task-record custodian owns the original timestamped transcript or equivalent export with exact preview URL, invocation, proxy context, complete failure output and evidence of the relationship to V1. [R10-1 closing evidence](../round10-autopsy/README.md#netlify-connect--historical-round-7-reachability-report) · [R10-3 evidence ledger](../round10-netlify/README.md) |
| Review V1 | **DEPENDENCY NAMED**. | The BOSS ecosystem lane owns the authenticated Engage development preview. The loopback replay on the tested Round 10 line reproduced scoped reads and edits, exact replay, stale rejection and process-local behavior across host recreation. [Controlling owner and delivery evidence](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#review-v1-host-settlement) · [Round 10 loopback output](host-local.txt) |
| Review V2 | **CORRECTED AND RE-PROVEN**. | The existing corrected criterion passed all six current SYNTHETIC Chromium scenarios on the integrated line. The correction commit is `28fed35726b26d4d6591375ce0472b38219ab089`. The exact historical screenshot reproduction remains **FAIL** in the Round 9 record and the five unrecovered historical checks are **CANNOT RUN** in Round 10. [Round 9 correction](https://github.com/eaglevisiondigital/theboss/blob/28fed35726b26d4d6591375ce0472b38219ab089/engage/video-stats/round9-acceptance/review.md) · [Round 10 outputs](review-browser.txt) · [Historical dispositions](../round10-netlify/README.md) |
| Shots S1a | **CORRECTED AND RE-PROVEN**. | The existing corrected SYNTHETIC opaque-jersey control passed on the integrated line. The correction began at `33a6c89e0a171ed8c8ade066973835cd93cf3312` and the completed Round 7 correction is `83fc7621d5b85937ee00e331e4ec8da80a9eeeb6`. Round 9 verified it at `2a60d4a0b071b60ed958c44211c81936063f5c55`. [Round 9 verification](https://github.com/eaglevisiondigital/theboss/blob/2a60d4a0b071b60ed958c44211c81936063f5c55/engage/video-stats/round9-acceptance/jersey.md) · [Round 10 output](jersey.txt) |
| Shots S1b | **FIXED AND RE-PROVEN**. | The SYNTHETIC stationary-ball guard again detected the attempt at 5,000 ms and preserved null identity on uncalibrated footage. [Round 7 fix](https://github.com/eaglevisiondigital/theboss/commit/1752297) · [Round 10 output](s1b.txt) |
| Shots S1c | **FIXED AND RE-PROVEN**. | Both tracks retained identity through the independently labeled SYNTHETIC overlap, and the duplicate-roster control abstained. [Round 9 fix](https://github.com/eaglevisiondigital/theboss/commit/ea6f50f) · [Round 10 output](s1c.txt) |

## V1 connected host

The Round 9 dependency specification and the Round 8 settlement govern V1. The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader. [Round 9 dependency and closure recipe](https://github.com/eaglevisiondigital/theboss/blob/63150dbc7948f9d7f72c106bb42ab5722ccc290f/engage/video-stats/round9-acceptance/README.md#v1-connected-host) · [Round 8 owner and delivery](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#review-v1-host-settlement)

The SYNTHETIC interim evidence now includes the pinned Round 10 integrated head. The fresh loopback run returned:

```text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
```

The process-local restart result leaves the connected-host durability check open. [Executed command and output](host-local.txt)

## Findings for David

R10-1 returned both lead items **PROVEN UNCLASSIFIABLE IN-LANE**. It identified no criterion contradiction requiring a ruling. R10-4 has zero new criterion findings. The inherited zero-findings record reads:

> Zero criterion findings this handoff and zero historical findings to carry forward.

[Round 9 findings, quoted](https://github.com/eaglevisiondigital/theboss/blob/63150dbc7948f9d7f72c106bb42ab5722ccc290f/engage/video-stats/round9-acceptance/README.md#findings-for-david) · [Round 10 routing](../round10-autopsy/README.md#historical-review-archive-and-working-map)
