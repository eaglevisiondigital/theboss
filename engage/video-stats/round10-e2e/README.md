# Boss Stats Round 10 closing verification and conformance

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pinned closing verification

The verified Round 10 upstream branch stack landed before the closing commands ran. The measured pipeline was `261743d774c2db12d681f0c7c467a7ee95a6846c`, the GitHub-verified R10-5 head. The [upstream and fixture receipt](pipeline-head.txt) names the exact R10-1 through R10-5 remote SHAs and the two pinned fixture checkouts. The [source audit](source-audit.txt) records the Round 6 through Round 10 inspected component paths and the frozen contracts comparison.

The canonical SYNTHETIC game `r2-full-synthetic-game` was an exact **79,057-byte, 48-second** MP4 with SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The pinned Round 2 renderer was `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The pinned browser harness was `aee5b772bdb780616edf9667f46665ae9377a134`. The ingest used qualified fixed-view `stats-1` alongside separate `watch-1`. [Regeneration and exact hash output](console.txt) · [Timestamped draft and attached sources](run.json)

The agent-operated SYNTHETIC reviewer used actual loopback Chromium as `synthetic-reviewer`, a fixture principal with owning-team `scorekeep` and independently checked `read-certified` grants. The agent played the full clip, sought to each draft event and ran the connected Review controls. It logged 16 confirms, 8 corrections, 1 deletion via Exclude, 1 add, and 1 certification, producing the game-keyed SYNTHETIC certified box score. [Draft sheet](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Reviewed event ledger](reviewed-events.json) · [Certified box score](confirmed-box-score.json)

```text
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":51264,"officialScore":{"home":16,"away":4}}
```

```text
ℹ tests 38
ℹ pass 38
ℹ fail 0
Exit 0
```

[Closing console](console.txt) · [Integrated test output](integrated-tests.txt) · [SYNTHETIC reference](truth.json) · [Event comparison](summary.json) · [Raw artifact hashes](sha256.txt)

## Eight-run comparison

Scores are home–away. All figures in the table are **SYNTHETIC**. Browser review includes playback and uses the recorded agent-operated fixture workflow.

| SYNTHETIC run | Draft | Certified | OCR anchors matched | Active browser review | Record |
| --- | ---: | ---: | ---: | ---: | --- |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s | [R2-3](https://github.com/eaglevisiondigital/theboss/blob/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records/run-record.md) |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s | [R3-4](https://github.com/eaglevisiondigital/theboss/blob/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records/run-record.md) |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s | [R5-6](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/summary.json) |
| R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s | [R6-6](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/summary.json) |
| R7 closing | 16–4 | 16–4 | 48/48 | 51.402 s | [R7-6](https://github.com/eaglevisiondigital/theboss/blob/bdb298577da1af873762e5dc72be83cc0c98244b/engage/video-stats/round7-e2e/summary.json) |
| R8 closing | 16–4 | 16–4 | 48/48 | 51.218 s | [R8-6](https://github.com/eaglevisiondigital/theboss/blob/81d99d6797fe47834aae920da39f123d25e7b951/engage/video-stats/round8-e2e/summary.json) |
| R9 closing | 16–4 | 16–4 | 48/48 | 51.325 s | [R9-6](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/summary.json) |
| R10 closing | 16–4 | 16–4 | 48/48 | 51.264 s | [R10-6](summary.json) |

**EXPLAINED NON-REGRESSION.** The R10 SYNTHETIC draft and certified ledgers have identical scoring, player and timing facts. The sole row-ID change came from exercising delete and add. [R10 event-by-event comparison](summary.json)

| SYNTHETIC change | Draft ID | Certified ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
| --- | --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Equivalent delete and re-add | `draft-shot-5000` | `469702ad-6e17-439d-ac84-9ab839148897` | 5000 ms | 1 | 246000 ms | away | `a1` | 3 | missed |

The bundle's shorthand of 16–4 for R2 is its SYNTHETIC certified score. The archived R2 draft was 16–3, as was R3's. Both early drafts omitted the same away made free throw, `truth-11`, at media time 31,000 ms, period 3, with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Reviewers restored the event in both certified sheets. The later comparison configuration combines footage-derived ball positions with the inherited fixture-specific release calibration and drafts the free throw as `draft-shot-31000`. [R5 mechanism and archived event checks](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

## Classification objective

**ROUND FAILURE.** S2 and NETLIFY-CONNECT both close **PROVEN UNCLASSIFIABLE IN-LANE**. The original R4 Shots baselines and exact R7 Netlify CONNECT record remain missing. R10-1 reproduced the supported current SYNTHETIC case behavior and documented the gaps through the task, archive, and fixture routes. [R10-1 classification and evidence](../round10-autopsy/README.md#closing-verdict)

R10-1 quotes the R9-6 cause lines verbatim.

> S2 remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the original Round 4 Shots acceptance files, assertions, seed, render target and failed observations are missing. NETLIFY-CONNECT remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the Round 7 target URL, command, proxy context, raw failure and evidence tying its target to V1 are missing.

S2 is the separate historical reproduction of the three original R4 Shots acceptance screenshots. The report counts two historical failures and gives no mapping to the current three cases. NETLIFY-CONNECT is the separate reported R7 historical preview reachability attempt outside the product inventory. The historical target and any relationship to V1 remain unverified. The committed R9 closing table counted four CONFORMS rows and two DEVIATES rows. [R10-1 S2 identification](../round10-autopsy/README.md#s2--original-round-4-shots-acceptance-screenshots) · [R10-1 host lineage](../round10-autopsy/README.md#netlify-connect--historical-round-7-reachability-report)

R10-1's independent Round 4 tree scan verified all five recovered refs and found zero candidate screenshot or archive paths. The direct R4 and R7 task attempts returned HTTP 403. The R9 standalone task record was likewise inaccessible. [R10-1 archive output](../round10-autopsy/archive.txt) · [R10-1 task access](../round10-autopsy/task-access.txt)

The R9-6 sentence “R9-1 classified both lead items” refers to R9's S1c and V2. R9-1's closing assignments explicitly list S2 and NETLIFY-CONNECT separately as incomplete, which reconciles that sentence with the two cause lines above. [R9-1 closing assignments](../round9-autopsy/README.md#closing-counts-and-assignments) · [R9-6 wording](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/README.md#final-conformance)

## Final conformance

| Component | State | Evidence |
| --- | --- | --- |
| Ingest | **CONFORMS** | Round 6 carries across the R7 through R10 source audit. The fresh SYNTHETIC run accepted qualified fixed-view uploaded `stats-1` beside separate external playback `watch-1`. The integrated suite includes attachment, qualification and scope checks. [R6 verdict](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [Run](run.json) · [Suite](integrated-tests.txt) |
| OCR | **CONFORMS** | Round 6 carries across the R7 through R10 source audit. The same SYNTHETIC closing replay paired 48/48 generated OCR anchors. [R6 verdict](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [Fresh replay](summary.json) |
| Shots | **DEVIATES** | Carry-in (i) and the Shots cases in (iv). S1a, **ACCEPTANCE DEFECT**, is **CORRECTED AND RE-PROVEN**. S1b and S1c, **CODE DEFECT**, are **FIXED AND RE-PROVEN** under the respective SYNTHETIC 5,000 ms timing and track-continuity checks. S2 is **PROVEN UNCLASSIFIABLE IN-LANE**. The Lane 9 R4 task-record custodian owns the three original screenshot files, per-image assertions, expected and failed observations, fixture or seed, and rendering target, or their faithful export. The fresh current controls and historical reproduction have separate evidence. [R10-1 classification](../round10-autopsy/README.md) · [R10-2 S2 request](../round10-s2/README.md) · [R10-4 final acceptance](../round10-acceptance/README.md) |
| Review | **DEVIATES** | Carry-ins (ii), (iii), (v), the Review case in (iv) and the connected-host part of (viii). V1 is **EXTERNAL DEPENDENCY, DEPENDENCY NAMED**. The BOSS ecosystem lane owns the authenticated, scoped connected Engage preview, authorized attached stats media and durable atomic state. Interim loopback confirm and replay returned revision 2, a stale edit returned `409/STALE_RUN`, and reinitialization returned `revision=1 auditEntries=0`. V2, **ACCEPTANCE DEFECT**, is **CORRECTED AND RE-PROVEN**, with six SYNTHETIC Chromium cases passed. R4 exact historical screenshot reproduction remains **FAIL** and original Review slots 1, 2, 3, 4 and 5 each **CANNOT RUN**. The Lane 9 R4 custodian owns the original five files and accompanying case record. NETLIFY-CONNECT is **PROVEN UNCLASSIFIABLE IN-LANE**, a separate historical reachability line outside the product inventory. The Lane 9 R7 custodian owns the original URL, invocation and proxy context, full failed output and evidence of any relationship to V1. Historical R7 host slots 1 and 2 each **CANNOT RUN** without verified host, endpoints, fixture, actors and replay recipe. [V1 and V2 final acceptance](../round10-acceptance/README.md) · [R10-3 per-slot output and dependencies](../round10-netlify/README.md) |
| Accuracy | **CONFORMS** | Carry-in (vi). **CONFORMS-SYNTHETIC** confirms and supersedes R9 on the R10 integrated application line. The fresh authored-book SYNTHETIC grade had 16/16 attempt precision and recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooter attributions, and exact certified rows and period totals. The SYNTHETIC one-session browser median was 51.294 s including playback. The real median remains **NOT MEASURED**. [R10-5 verdict and measurements](../round10-accuracy/README.md) · [Grade and timing output](../round10-accuracy/grading.txt) |
| E2E | **CONFORMS** | The closing SYNTHETIC suite passed 38/38. The byte-identical media played for the full 48 seconds. The agent-operated Chromium review recorded every required action, certified the exact SYNTHETIC 16–4 sheet, paired 48/48 OCR anchors and ran for 51.264 s active browser time. **EXPLAINED NON-REGRESSION**. [Suite](integrated-tests.txt) · [Commands and raw output](console.txt) · [SYNTHETIC comparison](summary.json) |

## Remaining evidence

The product table accounts for carry-ins (i) through (vi) and the connected Review host in (viii). The remainder here accounts for (vii) and the other two R6-4 dispositions in (viii).

| Carry-in | Classification and owner | Interim evidence and delivery |
| --- | --- | --- |
| (vii), Calvary readiness pack | Intake, grading runbook, timed review procedure and SYNTHETIC-VS-SYNTHETIC dry run are **PRESENT AND COMMITTED**. The inherited Pack Index is **NOT FINAL** under the inline-gate requirement. David carries the material personally. | The committed index links the parts and states the real-data gate. The linked runbook contains all four pilot lines. R10-5 records each gate beside the parts, and the inherited index itself lacks those lines. [R10-5 readiness readback](../round10-accuracy/readiness.md) |
| (viii), R6-4 motion-shutter validation | EXTERNAL DEPENDENCY. Boss Stats pipeline owner handles validation under representative court motion, changing lighting and occlusion. | R6 recovered eight SYNTHETIC observations from 31,000 to 31,700 ms and increased draft attempts from 15 to 16 with zero supplied player or release observations. The recovered event remained pending with null side and player. [R6-4 motion-shutter proof](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md#automatic-motion-shutter-observations--resolved-on-synthetic-material) |
| (viii), R6-4 post-game YouTube attachment | EXTERNAL DEPENDENCY. The Engage channel integration owner supplies authorized metadata and a connected channel with a qualified sample. The preview environment owner supplies outbound API, player and media access. The Engage media adapter owner supplies authorized matching decoder bytes. | The historical result was `YOUTUBE_LOOKUP_UNAVAILABLE`, CONNECT HTTP 403, `playbackEstablished:false` and `STATS_MEDIA_UNAVAILABLE`. The controlled decoder produced 15 SYNTHETIC events and 48 SYNTHETIC anchors, all keyed to the probe game. [R6-4 YouTube evidence](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/youtube.txt) |

## David list

The acceptance record reissues the finding statement verbatim.

> Zero criterion findings this handoff and zero historical findings to carry forward.

R10-2 and R10-3 evidence records contain zero Phase 1 contract-change flags. The artifact asks are as follows. [R10-4 findings](../round10-acceptance/README.md#findings-for-david) · [R10-2 disposition](../round10-s2/README.md) · [R10-3 disposition](../round10-netlify/README.md)

- The Lane 9 R4 task-record custodian owns the original three Shots screenshot files and accompanying per-image assertion and replay record from task `6b0c6e0c`, plus the original five Review captures from the same task. Supply original files with expected and observed state, fixture or seed, rendering target or capturing environment, and failed observations for each capture. A faithful per-case export can supply each filename and referenced image with the same fields. The original filenames and image format are absent from accessible records. [R10-1 Shots and historical Review requirements](../round10-autopsy/README.md#historical-review-archive-and-working-map)
- The Lane 9 R7 task-record custodian owns a timestamped transcript or equivalent text export with the original Netlify development-preview target URL, exact executed invocation, proxy and network context, full failure output, and evidence of any relationship to V1. Supply fixture and actor mapping if required for that replay. The two historical host replay slots also need the original hosts or endpoints, fixture game, authenticated actors, invocations and failure transcripts. [R10-1 NETLIFY-CONNECT requirements](../round10-autopsy/README.md#netlify-connect--historical-round-7-reachability-report)
- The BOSS ecosystem lane owns the V1 connected Engage development preview using the shared basketball post-game test game, authenticated actors with owning-team scorekeeper and separate certified-reader grants, the authorized attached stats recording and atomic durable state keyed by organization, game and run. The connected check exercises revision and audit survival across host replacement, idempotent replay, stale rejection, and separately authorized score and clip access. [R10-4 connected acceptance record](../round10-acceptance/README.md#v1-connected-host)
- David supplies the Calvary film from a fixed, elevated, wide stats feed that keeps all ten players, both baskets and court lines in frame for the full game. Record source offsets and gaps, and preserve the readable scoreboard and clock. The family watch feed is separate. The intake accepts playable MP4, WebM or QuickTime MOV, or a completed authorized connected-channel YouTube recording with access to the same decoder bytes. [Committed intake](https://github.com/eaglevisiondigital/theboss/blob/aec8d64a1e8d0775b54094e0b4d671a3f03aae1a/engage/video-stats/r6-readiness/intake-for-david.md)
- David supplies an independent human stat book for the same game, kept without sight of the AI draft, with the film-aligned attempt ledger, period and final totals, score and clock anchors, and reconciled team, player and team-only rows. [Committed intake](https://github.com/eaglevisiondigital/theboss/blob/aec8d64a1e8d0775b54094e0b4d671a3f03aae1a/engage/video-stats/r6-readiness/intake-for-david.md)
- David supplies the timed human review session. The authorized owning-team scorekeeper works the draft cold, watches the full game, records confirm, correct, exclude and add and logs active intervals through certification. The pilot threshold is median active review time of at most five minutes. [Committed timing commands](https://github.com/eaglevisiondigital/theboss/blob/aec8d64a1e8d0775b54094e0b4d671a3f03aae1a/engage/video-stats/r6-readiness/grading-runbook.md#3-review-and-export)

The fixed-view specification in the closed S1c record is an elevated, wide, fixed view holding all ten players in frame. Its independently labeled optical overlap and separated controls record players' paths, visible roster numbers before and after overlap, and the witnessed shooter at release. R9 supplies those SYNTHETIC controls, their independent labels, and a duplicate-roster ambiguity case for the closed S1c criterion. The S2 evidence request above asks for the historical fixture attached to each original screenshot criterion. [R9-1 fixture specification and labels](../round9-autopsy/README.md#s1c-evidence-routes) · [R10-2 replay inputs](../round10-s2/README.md#artifact-delivery)

## Real accuracy gate

**0/7 real checks.** David's Calvary film, independent human stat book and timed human review remain outstanding. All engineering handoffs proceeded without those inputs. The measured results apply to the SYNTHETIC fixture and agent-operated Chromium workflow. [R10-5 real-evidence gate](../round10-accuracy/README.md#verdict)

## Reproduction

Check out the pinned pipeline head, Round 5 harness and Round 2 renderer in separate clean worktrees. Set `PLAYWRIGHT_MODULE` to the installed Playwright ESM entry point and use a fresh scratch output directory. Verify the landed R10 upstream refs in [the pinned-head receipt](pipeline-head.txt).

```bash
mkdir "$output"
BOSS_RUN_ID=r10-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs)
```

[Closing console](console.txt) · [Integrated test output](integrated-tests.txt) · [Source audit](source-audit.txt) · [Artifact hashes](sha256.txt)
