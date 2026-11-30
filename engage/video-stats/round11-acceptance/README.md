# Boss Stats Round 11 · R11-4 acceptance and dependencies

Boss Stats is a basketball development preview inside Boss Engage. David-supplied product direction positions it as an add-on that ships on its own schedule when ready. Engage launch proceeds independently.

## Tested line

The integrated acceptance head is `60224bc5258f1373ef2cd65d63bb417f7dffdc2b`. It starts from the GitHub-verified R11-1 establishment `b0247776128fab11c6d8715d38afd64f4f799a2b` and incorporates R11-2 `bf1da6fafa8f3c9ed9a9d3974ff1c807778fb9b1` and R11-3 `f2b2c1abb69c1a3eb2fb1bc5db66058782892aed` through cherry-picks. The [checkout transcript](checkout.txt) records the exact GitHub refs, integration history and frozen Phase 1 interface comparison.

## Acceptance results

The integration and closing suite rows represent separate runs with the Round 10 pipeline test selection. The media is the canonical byte-identical SYNTHETIC game. The [Round 5 authored SYNTHETIC reference](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/truth.json) supplies the grading observations independently of the reviewed output. [Material generation](material.txt) · [Exact media hash](input-hash.txt) · [Reviewer actions and grader output](canonical.txt)

| SYNTHETIC measure | R9 baseline | R10 baseline | R11 result | Evidence |
| --- | ---: | ---: | ---: | --- |
| Shots component | 9/9 | 9/9 | 9/9 | [Component output](shots.txt) |
| Review component | 9/9 | 9/9 | 9/9 | [Component output](review.txt) |
| Integration suite | 38/38 | 38/38 | 38/38 | [First full run](integration.txt) |
| Closing suite | 38/38 | 38/38 | 38/38 | [Second full run](closing.txt) |
| OCR anchor matches | 48/48 | 48/48 | 48/48 | [Canonical output](canonical.txt) |
| Shot-attempt precision and recall | 16/16 each | 16/16 each | 16/16 each | [Canonical output](canonical.txt) |
| Makes precision and recall | 12/12 each | 12/12 each | 12/12 each | [Canonical output](canonical.txt) |
| Identifiable matched shooter attribution | 8/8 | 8/8 | 8/8 | [Canonical output](canonical.txt) |

