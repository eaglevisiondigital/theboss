# R12-4 Boss Stats acceptance and evidence routing

Boss Stats is a basketball development preview and a planned Boss Engage add-on. David-supplied product direction gives the add-on its own release schedule and keeps the Engage launch independent.

## Integrated acceptance line

R12-4 ran on `d54179e755c4061c9a0688a500df18c2c4cec43d` in `codex/engage-ai-stats-r12-acceptance` before committing the results. The pipeline combines the Round 11 integrated ancestor `3c010bee7c2d8ea418ab2c64a6dabab9ef4fe3bc` with the verified Round 12 establishment and both build branches. The [checkout record](checkout.txt) records the matching remote refs, exact source comparisons and test head.

The canonical SYNTHETIC game was regenerated using the Round 5 harness `aee5b772bdb780616edf9667f46665ae9377a134` and the Round 2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The acceptance reference is the Round 5 fixture author's SYNTHETIC stat book, fixed at SHA-256 `afc56bac701c61c109025072b34ff7e2cd76866835b00ae64691e80898f258f6`. That reference is independent of this run's reviewer output. The SYNTHETIC clip was 79,057 bytes with SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`, matching the round lineage byte for byte. [Media generation](records/material.txt) · [Hash check](records/input-hash.txt) · [SYNTHETIC grading](records/canonical.txt)

## SYNTHETIC pipeline acceptance

The integration and closing runs each use the established Round 9 and Round 11 pipeline test selection. The current-build controls have their own fixture and browser records. [Round 9 closing baseline](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/README.md#final-conformance) · [Round 11 acceptance baseline](../round11-acceptance/README.md#acceptance-results)

| SYNTHETIC measure | Round 9 baseline | Round 11 baseline | Round 12 observed | Evidence |
| --- | ---: | ---: | ---: | --- |
| Shots component | 9/9 | 9/9 | 9/9 | [Component output](records/shots.txt) |
| Review component | 9/9 | 9/9 | 9/9 | [Component output](records/review.txt) |
| Integration suite | 38/38 | 38/38 | 38/38 | [First full run](records/integration.txt) |
| Closing suite | 38/38 | 38/38 | 38/38 | [Second full run](records/closing.txt) |
| OCR anchor matches | 48/48 | 48/48 | 48/48 | [Canonical grading output](records/canonical.txt) |
| Shot-attempt precision and recall | 16/16 each | 16/16 each | 16/16 each | [Canonical grading output](records/canonical.txt) |
| Makes precision and recall | 12/12 each | 12/12 each | 12/12 each | [Canonical grading output](records/canonical.txt) |
| Identifiable matched shooter attribution | 8/8 | 8/8 | 8/8 | [Canonical grading output](records/canonical.txt) |

All eight SYNTHETIC acceptance measures matched both baselines. Each component and suite command exited 0.

The SYNTHETIC grader reported exact agreement after review. [Executed reviewer and grader commands](records/canonical.txt)

~~~text
{"evidence":"SYNTHETIC","book":"Round 5 fixture author","attempts":{"matched":16,"draftCount":16,"humanCount":16,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"makes":{"matched":12,"draftCount":12,"humanCount":12,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"ocr":{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"attribution":{"identifiableMatched":8,"correct":8,"accuracy":1},"exactAfterReview":{"exact":true,"differences":[]}}
~~~

### Carried item closings

| Item | Closing form | Round 12 SYNTHETIC evidence |
| --- | --- | --- |
| S1a | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | Corrected opaque-jersey fixture attributes with calibration and abstains with the no-prelude control. [Current output](records/jersey.txt) |
| S1b | **CODE DEFECT, FIXED AND RE-PROVEN** | The stationary-ball attempt remains detected at SYNTHETIC 5,000 ms and the footage-only attribution remains null. [Current optical controls](records/s1b.txt) |
| S1c | **CODE DEFECT, FIXED AND RE-PROVEN** | Both SYNTHETIC jersey tracks keep their identity through overlap and the duplicate-roster case abstains. [Current labeled overlap and duplicate-roster controls](records/s1c.txt) |
| V2 | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | 6/6 SYNTHETIC current contract-bound Chromium cases passed. [Current Chromium output](records/review-browser.txt) |

The SYNTHETIC Shots Chromium acceptance passed 3/3, covering separated qualified sources, unique tracked identity and ambiguous-jersey abstention. See the named artifacts and observed per-check results in the [current-browser output](records/shots-browser.txt).

## David-supplied build proofs

These are separate SYNTHETIC fixture counts for David-supplied product direction.

- **R12-2, Manual entry.** The named SYNTHETIC no-video fixture produced three of three authorized submissions by coach, administrator and a parent listed as administrator. Its SYNTHETIC proof records seventeen rejection paths, including `FORBIDDEN_ROLE` for a player and an unlisted parent and `FORBIDDEN_TEAM_SCOPE` for the opposing coach. The SYNTHETIC correction links `manual-2` to `manual-1` and changes the active game from 9–4 to 8–4. The SYNTHETIC aggregate is 24–8, composed of AI-confirmed 16–4 and MANUAL ENTRY 8–4. The separate SYNTHETIC Chromium proof exercises two viewports, four denied requests and durable history after a process restart. [R12-2 fixture provenance and command output](../round12-manual-entry/README.md#synthetic-proof) · [SYNTHETIC service proof](../round12-manual-entry/proof.json) · [SYNTHETIC browser and restart proof](../round12-manual-entry/browser-proof.json)

- **R12-3, Scorekeeper Confirm and team setup.** The carried SYNTHETIC proof records nine timestamped events and nine labels, five of five reconciliation states, two of two duplicate-number identifications, and four unattributed cases. In the deliberately conflicting label grade, two of three shot values and two of three shooter identities matched. The SYNTHETIC optional-foul-absent browser run recorded eight events and eight labels. R12-3 verified the underlying source and fixture bytes match the Round 11 proof. [R12-3 carried evidence](../round12-build/README.md#scorekeeper-confirm-and-team-setup) · [SYNTHETIC proof](../round11-scorekeeper/proof.json) · [SYNTHETIC browser output](../round11-scorekeeper/browser.txt)
- **R12-3, AI autonomy and optional fouls.** The carried SYNTHETIC structured-observation outputs show six of six shot values, six of six basket rulings, and six of six draft-point consequences. The SYNTHETIC interface check passes six actual autonomy events through scorekeeper reconciliation. Its counted three-pointer matched, the waved-off make remained AI ONLY at zero draft points, and the tap retained `scorekeeper-confirmed` provenance. The optional foul event and structured referee report are present and exercised. [R12-3 carried evidence](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) · [SYNTHETIC autonomy proof](../round11-autonomy/proof.json) · [SYNTHETIC interoperability output](../round11-acceptance/interop.txt)

## Out-of-lane evidence requests

The classification objective is a **ROUND FAILURE**. S2 and NETLIFY-CONNECT retain their R12-1 closing forms. This handoff routes the documented gaps through the David list. No new in-lane classification attempt ran for either item. The SYNTHETIC current-build checks above establish independent acceptance behavior. [R12-1 closing and working map](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#r12-1-closing-and-working-map)

### S2 Round 4 Shots replay record

**RECORD GAP · S2 Round 4 Shots replay record.** The Lane 9 Round 4 task-record custodian owns the request.

> S2. Reproduce the original R4 Shots screenshots. The R4 summary reports two of three failed. Individual criteria are unavailable.

> **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.

[R12-1 definition, closing and exact missing evidence](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#s2-routes-and-decision-evidence)

| Evidence received | Supported disposition | In-lane step after delivery |
| --- | --- | --- |
| A frozen-contract discrepancy is reproducible with the original valid assertion, fixture and rendering target | **CODE DEFECT** for the reproduced behavior | Replay the preserved case and record the exact contract clause and observed discrepancy. |
| The original assertion or fixture contradicts the frozen contract and sound architecture criteria | **ACCEPTANCE DEFECT** for the affected check | Compare the original assertion with its controlling clause and show the mismatch. Route any disputed criterion as a finding for David. |
| A valid check requires an identified owner-controlled surface or artifact with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the owning surface, responsible party and replay enabled by delivery. |
| The faithfully reconstructed historical check now passes | **HISTORICAL FAILURE, CURRENT PASS** with a root cause only if the original evidence supports one | Compare the current output with the original observations and preserve the historical outcome. |
| Evidence remains absent, incomplete, or insufficient to map the check to its original fixture or assertion | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |

The request routes out of Lane 9 via the R12-6 David list. The receiving round records any reclassification in an R12-1-lineage addendum quoting the newly received evidence. The current closing form holds pending that evidence. The other Lane 9 work proceeds independently. [R10-2 replay procedure](https://github.com/eaglevisiondigital/theboss/blob/ec17fb944beedd20ed399d8718e03ee01ba6561f/engage/video-stats/round10-s2/README.md#check-enabled-by-delivery)

### NETLIFY-CONNECT Round 7 incident record

**RECORD GAP · NETLIFY-CONNECT Round 7 incident record.** The Lane 9 Round 7 task-record custodian owns the request.

> The definition remains the reported Round 7 development-preview reachability incident. R8-4 calls it “A separate historical reachability evidence line.” R9-1 places it “outside the product inventory.” The archived CONNECT transcripts concern the R6 YouTube path.

> **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.

[R12-1 definition, closing and exact missing evidence](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#netlify-connect-routes-and-decision-evidence) · [R11-4 defined incident](../round11-acceptance/README.md#netlify-connect)

| Evidence received | Supported disposition | In-lane step after delivery |
| --- | --- | --- |
| The historical invocation used the wrong, stale or unrelated preview target or assumed a network context the check did not establish | **ACCEPTANCE DEFECT** for the historical reachability check | Establish the target and network assumptions against the recorded invocation and cite the evidence for the mismatch. |
| The intended target was blocked by an identified owner-controlled proxy, route or host access condition with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the access boundary, owner and replay recipe after owner-controlled access is provided. |
| The correct connected route reaches Boss Stats and reveals a reproducible frozen-contract divergence attributable to this build | **CODE DEFECT** for the demonstrated behavior | Replay the authorized fixture with the documented actor and compare the observed result with the exact frozen clause. |
| The target is reachable and the report supplies no evidence of a frozen-contract contradiction | **HISTORICAL FAILURE, CURRENT PASS** for the comparable reachability check where both runs can be identified. Root cause remains unassigned absent original evidence. | Compare target, timing, invocation and contexts. V1 contract behavior still needs its own authenticated replay. |
| Evidence remains absent, incomplete, or insufficient to associate the historical invocation with its target | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |

The request routes out of Lane 9 via the R12-6 David list. The receiving round records any reclassification in an R12-1-lineage addendum quoting the newly received evidence. The current closing form holds pending that evidence. The other Lane 9 work proceeds independently. [R10-3 historical ledger](https://github.com/eaglevisiondigital/theboss/blob/17263bafa0c983d9fdaadf9df953d435529d83b9/engage/video-stats/round10-netlify/README.md#netlify-connect)

The separate historical Review host slots 1 and 2 each remain **CANNOT RUN**. [R12-1 David list](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#david-list-as-issued)

> The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts.

### Historical Round 4 Review screenshot record

**RECORD GAP · Historical Round 4 Review screenshot record.** The Lane 9 Round 4 task-record custodian owns the request. Exact Round 4 screenshot reproduction remains **FAIL** and the original checks remain **NOT RUN**. R12-1 records the historical four failures among five checks with original slot mapping unavailable.

> **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence.

[R12-1 exact per-slot evidence and missing artifact](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence) · [R11-4 per-slot readback](../round11-acceptance/README.md#historical-round-4-review-checks)

| Original screenshot check | Closing state | Required evidence |
| --- | --- | --- |
| Round 4 Review slot 1 | **CANNOT RUN** | Original slot 1 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
| Round 4 Review slot 2 | **CANNOT RUN** | Original slot 2 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
| Round 4 Review slot 3 | **CANNOT RUN** | Original slot 3 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
| Round 4 Review slot 4 | **CANNOT RUN** | Original slot 4 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
| Round 4 Review slot 5 | **CANNOT RUN** | Original slot 5 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |

| Evidence received | Supported disposition | In-lane step after delivery |
| --- | --- | --- |
| Full case materials or faithful executable export, with faithfully reproduced match to the assertion | Historical slot replay **PASS** | Run and record that original comparison individually, retaining its historical state and any verified historical failure mapping. |
| Full case materials show a reproducible mismatch with a valid, controlling requirement | Historical slot replay **FAIL**, with **CODE DEFECT** if demonstrated in the implementation | Replay the original scope and cite the frozen clause and observed mismatch. |
| Original screenshot or recorded criterion conflicts with the frozen requirement | **ACCEPTANCE DEFECT** if the original criterion is shown unsound | Document the criterion contradiction and forward any disputed reading to David for ruling. |
| Original materials identify a missing owner-controlled host, state, or artifact | **EXTERNAL DEPENDENCY, DEPENDENCY NAMED** for the affected slot | Document the exact input, owner, and the replay it enables. |
| Only individual slot bundles arrive | Replay any fully documented slots and keep **CANNOT RUN** on the remaining slots | Record exactly which assertions and fixtures arrived and the missing fields for each other slot. |
| No executable historical inputs arrive | Exact reproduction **FAIL**, original checks **NOT RUN** | Carry the current named external dependency. |

The request routes out of Lane 9 via the R12-6 David list. Newly arrived evidence and dispositions belong to the receiving round's committed addendum. The record gap remains open while replay inputs are absent. Current V2 acceptance is tracked by its own executable evidence.

## Review V1 connected host

**EXTERNAL DEPENDENCY, DEPENDENCY NAMED.** The controlling owner and delivery terms carry from Round 11. [R12-1 V1 readback](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#round-11-refreshed-acceptance-review-dependency-and-current-controls) · [R11-4 owning dependency](../round11-acceptance/README.md#review-v1-connected-host)

> The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.

The Round 12 SYNTHETIC loopback run refreshes the tested build head. Its quoted output reproduces the Round 11 behavior, including the process-local restart boundary. The connected response, authorization and durability evidence remains outstanding under the same owner. [Round 12 command and output](records/host-local.txt) · [Round 11 output](../round11-acceptance/host-local.txt)

~~~text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
Exit 0
~~~

## Findings for David

R12-1 identified no criterion contradiction or prior criterion finding that remains in force. R12-4 found no new criterion contradiction in its current-build checks. The historical issued statement is reproduced verbatim. [R12-1 issued David list](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#david-list-as-issued) · [R11-4 original statement](../round11-acceptance/README.md#findings-for-david)

> Zero criterion findings this handoff and zero historical findings to carry forward.

**CONTRACT CHANGE FLAGGED · Manual stat entry for games with no video.** David-supplied product direction. The frozen clauses are the Phase 1 game and source boundary, timeline and provenance boundary, and official output and season totals boundary. The exact ruling carries verbatim from the governing charter. [R12-1 verbatim disposition](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#david-supplied-manual-entry-disposition-as-issued) · [Frozen clauses and changes needed](../round11-acceptance/manual-no-video-charter.md#frozen-clauses-and-changes-needed)

> David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

[Decision requested in Round 11](../round11-acceptance/manual-no-video-charter.md#decision-requested)

Real accuracy remains at **0/7 real checks** pending David’s fixed-feed Calvary film, independent human stat book and timed human review. The reported acceptance results apply to SYNTHETIC material.
