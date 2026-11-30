# Boss Stats Round 12 closing verification and conformance

Boss Stats is a basketball development preview and a planned Boss Engage add-on. It ships when ready on its own schedule. The David-supplied build sections follow the November 29, 2026 product direction.

## Branch stack

The integrated line below includes the landed establishment, both build handoffs, acceptance and accuracy records. The closing verification used the exact verified R12-5 head. [Pre-run GitHub ref evidence](pipeline-head.txt)

| Handoff | GitHub branch | Verified head before the closing run | Record |
| --- | --- | --- | --- |
| R12-1 Establishment | `codex/engage-ai-stats-r12-autopsy` | `38a13572777c8ae7ea9d3d41c785c26001c6dcdc` | [Round 11 establishment](../round12-autopsy/README.md) |
| R12-2 Manual entry | `codex/engage-ai-stats-r12-manual-entry` | `e60dfc4404fc11a94fa2082beed7264344bb5b4e` | [David-supplied manual-entry proof](../round12-manual-entry/README.md) |
| R12-3 Carried build | `codex/engage-ai-stats-r12-build` | `1365e4a3370acd60ebe60c2f07f861ff8ad0809d` | [David-supplied build proof](../round12-build/README.md) |
| R12-4 Acceptance | `codex/engage-ai-stats-r12-acceptance` | `c597741e9607d5402ec84b9fc51b10e249308cb7` | [Acceptance and record-gap routing](../round12-acceptance/README.md) |
| R12-5 Accuracy | `codex/engage-ai-stats-r12-accuracy` | `0abf3ef62f64b06db093157f03bf31b8fd472b80` | [SYNTHETIC accuracy and readiness](../round12-accuracy/README.md) |
| R12-6 Closing | `codex/engage-ai-stats-r12-e2e` | Closing record is committed to this branch after the run | [Closing branch](https://github.com/eaglevisiondigital/theboss/tree/codex/engage-ai-stats-r12-e2e) |

R12-1 established four Round 11 CONFORMS rows, including Accuracy on SYNTHETIC evidence, and two DEVIATES rows. Both lead items closed PROVEN UNCLASSIFIABLE IN-LANE. Round 11's documentation-only manual-entry charter flagged source eligibility, timeline and provenance, and official output and season totals clauses. The standalone Round 11 task was unavailable for direct readback. [R12-1 establishment and working map](../round12-autopsy/README.md#r12-1-closing-and-working-map) · [R11-4 manual-entry charter](../round11-acceptance/manual-no-video-charter.md)

## Closing verification

The canonical SYNTHETIC game `r2-full-synthetic-game` was rendered from Round 2 `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` using the Round 5 closing harness `aee5b772bdb780616edf9667f46665ae9377a134`. The verified SYNTHETIC input was 79,057 bytes and 48 seconds, with SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. Run `r12-full-synthetic` used the qualified fixed-view stats recording `stats-1` with separate family playback `watch-1`. [Pinned heads](pipeline-head.txt) · [Command output](console.txt) · [Game and draft events](run.json)

The established agent-operated review workflow used the authenticated connected Chromium interface as the source-owning scorekeeper with a certified-reader grant. Chromium played the full SYNTHETIC clip and sought to each draft event. The action log records 16 confirms, 8 corrections, 1 delete via Exclude, 1 add and 1 certification. The SYNTHETIC draft was 16–4, the certified score was 16–4, OCR matched 48/48 anchors, and active browser review took 50.606 s. [Draft sheet](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Certified score](confirmed-box-score.json) · [Reviewed events](reviewed-events.json)

The executed SYNTHETIC review and integrated test commands reported:

~~~text
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":50606,"officialScore":{"home":16,"away":4}}

ℹ tests 38
ℹ pass 38
ℹ fail 0
Exit 0
~~~

[Review console](console.txt) · [Integrated tests](integrated-tests.txt) · [Source audit](source-audit.txt) · [Artifact SHA-256 receipts](sha256.txt)

## Ten-run comparison

Scores are home–away. All figures in this table are **SYNTHETIC**. Active browser review includes playback.

| SYNTHETIC run | Draft | Certified | OCR anchors matched | Active browser review | Record |
| --- | ---: | ---: | ---: | ---: | --- |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s | [R2-3](https://github.com/eaglevisiondigital/theboss/blob/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records/run-record.md) |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s | [R3-4](https://github.com/eaglevisiondigital/theboss/blob/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records/run-record.md) |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s | [R5-6](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/summary.json) |
| R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s | [R6-6](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/summary.json) |
| R7 closing | 16–4 | 16–4 | 48/48 | 51.402 s | [R7-6](https://github.com/eaglevisiondigital/theboss/blob/bdb298577da1af873762e5dc72be83cc0c98244b/engage/video-stats/round7-e2e/summary.json) |
| R8 closing | 16–4 | 16–4 | 48/48 | 51.218 s | [R8-6](https://github.com/eaglevisiondigital/theboss/blob/81d99d6797fe47834aae920da39f123d25e7b951/engage/video-stats/round8-e2e/summary.json) |
| R9 closing | 16–4 | 16–4 | 48/48 | 51.325 s | [R9-6](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/summary.json) |
| R10 closing | 16–4 | 16–4 | 48/48 | 51.264 s | [R10-6](https://github.com/eaglevisiondigital/theboss/blob/e3756978c504e1219cdad4a10779313882b098f9/engage/video-stats/round10-e2e/summary.json) |
| R11 closing | 16–4 | 16–4 | 48/48 | 51.250 s | [R11-6](https://github.com/eaglevisiondigital/theboss/blob/3c010bee7c2d8ea418ab2c64a6dabab9ef4fe3bc/engage/video-stats/round11-e2e/summary.json) |
| R12 closing | 16–4 | 16–4 | 48/48 | 50.606 s | [R12-6](summary.json) |

The Round 2 value of 16–4 in the bundle is the SYNTHETIC certified score. The archived R2-3 draft shows 16–3. The R2 and R3 SYNTHETIC drafts each missed the same made away free throw, `truth-11`, at 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored the event in both certified sheets. The later setup combines ball positions derived from footage with the established fixture calibration to draft it as `draft-shot-31000`. [Archive readback](archived-runs.txt) · [R5-6 event comparison](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

**EXPLAINED NON-REGRESSION.** The Round 12 SYNTHETIC video run retains the SYNTHETIC scores and OCR coverage issued in Round 11 and the later comparison records. The reviewed and drafted ledgers contain the same scoring, player and timing facts. [SYNTHETIC event reconciliation](summary.json)

| SYNTHETIC equivalent replacement | Draft ID | Certified ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
| --- | --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Delete via Exclude and re-add | `draft-shot-5000` | `8271a881-f6c5-49a7-a4dc-fb5846626451` | 5000 ms | 1 | 246000 ms | away | `a1` | 3 | missed |

## Round 12 classification objective

**ROUND FAILURE.** S2 and NETLIFY-CONNECT each close **PROVEN UNCLASSIFIABLE IN-LANE**. R12-4 routed two named record gaps to their custodians. The Lane 9 Round 4 task-record custodian owns the original three S2 screenshots and case-by-case replay evidence or an equivalent export. The Lane 9 Round 7 task-record custodian owns the timestamped original NETLIFY-CONNECT incident transcript or equivalent export, including the exact preview target, invocation, proxy context, complete error and the connection to V1. [S2 Round 4 Shots replay record](../round12-acceptance/README.md#s2-round-4-shots-replay-record) · [NETLIFY-CONNECT Round 7 incident record](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)

The cause lines carried by R12-1 from the Round 11 record read:

> S2 remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the original Round 4 Shots acceptance files, assertions, seed, render target and failed observations are missing. NETLIFY-CONNECT remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the Round 7 target URL, command, proxy context, raw failure and evidence tying its target to V1 are missing.

Both carried items have the stated closing form. Zero Round 12 pipeline items carry out in an **INCOMPLETE** state. [R12-1 cause lines and closing forms](../round12-autopsy/README.md#r12-1-closing-and-working-map) · [R12-4 named gaps and decision tables](../round12-acceptance/README.md)

## Final conformance

Four component rows are CONFORMS and two are DEVIATES. Accuracy conformance is SYNTHETIC.

| Component | State | Evidence |
| --- | --- | --- |
| Ingest | **CONFORMS** | The Round 6 conformance carries through the Round 7–12 source audit. The closing SYNTHETIC game ingested the qualified fixed-view `stats-1` upload beside separate `watch-1` family playback. The integrated suite covers attachment, qualification and scope. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [SYNTHETIC ingest output](console.txt) |
| OCR | **CONFORMS** | The Round 6 conformance carries through the Round 7–12 source audit. The closing run matched 48/48 SYNTHETIC anchors. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [SYNTHETIC summary](summary.json) |
| Shots | **DEVIATES** | S1a **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** on the calibrated opaque-jersey and no-prelude controls. S1b **CODE DEFECT, FIXED AND RE-PROVEN** on the stationary-ball attempt. S1c **CODE DEFECT, FIXED AND RE-PROVEN** on labeled overlap and duplicate-roster controls. S2 **PROVEN UNCLASSIFIABLE IN-LANE**, with the original three images and per-image assertions, fixture or seed, rendering target, expected and failed observations required under the **S2 Round 4 Shots replay record**, owned by the Lane 9 Round 4 task-record custodian. [R12-1 item closings](../round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence) · [R12-4 acceptance and S2 record gap](../round12-acceptance/README.md#s2-round-4-shots-replay-record) |
| Review | **DEVIATES** | V1 **EXTERNAL DEPENDENCY, DEPENDENCY NAMED**, with the BOSS ecosystem lane owning the connected authenticated Engage preview, scoped actors, authorized attached media and durable atomic state. The SYNTHETIC loopback confirmed revision 2, returned revision 2 for replay, rejected stale commands with `409/STALE_RUN`, and recreated at revision 1 and zero audit entries. V2 **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** on 6/6 current SYNTHETIC Chromium checks. Exact Round 4 screenshot reproduction **FAIL**, with historical screenshot slots 1, 2, 3, 4 and 5 each **CANNOT RUN** and their source artifacts assigned to the Lane 9 Round 4 task-record custodian. NETLIFY-CONNECT **PROVEN UNCLASSIFIABLE IN-LANE**, with the exact target, invocation, proxy and network context, complete failure, and proof of relationship to V1 due under **NETLIFY-CONNECT Round 7 incident record**, owned by the Lane 9 Round 7 task-record custodian. Historical host slots 1 and 2 each **CANNOT RUN** without identifiable hosts or endpoints, fixture game, authenticated actors and grants, exact invocation and failure transcript. [V1 interim proof and dependency](../round12-acceptance/README.md#review-v1-connected-host) · [Historical Review screenshot slots](../round12-acceptance/README.md#historical-round-4-review-screenshot-record) · [NETLIFY-CONNECT and host slots](../round12-acceptance/README.md#netlify-connect-round-7-incident-record) |
| Accuracy | **CONFORMS** | **CONFORMS-SYNTHETIC** confirms and supersedes R11 on the changed integrated line. The SYNTHETIC authored-book grading measured 16/16 each for attempt precision and recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooters, and exact certified rows and period totals. The one-session SYNTHETIC browser median changed from 51.328 s to 50.656 s. The SYNTHETIC manual result and its season aggregation are reported separately from the pilot gates. [Measured R12-5 gates](../round12-accuracy/README.md#measured-categories-and-pilot-gates) · [SYNTHETIC supersession verdict](../round12-accuracy/README.md#verdict) |
| E2E | **CONFORMS** | The closing SYNTHETIC integrated suite passed 38/38. The byte-identical basketball fixture was ingested and played in full before confirmed review. Draft and certified scores were 16–4 and 16–4. SYNTHETIC OCR was 48/48 and active browser review was 50.606 s. **EXPLAINED NON-REGRESSION**. [Integrated output](integrated-tests.txt) · [SYNTHETIC comparison](summary.json) · [SYNTHETIC action log](reviewer-action-log.json) |

## Carry-in accounting and remaining evidence

The final table accounts for (i) S2, (ii) NETLIFY-CONNECT, (iii) the historical Review checks, (iv) the carried S1a/S1b/S1c/V2 results, (v) the Review row and V1, and (vi) accuracy. The register below accounts for the other numbered carry-ins. The David-supplied build section contains the item-level verdicts for (viii) and (ix).

| Carry-in | Closing disposition and owner | Evidence |
| --- | --- | --- |
| (vii) Calvary readiness pack | **CLASSIFIED**. The amended intake, grading runbook, timed review and SYNTHETIC-VS-SYNTHETIC dry run are **PRESENT AND COMMITTED**. The pack index is **NOT FINAL** because it omits the four required pilot gate lines beside the parts. The authorized confirmation preserved the issued pack and dry run. R12-5 verified the scorer's table amendment word for word. David owns carrying the material and tester offer personally. | [R12-5 readiness confirmation](../round12-accuracy/readiness.md) |
| (viii) David-supplied carry-forward | [Scorekeeper Confirm, team setup, AI autonomy and optional fouls](#david-supplied-build) | [R12-3 record](../round12-build/README.md) |
| (ix) David-supplied manual entry | [Manual entry](#david-supplied-build), with the frozen Phase 1 decision carried in the David list | [R12-2 record](../round12-manual-entry/README.md) |
| (x) R6-4 gap dispositions | **CLASSIFIED, RESOLVED SYNTHETICALLY** for the motion-shutter observation, with an **EXTERNAL DEPENDENCY** on representative court motion, lighting changes and occlusion, owned by the Boss Stats pipeline owner for validation. **EXTERNAL DEPENDENCY** on the connected Review host, owned by the BOSS ecosystem lane under V1. **EXTERNAL DEPENDENCY** on the YouTube link. The Engage channel integration owner supplies authorized metadata and a connected-channel sample, the preview environment owner supplies outbound API, player and media access, and the Engage media adapter owner supplies authorized matching decoder bytes. | R6-4 recovered eight SYNTHETIC luminance observations during 31,000–31,700 ms and increased SYNTHETIC draft attempts from 15 to 16 with no supplied player or release observations. The recovered event remained pending with null team and player. The R6-4 loopback proved scoped review and game-keyed certification. Its historical YouTube evidence recorded `YOUTUBE_LOOKUP_UNAVAILABLE`, CONNECT HTTP 403, `playbackEstablished:false` and `STATS_MEDIA_UNAVAILABLE`. Its controlled decoder produced 15 SYNTHETIC events and 48 SYNTHETIC OCR anchors for the probe game. [R6-4 evidence](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md) |

## David-supplied build

| Product direction | Closing state | Evidence |
| --- | --- | --- |
| (a) Scorekeeper Confirm | **BUILT AND PROVEN SYNTHETICALLY** | The owning-team Game Center surface accepts `+1`, `+2` and `+3`, linked add and take-away corrections, and roster-number shooter confirmation. The preserved SYNTHETIC fixture proves MATCHED, VALUE CONFLICT, SHOOTER CONFLICT, SCOREKEEPER ONLY and AI ONLY. Round 12 verified the carried source and fixtures byte for byte. [R12-3 scorekeeper record](../round12-build/README.md#scorekeeper-confirm-and-team-setup) |
| (b) Team setup | **BUILT AND PROVEN SYNTHETICALLY** | The owning-team setup binds home and guest to the game and its roster revisions. The SYNTHETIC duplicate jersey `11` fixture resolves home to `cedars-11` and guest to `creek-11` by selecting the team from jersey color before number lookup. Ambiguous or missing evidence remains unattributed. [R12-3 setup record](../round12-build/README.md#scorekeeper-confirm-and-team-setup) |
| (c) AI autonomy and framing | **BUILT AND PROVEN SYNTHETICALLY** | The structured observation layer proves SYNTHETIC value, ruling and draft points at 6/6 each. Two-point, three-point, free-throw and indeterminate values are exercised alongside counted, waved-off and unresolved rulings. The referee-signal vocabulary covers counted and waved-off baskets plus optional foul reports. Raw-pixel recognition and direct display of the autonomy judgment in the inherited Review UI remain named specification remainders. R12-5 verified the scorer's table amendment in the intake. [R12-3 SYNTHETIC proof and remainders](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) · [R12-5 framing confirmation](../round12-accuracy/readiness.md) |
| (d) Optional fouls | **BUILT AND PROVEN SYNTHETICALLY** | The optional authenticated foul event is present and exercised with roster identity. The SYNTHETIC scoring browser scenario also completes with foul events omitted. Structured referee-report input includes jersey `00`. [R12-3 optional foul evidence](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) |
| (f) Manual entry | **BUILT AND PROVEN SYNTHETICALLY** | The game-keyed no-video contract stores jersey-resolved shooting stats and optional fouls with `MANUAL ENTRY` provenance. SYNTHETIC owning-team coach, administrator and listed parent-admin submissions each became official at 9–4. A player and an unlisted parent were denied `FORBIDDEN_ROLE` and the opposing coach was denied `FORBIDDEN_TEAM_SCOPE`. A linked administrator correction changed the SYNTHETIC result to 8–4 and SQLite restart preserved both revisions and actor roles. The SYNTHETIC season totaled 24–8 from AI-confirmed 16–4 and MANUAL ENTRY 8–4, with per-game sources retained on team and player totals. The video adapter also accepts the distinct scorekeeper-confirmed label. [SYNTHETIC contract and proof](../round12-manual-entry/README.md#synthetic-proof) · [SYNTHETIC browser and restart evidence](../round12-manual-entry/browser-proof.json) |

The verified presentation attachment now supports the source comparison for the carried Game Center preview. Shared colors, type and panel hierarchy match. R12-3 records the standalone preview's neutral border color and separate team score cards as deviations from the simulation's shared score header, sidebar and surrounding season context. [Presentation proof](../round12-build/README.md#presentation-and-agreement)

## David list

R12-4 reissued the finding statement verbatim.

> Zero criterion findings this handoff and zero historical findings to carry forward.

[R12-4 finding readback](../round12-acceptance/README.md#findings-for-david)

**CONTRACT CHANGE FLAGGED · Manual stat entry for games with no video.** The same David-supplied flag is recorded in R12-2 and R12-4. The affected Phase 1 clauses are game/source eligibility, timeline and provenance, and official output and season totals. The Round 11 governing charter gives the exact decision.

> David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

[R12-2 verbatim flag and frozen clauses](../round12-manual-entry/README.md#contract-change-flagged--round-11-disposition-carried-verbatim) · [R12-4 verbatim decision](../round12-acceptance/README.md#findings-for-david) · [Exact ruling in the governing charter](../round11-acceptance/manual-no-video-charter.md#decision-requested)

R12-3 records zero Phase 1 CONTRACT CHANGE flags. [R12-3 contract comparison](../round12-build/README.md#presentation-and-agreement)

### Record gaps and artifact asks

#### S2 Round 4 Shots replay record

> **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.

| Evidence received | Supported disposition | In-lane step after delivery |
| --- | --- | --- |
| A frozen-contract discrepancy is reproducible with the original valid assertion, fixture and rendering target | **CODE DEFECT** for the reproduced behavior | Replay the preserved case and record the exact contract clause and observed discrepancy. |
| The original assertion or fixture contradicts the frozen contract and sound architecture criteria | **ACCEPTANCE DEFECT** for the affected check | Compare the original assertion with its controlling clause and show the mismatch. Route any disputed criterion as a finding for David. |
| A valid check requires an identified owner-controlled surface or artifact with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the owning surface, responsible party and replay enabled by delivery. |
| The faithfully reconstructed historical check now passes | **HISTORICAL FAILURE, CURRENT PASS** with a root cause only if the original evidence supports one | Compare the current output with the original observations and preserve the historical outcome. |
| Evidence remains absent, incomplete, or insufficient to map the check to its original fixture or assertion | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |

[R12-4 owner, routing and decision table](../round12-acceptance/README.md#s2-round-4-shots-replay-record)

#### NETLIFY-CONNECT Round 7 incident record

> **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.

| Evidence received | Supported disposition | In-lane step after delivery |
| --- | --- | --- |
| The historical invocation used the wrong, stale or unrelated preview target or assumed a network context the check did not establish | **ACCEPTANCE DEFECT** for the historical reachability check | Establish the target and network assumptions against the recorded invocation and cite the evidence for the mismatch. |
| The intended target was blocked by an identified owner-controlled proxy, route or host access condition with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the access boundary, owner and replay recipe after owner-controlled access is provided. |
| The correct connected route reaches Boss Stats and reveals a reproducible frozen-contract divergence attributable to this build | **CODE DEFECT** for the demonstrated behavior | Replay the authorized fixture with the documented actor and compare the observed result with the exact frozen clause. |
| The target is reachable and the report supplies no evidence of a frozen-contract contradiction | **HISTORICAL FAILURE, CURRENT PASS** for the comparable reachability check where both runs can be identified. Root cause remains unassigned absent original evidence. | Compare target, timing, invocation and contexts. V1 contract behavior still needs its own authenticated replay. |
| Evidence remains absent, incomplete, or insufficient to associate the historical invocation with its target | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |

> The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts.

[R12-4 owner, routing and decision table](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)

#### Historical Round 4 Review screenshot record

> **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence.

[R12-4 owner, original per-slot states and decision table](../round12-acceptance/README.md#historical-round-4-review-screenshot-record)

#### V1 connected preview

> The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.

[R12-4 connected host evidence and owner](../round12-acceptance/README.md#review-v1-connected-host)

#### Labeled fixed-view footage

The Boss Stats pipeline owner owns validation. The raw-camera specification leaves the footage provider unassigned.

> the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.

> The fixed-view specification in the closed S1c record is an elevated, wide, fixed view holding all ten players in frame. Its independently labeled optical overlap and separated controls record players' paths, visible roster numbers before and after overlap, and the witnessed shooter at release. R9 supplies those SYNTHETIC controls, their independent labels, and a duplicate-roster ambiguity case for the closed S1c criterion.

The raw-camera specification remainder needs timestamped examples with independently labeled readable and obscured signals, scoring gestures, foul reports, rule variants and ambiguous restarts. [R9-1 optical fixture labels](../round9-autopsy/README.md#s1c-evidence-routes) · [R11-3 observation remainder](../round11-autonomy/README.md#referee-signal-observations) · [Framing amendment](../round11-autonomy/framing-amendment.md)

#### Calvary film

Owner: David.

> - Include the Engage organization, game, division, ruleset, home and away team
>   IDs, owning team, and current rosters for both teams. Include each player's
>   Engage ID, name, and exact jersey string. Preserve the difference between
>   `0` and `00`. Note duplicate numbers, mid-game jersey changes, and periods
>   or possessions when a jersey could not be identified.
> - Supply one continuous **fixed, elevated, wide** stats-feed recording for the
>   full game. Frame both baskets, court lines, and all ten players throughout
>   play. Keep the camera stationary without pan, tilt, zoom, or auto-tracking.
>   Keep the scoreboard, period, clock, and home/away scores readable. Record
>   tip-off through the final whistle, including overtime. Note every gap or
>   obscured sequence and include the full-game start and end offsets in the
>   original recording.
> - **Framing amendment (David-supplied product direction).**
>   > the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.
> - Preferred delivery is a playable MP4 (`video/mp4`). WebM (`video/webm`)
>   and QuickTime MOV (`video/quicktime`) are also accepted. For the YouTube
>   path, supply a completed `https://www.youtube.com/watch?v=VIDEO_ID` or
>   `https://youtu.be/VIDEO_ID` recording from the organization's connected
>   channel, along with authorized access to the same video bytes for analysis
>   and a playable link for review. The separate family watch stream has its
>   own source record.

[R11-5 amended game and film intake](../round11-accuracy/readiness-pack/intake-for-david.md#game-and-film)

#### Independent stat book

Owner: David.

R11-5 calls for an independent human book kept without sight of the draft. [R11-5 intake verification](../round11-accuracy/readiness.md#part-by-part-verification)

> - Send the human book and a timestamped transcription against the original
>   stats-feed recording. Reviewers may read the complete film to annotate
>   timecodes. Record absolute video time from the start of the file, period,
>   remaining clock if visible, team side, shot value (1, 2, or 3), outcome
>   (made or missed), and player or jersey number if independently identifiable
>   for **every** shot attempt, including free throws and misses. Identify the
>   matching roster entry where the jersey alone is ambiguous. Mark the
>   attempt team-only when the player's identity cannot be established.
> - Include cumulative home and away scores at the start and end of each
>   period, including overtime, and after every score change, with the video
>   offset, period, and remaining clock. Include both the points scored per
>   period and each side's official final total. If available, supply enough
>   clock/score observations to label each planned OCR sample time against the
>   film, including stoppages. Preserve blanks for unreadable observations.
> - Supply checked attempts, makes, and points by team and player, separating
>   free throws, twos, and threes. Subtotals must include clearly marked
>   team-only attempts and makes. Reconcile the ledger to the final score.
>   Send both the source book and the transcription so a discrepancy can be
>   traced to the original record.

[R11-5 exact independent book intake](../round11-accuracy/readiness-pack/intake-for-david.md#independent-human-stat-book)

#### Timed human review

Owner: David.

> - Arrange for a human scorekeeper authorized for the owning team to review
>   the original draft against the full fixed-view recording. Complete the
>   independent stat book before the reviewer opens the draft. Keep the book
>   available for grading after certification.
> - Start the active timer when the reviewer begins watching the segment or
>   working in the review queue. Pause for breaks, setup, and interruptions.
>   Record the start and stop of each active interval and the total in
>   milliseconds. Include film watching, confirming, correcting, adding,
>   excluding, checking segment coverage, and reconciling the certified score.
> - Keep the reviewer action audit, the official box score, and the review
>   timer log under the same game ID. Report any stretch of the recording the
>   reviewer cannot inspect.

The pilot gate is median active review time of five minutes or less. [R11-5 timed review intake](../round11-accuracy/readiness-pack/intake-for-david.md#timed-human-review) · [Grading runbook](../round11-accuracy/readiness-pack/grading-runbook.md#3-review-and-export)

## Real accuracy gate

**0/7 real checks.** Real accuracy proof waits on David's Calvary film, an independent human stat book, and a timed human review of that game. All three remain outstanding. Every Round 12 handoff proceeded without those inputs. The Round 12 measurements apply to the SYNTHETIC fixture and browser workflow. [R12-5 real-evidence gate](../round12-accuracy/README.md)

## Reproduction

Use a clean pipeline worktree at `0abf3ef62f64b06db093157f03bf31b8fd472b80`, a clean harness worktree at `aee5b772bdb780616edf9667f46665ae9377a134` and a clean renderer worktree at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. Set `PLAYWRIGHT_MODULE` to the installed Playwright ESM entry point, `CHROMIUM_PATH` to the Chromium executable, and use a fresh scratch output directory.

~~~bash
mkdir "$output"
BOSS_RUN_ID=r12-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && shopt -s globstar nullglob && node --test engage/video-stats/**/*.test.mjs)
~~~

[Executed console and commands](console.txt) · [Integrated test results](integrated-tests.txt) · [Source audit](source-audit.txt) · [Evidence artifact hashes](sha256.txt)
