# Boss Stats Round 13 · R13-2 component consolidation

Boss Stats is a basketball development preview and a planned Boss Engage add-on. Its release follows its own schedule. [R13-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md)

## Closing run

The verified Round 12 integrated closing record is `a19bfb040b20befa2bf99bb81b445e92918630bf`. R13-2 cherry-picked the landed R13-1 record onto that line. The resulting tested head was `a03b63b1cbabb74516781eb38248aa42750be70f`. The integrated tree matches R13-1. Its only change from the Round 12 archival head is the establishment record. At R13-2 closure, R13-3 had no landed changes to integrate. [Checkout and source audit](source-audit.txt) · [Round 12 closing record](../round12-e2e/README.md)

The canonical **SYNTHETIC** game `r2-full-synthetic-game` ran as `r13-consolidation-synthetic`. The Round 5 harness `aee5b772bdb780616edf9667f46665ae9377a134` invoked the Round 2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The 48-second fixture measured 79,057 bytes. The synthetic fixture hash `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd` matched the ten-run series. The local authenticated Chromium review used the source-owning scorekeeper, a separate certified-reader grant and the qualified fixed-view stats upload `stats-1` alongside `watch-1` family playback. The run name identifies this pass in the comparison. [Executed commands and outputs](console.txt) · [Canonical and book comparison](authored-grade.json)