All eight SYNTHETIC counts matched both prior baselines. The SYNTHETIC Shots and Review browser controls independently passed 3/3 and 6/6. [R9 rollup](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/README.md#final-conformance) · [R10 baseline and reviewed case counts](../round10-acceptance/README.md#acceptance-results)

~~~text
{"evidence":"SYNTHETIC","book":"Round 5 fixture author","attempts":{"matched":16,"draftCount":16,"humanCount":16,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"makes":{"matched":12,"draftCount":12,"humanCount":12,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"ocr":{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"attribution":{"identifiableMatched":8,"correct":8,"accuracy":1},"exactAfterReview":{"exact":true,"differences":[]}}
~~~

### Carried item closings

| Item | Closing form | Round 11 SYNTHETIC evidence |
| --- | --- | --- |
| S1a | ACCEPTANCE DEFECT, **CORRECTED AND RE-PROVEN** | The corrected control attributed jersey identity with supplied calibration and abstained without the prelude. [Opaque jersey and no-prelude control](jersey.txt) |
| S1b | CODE DEFECT, **FIXED AND RE-PROVEN** | The stationary-ball control preserved the 5,000 ms attempt and left footage-only identity null. [Optical controls](s1b.txt) |
| S1c | CODE DEFECT, **FIXED AND RE-PROVEN** | Both tracks retained identity through the overlap, and the duplicate-roster control abstained. [Independently labeled overlap and duplicate-roster controls](s1c.txt) |
| V2 | ACCEPTANCE DEFECT, **CORRECTED AND RE-PROVEN** | All six current contract-bound Chromium cases passed. [Corrected chromium cases](review-browser.txt) |

### David-supplied build proof

- **R11-2, Scorekeeper Confirm and setup.** The independent SYNTHETIC script reproduced nine timestamped events, nine labels, `5/5` reconciliation states and `2/2` duplicate-number attributions resolved by jersey color. Four unreadable or ambiguous input controls remained null. The labeled store again measured `2/3` matching shot values and `2/3` matching shooter identities against the deliberately conflicting confirmed taps. Chromium exercised two viewports, returned HTTP `401/403` for the authorization controls, and produced eight events and eight labels with the optional foul absent. The historic visual styling was verified in the preview. The exact attached-standard comparison remains unverified because the attachment receipt differs. [Landed R11-2 record](https://github.com/eaglevisiondigital/theboss/blob/bf1da6fafa8f3c9ed9a9d3974ff1c807778fb9b1/engage/video-stats/round11-scorekeeper/README.md#synthetic-proof) · [Integrated rerun](scorekeeper.txt) · [Chromium output](scorekeeper-browser.txt) · [Receipt](../round11-autopsy/checkout.txt)

- **R11-3, AI autonomy.** The independent SYNTHETIC sequence reproduced `6/6` shot values, including five known values and one expected abstention, `6/6` basket rulings, and `6/6` draft-point consequences on the integrated head. The waved-off make contributed zero draft points and stayed available for human review. The counted and waved-off signals were exercised with structured observations. Pixel-level signal recognition remains a specification remainder. [Landed R11-3 record](https://github.com/eaglevisiondigital/theboss/blob/f2b2c1abb69c1a3eb2fb1bc5db66058782892aed/engage/video-stats/round11-autonomy/README.md#synthetic-proof) · [Integrated rerun](autonomy.txt)
- **R11-2 and R11-3 interoperability.** The SYNTHETIC smoke test imported six actual autonomy draft events into the scorekeeper service without translation. The counted three-point attempt reconciled as `MATCHED`. The waved-off make remained `AI ONLY` with zero draft points, and the indeterminate value remained `AI ONLY`. The accepted tap retained its `scorekeeper-confirmed` source. [Smoke-test driver](check-interop.mjs) · [Output](interop.txt)

These SYNTHETIC proofs have their own fixtures and counts. The scorekeeper and autonomy proof outputs match their committed JSON files byte for byte. The table above contains the established pipeline suite. Real accuracy remains **0/7 real checks** and awaits David's Calvary film, an independent human stat book for the same game, and a timed human review. [Fixture hashes and proof comparison](new-scope-hash.txt) · [R11-1 evidence gate](../round11-autopsy/README.md#r11-1-closing-and-working-map)

## Dependency records and evidence requests

The historical evidence requests retain the closing forms verified by R11-1. The current SYNTHETIC checks exercise the build on the integrated Round 11 line. [R11-1 establishment](../round11-autopsy/README.md)

### Shots S2

> S2. Reproduce the original R4 Shots screenshots. The R4 summary reports two of three failed. Individual criteria are unavailable.

[Definition and exhausted routes established by R11-1](../round11-autopsy/README.md#s2-closing-evidence-quoted)

> **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.

[Closing form and exact artifact ask](../round11-autopsy/README.md#s2-closing-evidence-quoted) · [Replay procedure](https://github.com/eaglevisiondigital/theboss/blob/ec17fb944beedd20ed399d8718e03ee01ba6561f/engage/video-stats/round10-s2/README.md#check-enabled-by-delivery)

The historical reconstruction is **CANNOT RUN**. The Round 10 archive reached all five recovered Round 4 refs and found zero candidate image or archive paths. The Round 4 task record returned HTTP 403. No original image or replay record surfaced in Round 11. The current build's independent SYNTHETIC evidence returned the following. [Archive evidence](../round10-autopsy/archive.txt) · [Task access](../round10-autopsy/task-access.txt) · [Round 11 Shots browser output](shots-browser.txt)

~~~text
{"check":"qualified-stats-source.png","fixture":"SYNTHETIC","verdict":"PASS","source":"stats-1","separateWatch":"watch-1","mediaSha256":"120e386b6fcf8c07032e27e08ad8b9d8ef3b81125ae0ada70d56ae9d1335f0fc","owningScorekeeperHttp":200,"wrongTeamHttp":403,"collision":"WATCH_STATS_SOURCE_COLLISION","unqualified":"STATS_SOURCE_REQUIRED","wrongBytes":"STATS_MEDIA_DIGEST_MISMATCH"}
{"check":"unique-tracked-shooter.png","fixture":"SYNTHETIC","verdict":"PASS","mediaMs":5000,"playerId":"a1","playerConfidence":0.65,"briefOcclusionSeconds":[4.79,4.81],"sameJerseyNearBallWithoutPossession":null,"longOcclusion":null}
{"check":"ambiguous-jersey-unattributed.png","fixture":"SYNTHETIC","verdict":"PASS","mediaMs":3000,"flags":["shot_zone_midrange","ambiguous_jersey"],"draftPlayerId":null,"certifiedPlayerId":null,"certifiedUnattributedPoints":2,"certifiedRevision":4}
Exit 0
~~~

### NETLIFY-CONNECT

The definition remains the reported Round 7 development-preview reachability incident. R8-4 calls it “A separate historical reachability evidence line.” R9-1 places it “outside the product inventory.” The archived CONNECT transcripts concern the R6 YouTube path. [Definition and exhausted routes established by R11-1](../round11-autopsy/README.md#netlify-connect-closing-evidence-quoted) · [R10 archive ledger](../round10-netlify/README.md#netlify-connect)

> **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.

[Closing form and exact artifact ask](../round11-autopsy/README.md#netlify-connect-closing-evidence-quoted)

The historical attempt and both historical Review host slots are **CANNOT RUN**. The exact target, invocation and failure archive remain absent. The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts. The Round 11 loopback execution below gives the interim build-side evidence. [R10 per-attempt ledger](../round10-netlify/README.md#netlify-connect) · [Round 11 loopback output](host-local.txt)

### Historical Round 4 Review checks

Exact historical screenshot reproduction remains **FAIL**. The historical checks remain **NOT RUN**. The Round 4 recap reported four failures among the five checks. Available records leave the original filenames, assertions and mapping of the four failures absent. The Round 10 per-slot record carries forward. [R11-1 historical Review readback](../round11-autopsy/README.md#item-definitions-and-closing-evidence) · [R10 per-slot source](../round10-netlify/README.md#original-round-4-review-screenshot-checks)

> | Original screenshot check | Round 10 disposition | Artifact needed |
> | --- | --- | --- |
> | Round 4 Review slot 1 | **CANNOT RUN** | Original slot 1 image and case record with the filename, asserted state, fixture seed, rendering target, capture steps and expected and observed result. |
> | Round 4 Review slot 2 | **CANNOT RUN** | Original slot 2 image and case record with the filename, asserted state, fixture seed, rendering target, capture steps and expected and observed result. |
> | Round 4 Review slot 3 | **CANNOT RUN** | Original slot 3 image and case record with the filename, asserted state, fixture seed, rendering target, capture steps and expected and observed result. |
> | Round 4 Review slot 4 | **CANNOT RUN** | Original slot 4 image and case record with the filename, asserted state, fixture seed, rendering target, capture steps and expected and observed result. |
> | Round 4 Review slot 5 | **CANNOT RUN** | Original slot 5 image and case record with the filename, asserted state, fixture seed, rendering target, capture steps and expected and observed result. |
>
> **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence. [R9-4 corrected V2 acceptance](https://github.com/eaglevisiondigital/theboss/blob/63150db/engage/video-stats/round9-acceptance/README.md)

The current SYNTHETIC V2 browser execution reports the following. [Round 11 Review browser output](review-browser.txt)

~~~text
PASS 01-scoped-timestamp {"gameId":"r2-full-synthetic-game","eventId":"draft-shot-3000","requestedMs":3000,"actualMs":3000,"unsigned":401,"wrongTeam":403,"wrongOrg":403,"readerDraft":403,"deniedConnectedFixture":false}
PASS 02-stale-replay {"writeDenied":403,"replayRevision":2,"auditCount":1,"staleAttemptMutations":0}
PASS 03-ambiguous-jersey {"eventId":"draft-shot-3000","playerId":null,"flags":["shot_zone_midrange","ambiguous_jersey","team_only"],"status":"confirmed"}
PASS 04-coverage-gate {"actions":["add","confirm","correct","exclude"],"coverageUncheckedRejected":true,"certifiedSnapshot":null}
PASS 06-scorekeeper-draft {"status":"Draft · certification recorded","officialSnapshot":null,"certifiedRevision":29,"certifyDisabled":true}
PASS 05-official-score {"score":{"home":16,"away":4},"revision":29,"clips":12,"readerAuthorized":true,"scorekeeperOnlyOfficial":403,"pageErrors":[]}
Exit 0
~~~

### Review V1 connected host

**EXTERNAL DEPENDENCY, DEPENDENCY NAMED.** The Round 10 dependency terms and Round 9 replay recipe carry forward. [R10-4 connected host](../round10-acceptance/README.md#v1-connected-host) · [R9-4 dependency and closure recipe](https://github.com/eaglevisiondigital/theboss/blob/63150dbc7948f9d7f72c106bb42ab5722ccc290f/engage/video-stats/round9-acceptance/README.md#v1-connected-host) · [R8-4 controlling settlement](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#review-v1-host-settlement)

> The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.

The Round 11 SYNTHETIC interim evidence refreshes the tested head. The dependency on the authenticated Engage fixture and durable host remains open. [Round 11 loopback command and output](host-local.txt)

~~~text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
Exit 0
~~~

## Findings for David

The two historical closings require the artifacts specified above. R11-1 identified no proven criterion contradiction. The Round 11 scorekeeper and autonomy checks cover David-supplied build scope with separate evidence. The presentation source mismatch concerns available evidence for the visual comparison. The issued finding statement carries verbatim. [R11-1 issued David list](../round11-autopsy/README.md#round-10-david-list-as-issued) · [R10-4 findings](../round10-acceptance/README.md#findings-for-david)

> Zero criterion findings this handoff and zero historical findings to carry forward.

## Contract change flagged after acceptance

David-supplied product direction relayed by DT on November 29, 2026, at 9:32 p.m. CST charters manual stat entry for games with no video. The dated charter records the frozen clauses, proposed manual provenance and authorization boundaries, and the contract decision requested. This documentation-only addendum carries the measured acceptance evidence and classification objective forward. [Manual no-video contract charter](manual-no-video-charter.md)