~~~text
{"durationMs":48000,"mediaBytes":79057,"mediaDigest":"deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd"}
{"game":"r2-full-synthetic-game","attempts":16,"anchors":48}
/workspace/work/r13-2-scratch/replay/synthetic-game.mp4: OK
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":50919,"officialScore":{"home":16,"away":4}}
{"evidence":"SYNTHETIC","scores":{"expected":{"home":16,"away":4},"draft":{"home":16,"away":4},"confirmed":{"home":16,"away":4},"draftMinusExpected":{"home":0,"away":0},"confirmedMinusExpected":{"home":0,"away":0},"confirmedMinusDraft":{"home":0,"away":0}},"coverage":{"matched":12,"total":12,"recall":1,"missedEventIds":[]},"ocr":{"confidence":{"count":48,"min":0.88162994,"median":0.9618940699999999,"max":0.9655699900000001},"generatedAnchorMatches":48,"generatedAnchorCount":48},"activeReviewMs":50919,"draftOnly":[],"certifiedOnly":[],"equivalentReplacements":[{"draftEventId":"draft-shot-5000","certifiedEventId":"cbff42fe-de0e-4479-8e74-235f2ca399ea","mediaMs":5000,"period":1,"clockRemainingMs":246000,"side":"away","playerId":"a1","value":3,"outcome":"missed"}]}
{"evidence":"SYNTHETIC","timingBasis":"synthetic_agent_operated_browser","fullPlaybackMs":48000,"activeReviewMs":50919,"actions":{"add":1,"certify":1,"confirm":16,"correct":8,"exclude":1}}
{"evidence":"SYNTHETIC","gameId":"r2-full-synthetic-game","runId":"r13-consolidation-synthetic","statsSource":"stats-1","sources":[{"sourceId":"watch-1","purpose":"watch","kind":"external_playback","qualifiedFixedView":false},{"sourceId":"stats-1","purpose":"stats","kind":"uploaded_file","qualifiedFixedView":true}]}
{"evidence":"SYNTHETIC","book":"Round 5 fixture author","attempts":{"matched":16,"draftCount":16,"humanCount":16,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"makes":{"matched":12,"draftCount":12,"humanCount":12,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"ocr":{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"attribution":{"identifiableMatched":8,"correct":8,"accuracy":1},"exactAfterReview":{"exact":true,"differences":[]}}
Exit 0
~~~

The fresh **SYNTHETIC** count comparison uses the same integrated selection as R12-6 and the same component selections as the matching file groups in that suite. Historical contract inventory counts are quoted under their component where relevant. [Current integrated output](integrated-tests.txt) · [Current component outputs](component-tests.txt) · [R12-6 integrated output](../round12-e2e/integrated-tests.txt) · [R12-4 component and gate table](../round12-acceptance/README.md#synthetic-pipeline-acceptance)

| SYNTHETIC measure | Round 12 | Round 13 R13-2 | Reconciliation |
| --- | ---: | ---: | --- |
| Integrated suite | 38/38 | 38/38 | Same eight file groups and suite count |
| Ingest, attachment and post-game selection | 10/10 | 10/10 | Same cases in the integrated selection |
| OCR component selection | 2/2 | 2/2 | Same cases in the integrated selection |
| Shots component | 9/9 | 9/9 | Same selection as R12-4 |
| Review component | 9/9 | 9/9 | Same selection as R12-4 |
| Accuracy grader component selection | 8/8 | 8/8 | Same cases in the integrated selection |
| OCR anchors | 48/48 | 48/48 | Same match and denominator |
| Shot-attempt precision and recall | 16/16 each | 16/16 each | Same one-to-one matches against the independent fixture-author book |
| Made-shot precision and recall | 12/12 each | 12/12 each | Same made-shot matches |
| Identifiable matched shooters | 8/8 | 8/8 | Same identifiable denominator and matched shooter result |
| Draft box score, home–away | 16–4 | 16–4 | Same score |
| Certified box score, home–away | 16–4 | 16–4 | Same score, with zero exact-agreement differences |
| Actual full playback | 48.000 s | 48.000 s | Same video runtime |
| Review actions, confirm / correct / exclude / add / certify | 16 / 8 / 1 / 1 / 1 | 16 / 8 / 1 / 1 / 1 | Same action counts |
| Active browser review | 50.606 s | 50.919 s | +313 ms across separate live browser sessions with the same playback time and action counts |

~~~text
$ node --test --test-reporter=spec engage/video-stats/**/*.test.mjs
ℹ tests 38
ℹ pass 38
ℹ fail 0
Exit 0
~~~

[Draft box score](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Certified box score](confirmed-box-score.json) · [Event comparison](summary.json)

## Ingest and OCR

**Ingest · CONFORMS.** The current component selection passed all 10 **SYNTHETIC** tests across attachment, transaction and post-game checks. The recorded game sources above show the qualified fixed-view upload and separate family playback. The standing R5-1 inventory result is 12/12 for inspected uploads and controlled links, carried by R6-6 and R12-6. The controlled links result belongs to the historical inventory. The current closing run exercises the post-game upload. [Fresh component output](component-tests.txt) · [Standing R6-6 inventory and conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance)

**OCR · CONFORMS.** The current **SYNTHETIC** component selection passed 2/2. The canonical fixed-view game matched 48/48 anchors. The standing R5-1 contract inventory was 8/8 under the separate fixed-view feed, as carried by R6-6 and R12-6. [Fresh component output](component-tests.txt) · [Canonical OCR output](summary.json) · [Standing R6-6 inventory and conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance)

## Shots and Review current controls

The fresh **SYNTHETIC** Shots and Review selections each passed 9/9. The canonical fixed-view game yielded 16 draft attempts, with 16/16 matching attempts and 8/8 identifiable matched shooters in the fixture-author comparison. The qualified stats upload and the separate playback source are in the run output. The fresh Review pass played all 48 seconds, exercised five audit action types and produced the game-keyed certified box score with exact agreement. [Fresh test results](component-tests.txt) · [Run output](console.txt) · [Author-book grading](authored-grade.json)

The carried controls below quote executable R12-4 evidence at its established state. They are independent of the historical Shots and Review gaps.

| Item | Carried closing form | Carried **SYNTHETIC** output |
| --- | --- | --- |
| S1a | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | `"calibrated":{"mediaMs":5000,"playerId":"a1","playerConfidence":0.65}` with a no-prelude `"playerId":null` and `"verdict":"PASS"`. [Opaque-jersey control](../round12-acceptance/records/jersey.txt) |
| S1b | **CODE DEFECT, FIXED AND RE-PROVEN** | The stationary-ball control returned `"detectedTimes":[3000,5000,7000,9000]` and `"ballDetectionVerdict":"PASS"`, with footage-only shooter attribution null at 5,000 ms. [Optical control](../round12-acceptance/records/s1b.txt) |
| S1c | **CODE DEFECT, FIXED AND RE-PROVEN** | `{"overlapContinuity":{"12":true,"23":true},"overlapReleaseAttribution":true,"footageOnlyReleaseAttribution":false,"ambiguityAbstention":true}`. [Labeled overlap and duplicate-roster controls](../round12-acceptance/records/s1c.txt) |
| V2 | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | 6/6 current Chromium checks passed. The carried executable output follows. [Current contract-bound Review checks](../round12-acceptance/records/review-browser.txt) |

The carried Shots Chromium record gives three passes for qualified-source separation, unique tracked identity and ambiguous-jersey abstention. Its separately executed footage-only pass on the canonical fixed-view fixture returned `"arcs":16,"namedShooters":0` and the motion attempt at `"mediaMs":31000` with null shooter. The fresh canonical author-book result above applies to the established pipeline configuration, which uses the fixture's calibration. [Carried Shots browser and footage-only output](../round12-acceptance/records/shots-browser.txt)

~~~text
PASS 01-scoped-timestamp {"gameId":"r2-full-synthetic-game","eventId":"draft-shot-3000","requestedMs":3000,"actualMs":3000,"unsigned":401,"wrongTeam":403,"wrongOrg":403,"readerDraft":403,"deniedConnectedFixture":false}
PASS 02-stale-replay {"writeDenied":403,"replayRevision":2,"auditCount":1,"staleAttemptMutations":0}
PASS 03-ambiguous-jersey {"eventId":"draft-shot-3000","playerId":null,"flags":["shot_zone_midrange","ambiguous_jersey","team_only"],"status":"confirmed"}
PASS 04-coverage-gate {"actions":["add","confirm","correct","exclude"],"coverageUncheckedRejected":true,"certifiedSnapshot":null}
PASS 06-scorekeeper-draft {"status":"Draft · certification recorded","officialSnapshot":null,"certifiedRevision":29,"certifyDisabled":true}
PASS 05-official-score {"score":{"home":16,"away":4},"revision":29,"clips":12,"readerAuthorized":true,"scorekeeperOnlyOfficial":403,"pageErrors":[]}
Exit 0
~~~

The carried **SYNTHETIC** V1 loopback provides the precise local proof boundary. Authenticated connected-host behavior and durable state across process recreation remain a BOSS ecosystem lane dependency. [Carried V1 local proof](../round12-acceptance/records/host-local.txt)

~~~text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
~~~

## Consolidation statement

- **Ingest · CONFORMS.** Fresh SYNTHETIC attachment, ingest and post-game selection 10/10. The qualified fixed-view `stats-1` upload is attached alongside separate `watch-1` family playback. [Component output](component-tests.txt) · [Game-source output](console.txt)
- **OCR · CONFORMS.** Fresh SYNTHETIC component selection 2/2 with 48/48 canonical fixed-view anchors matched. [Component output](component-tests.txt) · [Canonical output](summary.json)
- **Shots · DEVIATES.** Fresh SYNTHETIC Shots selection 9/9, 16/16 shot-attempt precision and recall and 8/8 identifiable matched shooters. S1a, S1b and S1c retain their corrected and re-proven closing states. The entire Shots remainder is the **S2 Round 4 Shots replay record**, **PROVEN UNCLASSIFIABLE IN-LANE**, a named **RECORD GAP** owned by the Lane 9 Round 4 task-record custodian, or David where the artifact is David-side. The input is the three original Shots screenshot files and per-image replay record with assertions, expected and observed behavior, fixture or seed, rendering target and failed observations, or a faithful export preserving those fields and the images. It would identify and permit controlled replay of the individual historical checks and support the disposition dictated by the preserved evidence. [Current results](component-tests.txt) · [R12-4 issued S2 request](../round12-acceptance/README.md#s2-round-4-shots-replay-record)
- **Review · DEVIATES.** Fresh SYNTHETIC Review selection 9/9 and completed canonical certified review. V2 retains its corrected and re-proven closing state. The Review remainder consists of V1 connected Engage preview, the historical Round 4 Review screenshots and the NETLIFY-CONNECT record, with the exact bounds and owners stated below. [Current results](component-tests.txt) · [V2 proof](../round12-acceptance/records/review-browser.txt)
- **Integrated line · CONFORMS on SYNTHETIC evidence.** The canonical run at `a03b63b1cbabb74516781eb38248aa42750be70f` regenerated the 79,057-byte clip with the verified fixture SHA-256 above, ran all 38/38 integrated tests and certified the 16–4 score after 50.919 seconds of active Chromium review. The authored fixture-book grading exactly agreed after review. [Executed verification](console.txt) · [Suite output](integrated-tests.txt)

### Bounded Review remainder for R13-5

1. **V1 connected Engage preview · EXTERNAL DEPENDENCY, DEPENDENCY NAMED.** The BOSS ecosystem lane owns delivery of an authenticated connected Engage development-preview host with a shared basketball post-game test game, scoped owning-team scorekeeper and separate certified reader, an authorized qualified recording, and durable atomic state keyed by organization, game and run. Those inputs would enable connected scope, bound-media and persistence proof after recreating the host, including retaining revision and audit, replaying without a second mutation, rejecting stale commands and verifying separate-reader access to the exact score and clips. [R12-4 V1 dependency](../round12-acceptance/README.md#review-v1-connected-host)
2. **Historical Round 4 Review screenshots · DEPENDENCY NAMED.** Exact screenshot reproduction remains **FAIL**. Original slots 1–5 are each **CANNOT RUN**, with historical checks **NOT RUN**. The Lane 9 Round 4 task-record custodian owns the five original Review screenshots and per-case assertions, fixture seeds, rendering targets, capture instructions, and expected and failed observations, or a faithful case-by-case export with original images and replay basis. Delivery would enable each historical comparison and map the four historically reported failures to their original slots. [R12-4 historical Review screenshot request](../round12-acceptance/README.md#historical-round-4-review-screenshot-record)
3. **NETLIFY-CONNECT Round 7 incident record · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 7 task-record custodian owns the original timestamped incident transcript, or equivalent text export, with exact preview target, invocation, proxy and network context, full error, and evidence identifying its relationship to V1, plus fixture and actor mapping where required. David is the alternate where the artifact is David-side. The record would identify the historical check and support a comparable reachability replay and evidence-based disposition under the issued decision table. Historical Review host slots 1 and 2 each remain **CANNOT RUN** pending separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, exact invocations and original failure transcripts, carried to the same record owner as historical host evidence. Delivery would let each host check be identified and reproduced separately. [R12-4 issued NETLIFY-CONNECT request and host slots](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)

The owned remainders handed to R13-5 are the S2 record gap in the Shots statement and the three Review entries above. The issued out-of-lane request wording and decision tables remain in R13-1 for verbatim carry. [Established requests](../round13-autopsy/README.md#out-of-lane-evidence-requests-as-issued)
