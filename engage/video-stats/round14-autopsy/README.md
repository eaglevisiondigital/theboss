# Boss Stats Round 14 · R14-1 establishment

Boss Stats is a basketball development preview and a planned Boss Engage add-on. It ships on its own schedule, independently of the Engage launch.

## Checkout and document receipt

The checkout originated at `/workspace/theboss`. I verified the five Round 13 heads against GitHub before using them and created the isolated R14-1 worktree from the verified Round 13 closing head `88d8664859a4a8767e8d17138afc3da81f3fa9c8`.

~~~text
$ git remote get-url origin
https://github.com/eaglevisiondigital/theboss.git

$ git ls-remote origin 'refs/heads/codex/engage-ai-stats-r13-*'
35b7849a83f381bfb3419f46cc5ff688c3573549	refs/heads/codex/engage-ai-stats-r13-autopsy
27af7141c5b516696818cafa5fb319b0c48ad8b5	refs/heads/codex/engage-ai-stats-r13-build-verify
c9876bdbee3be68419c285f8c959fcdf45611c47	refs/heads/codex/engage-ai-stats-r13-calvary
74fafcf828382abc8b048b46cb4ccf844561f684	refs/heads/codex/engage-ai-stats-r13-consolidation
88d8664859a4a8767e8d17138afc3da81f3fa9c8	refs/heads/codex/engage-ai-stats-r13-e2e

$ git worktree add -b codex/engage-ai-stats-r14-autopsy /workspace/work/r14-autopsy 88d8664859a4a8767e8d17138afc3da81f3fa9c8
Preparing worktree (new branch 'codex/engage-ai-stats-r14-autopsy')
HEAD is now at 88d8664 Record Boss Stats Round 13 closing consolidation [skip ci] [skip netlify]
~~~

~~~text
$ sha256sum /workspace/attachments/22595481-200d-4e67-a9f5-d42d099555fa/BOSS_Basketball_Simulation.html
016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17  /workspace/attachments/22595481-200d-4e67-a9f5-d42d099555fa/BOSS_Basketball_Simulation.html
$ wc -c /workspace/attachments/22595481-200d-4e67-a9f5-d42d099555fa/BOSS_Basketball_Simulation.html
73849 /workspace/attachments/22595481-200d-4e67-a9f5-d42d099555fa/BOSS_Basketball_Simulation.html
~~~

## Round 13 sources

Each committed README was read at the verified branch SHA. The five blob IDs also match those in the R13-5 integrated tree. Source quotations preserve the Markdown as issued. Follow relative links in a quotation from its cited original.

| Handoff | Verified head | Committed record blob |
| --- | --- | --- |
| R13-1 | `35b7849a83f381bfb3419f46cc5ff688c3573549` | [2d6c47a60bc49fac2585d531cd8b984a46159c87](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md) |
| R13-2 | `74fafcf828382abc8b048b46cb4ccf844561f684` | [6e27042080ee7a24b85ea30f9af2ac12789c73c1](https://github.com/eaglevisiondigital/theboss/blob/74fafcf828382abc8b048b46cb4ccf844561f684/engage/video-stats/round13-consolidation/README.md) |
| R13-3 | `27af7141c5b516696818cafa5fb319b0c48ad8b5` | [5e59ba50949f3f4e054aabd8ff9abe37a986a091](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md) |
| R13-4 | `c9876bdbee3be68419c285f8c959fcdf45611c47` | [9948e0e56aa9f192e19e9c48c41c95e9e16d0bf3](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md) |
| R13-5 | `88d8664859a4a8767e8d17138afc3da81f3fa9c8` | [0e4ee2de9fdab19f9c15f3e7a05b64ee19fbf817](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md) |

**ABSENT** from direct readback: standalone Round 13 task `6b0db9f3-3d8c-83e9-a9ea-7c2989d2003c`. The five committed records carry the final table, owned remainders, build states, package entry and trigger, eleven-run comparison, issued David list and verdict quoted below. Any additional task-only copy or acknowledgement remains unavailable.

~~~text
$ curl --max-time 12 --silent --show-error --output /dev/null --write-out 'HTTP %{http_code}\n' 'https://chatgpt.com/codex/tasks/6b0db9f3-3d8c-83e9-a9ea-7c2989d2003c'
HTTP 403
~~~

## Round 13 final conformance

### Final table as issued

[R13-5 final conformance](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L109-L119)

> | Component | Closing state | Evidence or bounded remainder |
> | --- | --- | --- |
> | Ingest | **CONFORMS** | Fresh SYNTHETIC attachment, ingest and post-game selection 10/10. The qualified fixed-view `stats-1` upload is attached alongside separate `watch-1` family playback. [Component output](../round13-consolidation/component-tests.txt) · [Game-source output](../round13-consolidation/console.txt) |
> | OCR | **CONFORMS** | Fresh SYNTHETIC component selection 2/2 with 48/48 canonical fixed-view anchors matched. [Component output](../round13-consolidation/component-tests.txt) · [Canonical output](../round13-consolidation/summary.json) |
> | Shots | **DEVIATES** | Fresh SYNTHETIC Shots selection 9/9, 16/16 shot-attempt precision and recall and 8/8 identifiable matched shooters. S1a, S1b and S1c retain their corrected and re-proven closing states. The entire Shots remainder is the **S2 Round 4 Shots replay record**, **PROVEN UNCLASSIFIABLE IN-LANE**, a named **RECORD GAP** owned by the Lane 9 Round 4 task-record custodian, or David where the artifact is David-side. The input is the three original Shots screenshot files and per-image replay record with assertions, expected and observed behavior, fixture or seed, rendering target and failed observations, or a faithful export preserving those fields and the images. It would identify and permit controlled replay of the individual historical checks and support the disposition dictated by the preserved evidence. [Current results](../round13-consolidation/component-tests.txt) · [R12-4 issued S2 request](../round12-acceptance/README.md#s2-round-4-shots-replay-record) |
> | Review | **DEVIATES** | Fresh SYNTHETIC Review selection 9/9 and completed canonical certified review. V2 retains its corrected and re-proven closing state. The Review remainder consists of V1 connected Engage preview, the historical Round 4 Review screenshots and the NETLIFY-CONNECT record, with the exact bounds and owners stated below. [Verbatim Review remainder](#closed-classifications-and-bounded-remaining-evidence) [Current results](../round13-consolidation/component-tests.txt) · [V2 proof](../round12-acceptance/records/review-browser.txt) |
> | Accuracy · SYNTHETIC | **CONFORMS-SYNTHETIC** | 16/16 precision, 16/16 recall for attempts, 8/8 identifiable matched shooters, 0 differing certified rows, exact period totals and 51.060 s for the single active-review sample. [Round 13 grader](accuracy-output.txt) · [R13-1 accuracy establishment](../round13-autopsy/README.md#synthetic-accuracy-verdict-and-readiness-as-issued) |
> | Accuracy · REAL | **0/7 real checks, UNPROVEN** | The real test has never run. The film and independent stat book have yet to arrive. David provides the timed human review. [Calvary package](#calvary-acceptance-package) |
> | E2E · SYNTHETIC | **CONFORMS** | 38/38 integrated, draft 16–4, certified 16–4, OCR 48/48 and 51.060 s active review. [Suite](integrated-tests.txt) · [Canonical run](console.txt) |
>
> The component rows quote R13-2. The suite and accuracy measurements in the last three rows are from the closing run above.

### David-supplied build states as issued

[R13-3 per-item closing states](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#L142-L149)

> | David-supplied item | Round 12 state | R13-3 closing state and evidence |
> | --- | --- | --- |
> | Scorekeeper Confirm | BUILT AND PROVEN SYNTHETICALLY, with reverse transitions and complete-game proof absent | **BUILT AND PROVEN SYNTHETICALLY**. Complete authenticated 24-second game, both sides `+1/+2/+3`, 12/12 journal-label correspondence, both dispute types and AI-first confirmation. Authorized owning-scorekeeper Review records confirmation and correction of model events and certifies 8–6. [Output](scorekeeper-output.json) |
> | Team setup | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. Both declared colors and rosters resolve the same `11` to distinct players; all four ambiguous/unreadable controls abstain as specified. [Output](scorekeeper-output.json) |
> | AI autonomy and framing | BUILT AND PROVEN SYNTHETICALLY at the structured-observation layer | **BUILT AND PROVEN SYNTHETICALLY** at the structured-observation layer, with 6/6 each for value, judgment and points. Raw-pixel recognition remains **SPECIFIED**. Direct human-readable judgment rendering in the inherited Review screen retains its documented integration remainder. Verified framing text is ready for R13-4. [Output](autonomy-output.json) · [Framing readback](source-checks.txt) |
> | Fouls scoped optional | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. Optional signal `00` emitted in its established exercise. The proof reports `foulOmissionPreservesShotResults` and the full Game Center fixture ran without a foul. Fouls have zero gates. [Autonomy output](autonomy-output.json) · [Game output](scorekeeper-output.json) |
> | Manual entry | BUILT AND PROVEN SYNTHETICALLY, with same-organization opposing administrator and scorekeeper-confirmed aggregate composition absent | **BUILT AND PROVEN SYNTHETICALLY**. Three authorized submissions produced 9–4, the linked correction produced 8–4, all specified denials returned their exact codes, and the three-game 28–9 aggregate retained all three provenance labels at game, team, and player levels. [Output](manual-season-output.json) · [Restart history](manual-browser-output.json) |
> | Manual-entry frozen-clause disposition | CONTRACT CHANGE FLAGGED | **CONTRACT CHANGE FLAGGED**. Source eligibility, timeline and provenance, and official output/season totals decision carried verbatim above. [Governing decision](../round11-acceptance/manual-no-video-charter.md#decision-requested) |

The standalone R13-3 table carries **BUILT AND PROVEN SYNTHETICALLY**, **SPECIFIED** for raw-pixel autonomy and **CONTRACT CHANGE FLAGGED** for the layered manual-entry disposition. R13 issued no **IMPLEMENTATION INCOMPLETE** row in the table. The named inherited Review integration remainder within item (c) is below.

[R13-3 SYNTHETIC manual-entry provenance through aggregation](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#L101-L110)

> The canonical certified game was read from Round 12's exact committed result for `r2-full-synthetic-game`, with canonical media SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd` and certified result SHA-256 `48a320db7cf0acdb4a6fb03b9845114b3bda6cc148dff7efd65bfd33a4e3a367`. The two required games yielded 24–8. The separate three-game run used the same two results plus the repository's distinct `demo-game`, freshly reviewed and certified by owning actor `demo-scorekeeper` through the standard Phase 1 service. The trusted caller used that actual certification's `scorekeeper-confirmed` provenance. The per-game IDs and actor audit identify its source independently of the additive Game Center tap labels. An attempt to supply two official revisions for the same game returned `MULTIPLE_OFFICIAL_RESULTS_FOR_GAME`. [SYNTHETIC aggregate and audited inputs](manual-season-output.json) · [Canonical confirmed record](../round12-e2e/confirmed-box-score.json)
>
> | SYNTHETIC game | Provenance | Game points, home–away | Away player `a1` contribution |
> | --- | --- | ---: | ---: |
> | `r2-full-synthetic-game` | `AI-confirmed` | 16–4 | 4 |
> | `demo-game` | `scorekeeper-confirmed` | 4–1 | 1 |
> | `synthetic-no-video-coach` | `MANUAL ENTRY` | 8–4 | 4 |
> | Three-game total | Three per-game sources retained | 28–9 | 9 |

[R13-3 frozen-clause disposition and exact ruling ask](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#L130-L138)

> The Phase 1 decision remains with David. The manual record family and proof stay layered. No additional clause was flagged. The controlling R12-2 record carries the exact clauses and ruling request below. [R12-2 verbatim disposition](../round12-manual-entry/README.md#contract-change-flagged--round-11-disposition-carried-verbatim) · [Round 11 decision request](../round11-acceptance/manual-no-video-charter.md#decision-requested) · [Frozen source check](source-checks.txt)
>
> > | Contract | Current clause and proposed change |
> > | --- | --- |
> > | Game and source | Phase 1 requires a qualified fixed-view stats source and a watch source. The video Review run derives the owning team from that stats source. Add a distinct manual-no-video game stats path whose owner comes from the trusted Engage game binding and whose eligibility is checked server-side for that specific game. A game with existing video remains outside this path, including when its video is inaccessible or its stats feed is unqualified. [Frozen game and roster validator](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L16-L56) · [Frozen Review run creation](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L53-L76) |
> > | Timeline and provenance | The v1 event requires a source ID, media time within the source segment and a model or reviewer origin. Even a manual scoreboard anchor is media-bound. Add a separate game-keyed human-entry record and correction contract with explicit manual-no-video provenance, actor, time of entry, team, roster identity where applicable and revision. Use actual game timing when supplied and leave unavailable timing absent. The record carries no invented footage, media timestamp, OCR anchor or clip. [Frozen event, anchor and review-command validators](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L100) · [Frozen Review add path](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L140-L168) |
> > | Official output and season totals | The v1 official box score comes from confirmed events and a coverage-reviewed, exact-score video certification. Add a game-keyed official manual result with the same roster and team-total integrity, explicit manual-no-video provenance, and auditable correction revisions. Season aggregation needs one active official result per game. Count eligible official manual results once and define replacement when video later becomes available so the season never counts both versions. Preserve video review, human certification, qualified-source and clip rules on the video path. [Frozen certification](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L129-L139) · [Frozen official snapshot and revision](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L171-L189) · [Frozen score reduction and output](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/box-score.mjs#L23-L55) |
> >
> > David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

### CONSOLIDATED requirement lines as issued

[R13-5 closing verdict](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L369-L373)

> **CONSOLIDATED.** R13-2 closed each component with its measured evidence and bounded the Shots and Review remainders by input and owner. R13-3 closed every David-supplied item on quoted evidence and retained the specified autonomy, presentation and contract boundaries. R13-4 committed the ready-to-execute package and passed its dry self-check. The final table places every item in a closing form, with zero unclassified items. R13-5 completed and recorded the closing verification at `6a1e1acecfae6f6bf6a6f81a48f40da40b1dc201`. [Component statement](#component-consolidation-statement) · [Build states](#david-supplied-build) · [Package](#calvary-acceptance-package) · [Closing verification](#closing-synthetic-verification)
>
> The classification record stands in its closed form. **S2** and **NETLIFY-CONNECT** are **PROVEN UNCLASSIFIABLE IN-LANE**, carried as named **RECORD GAPs** with their out-of-lane evidence requests outstanding. The Lane 9 Round 4 task-record custodian owns S2 and the Lane 9 Round 7 task-record custodian owns NETLIFY-CONNECT. David owns the artifact where it is held on his side. No further in-lane classification attempt is chartered. [R13-1 establishment](../round13-autopsy/README.md) · [Exact evidence requests](#david-list)
>
> **REAL accuracy stands at 0/7, UNPROVEN.** The real test has never run. The named external input is Calvary Christian's qualifying basketball film and independent human stat book for the same game, owned by David and Calvary. David also provides a timed human review. The acceptance run executes on these inputs using the committed package above. Every other Round 13 disposition stands closed at the state and evidence recorded above.

## Record gaps and requests as issued

[R13-5 closed classifications and recorded request state](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L131-L140)

> | Item | Closing form and owner | Exact request |
> | --- | --- | --- |
> | S2 | **PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP**. Request issued and routed through the David list and remains outstanding, owned by the Lane 9 Round 4 task-record custodian, or David where the artifact is David-side. | [Issued request and decision table](#s2-round-4-shots-replay-record) |
> | NETLIFY-CONNECT | **PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP**. Request issued and routed through the David list and remains outstanding, owned by the Lane 9 Round 7 task-record custodian, or David where the artifact is David-side. | [Issued request and decision table](#netlify-connect-round-7-incident-record) |
> | Historical Round 4 Review checks | **DEPENDENCY NAMED**. Exact screenshot reproduction **FAIL**, original checks **NOT RUN**. The Lane 9 Round 4 task-record custodian owns the original five screenshots and supporting case material. | [Issued artifact ask](#historical-round-4-review-screenshot-record) |
> | V1 | **EXTERNAL DEPENDENCY, DEPENDENCY NAMED**. The BOSS ecosystem lane owns the connected authenticated Engage development-preview host and scoped fixture. | [Issued dependency](#v1-connected-preview) |
>
> The quoted Shots remainder above and Review remainder below retain the exact bounds R13-2 established. External acknowledgement or direct delivery of the two requests remains **NOT STATED**. [R13-1 request states](../round13-autopsy/README.md#current-state-of-the-two-lead-requests)

The following are the issued R12-4 request texts as quoted by R13-1, including the disposition for each kind of evidence and the historical Review host slots carried under NETLIFY-CONNECT.

[R13-1 issued requests and decision tables](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md#L152-L198)

> ## Out-of-lane evidence requests
>
> The classification objective is a **ROUND FAILURE**. S2 and NETLIFY-CONNECT retain their R12-1 closing forms. This handoff routes the documented gaps through the David list. No new in-lane classification attempt ran for either item. The SYNTHETIC current-build checks above establish independent acceptance behavior. [R12-1 closing and working map](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#r12-1-closing-and-working-map)
>
> ### S2 Round 4 Shots replay record
>
> **RECORD GAP · S2 Round 4 Shots replay record.** The Lane 9 Round 4 task-record custodian owns the request.
>
> > S2. Reproduce the original R4 Shots screenshots. The R4 summary reports two of three failed. Individual criteria are unavailable.
>
> > **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.
>
> [R12-1 definition, closing and exact missing evidence](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#s2-routes-and-decision-evidence)
>
> | Evidence received | Supported disposition | In-lane step after delivery |
> | --- | --- | --- |
> | A frozen-contract discrepancy is reproducible with the original valid assertion, fixture and rendering target | **CODE DEFECT** for the reproduced behavior | Replay the preserved case and record the exact contract clause and observed discrepancy. |
> | The original assertion or fixture contradicts the frozen contract and sound architecture criteria | **ACCEPTANCE DEFECT** for the affected check | Compare the original assertion with its controlling clause and show the mismatch. Route any disputed criterion as a finding for David. |
> | A valid check requires an identified owner-controlled surface or artifact with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the owning surface, responsible party and replay enabled by delivery. |
> | The faithfully reconstructed historical check now passes | **HISTORICAL FAILURE, CURRENT PASS** with a root cause only if the original evidence supports one | Compare the current output with the original observations and preserve the historical outcome. |
> | Evidence remains absent, incomplete, or insufficient to map the check to its original fixture or assertion | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |
>
> The request routes out of Lane 9 via the R12-6 David list. The receiving round records any reclassification in an R12-1-lineage addendum quoting the newly received evidence. The current closing form holds pending that evidence. The other Lane 9 work proceeds independently. [R10-2 replay procedure](https://github.com/eaglevisiondigital/theboss/blob/ec17fb944beedd20ed399d8718e03ee01ba6561f/engage/video-stats/round10-s2/README.md#check-enabled-by-delivery)
>
> ### NETLIFY-CONNECT Round 7 incident record
>
> **RECORD GAP · NETLIFY-CONNECT Round 7 incident record.** The Lane 9 Round 7 task-record custodian owns the request.
>
> > The definition remains the reported Round 7 development-preview reachability incident. R8-4 calls it “A separate historical reachability evidence line.” R9-1 places it “outside the product inventory.” The archived CONNECT transcripts concern the R6 YouTube path.
>
> > **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.
>
> [R12-1 definition, closing and exact missing evidence](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#netlify-connect-routes-and-decision-evidence) · [R11-4 defined incident](../round11-acceptance/README.md#netlify-connect)
>
> | Evidence received | Supported disposition | In-lane step after delivery |
> | --- | --- | --- |
> | The historical invocation used the wrong, stale or unrelated preview target or assumed a network context the check did not establish | **ACCEPTANCE DEFECT** for the historical reachability check | Establish the target and network assumptions against the recorded invocation and cite the evidence for the mismatch. |
> | The intended target was blocked by an identified owner-controlled proxy, route or host access condition with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the access boundary, owner and replay recipe after owner-controlled access is provided. |
> | The correct connected route reaches Boss Stats and reveals a reproducible frozen-contract divergence attributable to this build | **CODE DEFECT** for the demonstrated behavior | Replay the authorized fixture with the documented actor and compare the observed result with the exact frozen clause. |
> | The target is reachable and the report supplies no evidence of a frozen-contract contradiction | **HISTORICAL FAILURE, CURRENT PASS** for the comparable reachability check where both runs can be identified. Root cause remains unassigned absent original evidence. | Compare target, timing, invocation and contexts. V1 contract behavior still needs its own authenticated replay. |
> | Evidence remains absent, incomplete, or insufficient to associate the historical invocation with its target | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |
>
> The request routes out of Lane 9 via the R12-6 David list. The receiving round records any reclassification in an R12-1-lineage addendum quoting the newly received evidence. The current closing form holds pending that evidence. The other Lane 9 work proceeds independently. [R10-3 historical ledger](https://github.com/eaglevisiondigital/theboss/blob/17263bafa0c983d9fdaadf9df953d435529d83b9/engage/video-stats/round10-netlify/README.md#netlify-connect)
>
> The separate historical Review host slots 1 and 2 each remain **CANNOT RUN**. [R12-1 David list](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#david-list-as-issued)
>
> > The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts.

[R13-1 request states](https://github.com/eaglevisiondigital/theboss/blob/35b7849a83f381bfb3419f46cc5ff688c3573549/engage/video-stats/round13-autopsy/README.md#L242-L249)

> | Request | Issued state | Owner recorded in Round 12 |
> | --- | --- | --- |
> | S2 Round 4 Shots replay record | Issued and routed through the R12-6 David list. Pending the evidence identified in the request. External acknowledgement or direct delivery **NOT STATED**. | Lane 9 Round 4 task-record custodian |
> | NETLIFY-CONNECT Round 7 incident record | Issued and routed through the R12-6 David list. Pending the evidence identified in the request. External acknowledgement or direct delivery **NOT STATED**. | Lane 9 Round 7 task-record custodian |
>
> Round 13 carries both exact requests and both decision tables. David is the alternate owner where an artifact is David-side, as stated in the Round 13 bundle. The original filename, assertion, seed and observations still have the limits recorded in the source. [R12-6 David list](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#record-gaps-and-artifact-asks)

R13-5 records both requests as issued and routed through the David list, with the requested evidence outstanding at that close. A response since R13, external acknowledgement and direct delivery are **NOT STATED** in the available record. The request wording and alternate owner remain as issued. R14-1 checked the committed record only, with no new classification, route or test for either gap.

## Remainders and Round 14 closability

### R13-5 remainder list as issued

The Shots row above carries its complete S2 remainder verbatim. The Review list and the remaining build/integration dispositions follow.

[R13-5 bounded Review remainders and carried dispositions](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L142-L152)

> 1. **V1 connected Engage preview · EXTERNAL DEPENDENCY, DEPENDENCY NAMED.** The BOSS ecosystem lane owns delivery of an authenticated connected Engage development-preview host with a shared basketball post-game test game, scoped owning-team scorekeeper and separate certified reader, an authorized qualified recording, and durable atomic state keyed by organization, game and run. Those inputs would enable connected scope, bound-media and persistence proof after recreating the host, including retaining revision and audit, replaying without a second mutation, rejecting stale commands and verifying separate-reader access to the exact score and clips. [R12-4 V1 dependency](../round12-acceptance/README.md#review-v1-connected-host)
> 2. **Historical Round 4 Review screenshots · DEPENDENCY NAMED.** Exact screenshot reproduction remains **FAIL**. Original slots 1–5 are each **CANNOT RUN**, with historical checks **NOT RUN**. The Lane 9 Round 4 task-record custodian owns the five original Review screenshots and per-case assertions, fixture seeds, rendering targets, capture instructions, and expected and failed observations, or a faithful case-by-case export with original images and replay basis. Delivery would enable each historical comparison and map the four historically reported failures to their original slots. [R12-4 historical Review screenshot request](../round12-acceptance/README.md#historical-round-4-review-screenshot-record)
> 3. **NETLIFY-CONNECT Round 7 incident record · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 7 task-record custodian owns the original timestamped incident transcript, or equivalent text export, with exact preview target, invocation, proxy and network context, full error, and evidence identifying its relationship to V1, plus fixture and actor mapping where required. David is the alternate where the artifact is David-side. The record would identify the historical check and support a comparable reachability replay and evidence-based disposition under the issued decision table. Historical Review host slots 1 and 2 each remain **CANNOT RUN** pending separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, exact invocations and original failure transcripts, carried to the same record owner as historical host evidence. Delivery would let each host check be identified and reproduced separately. [R12-4 issued NETLIFY-CONNECT request and host slots](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)
>
> The owned remainders handed to R13-5 are the S2 record gap in the Shots statement and the three Review entries above. The issued out-of-lane request wording and decision tables remain in R13-1 for verbatim carry. [Established requests](../round13-autopsy/README.md#out-of-lane-evidence-requests-as-issued)
>
> ### Carried gap dispositions
>
> - S1a and V2 retain **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN**. S1b and S1c retain **CODE DEFECT, FIXED AND RE-PROVEN**. [R13-2 item evidence](../round13-consolidation/README.md#shots-and-review-current-controls)
> - The R6-4 motion-shutter observation remains **CLASSIFIED, RESOLVED SYNTHETICALLY**, with a named representative motion, lighting and occlusion dependency owned for validation by the Boss Stats pipeline owner. The separately connected Review dependency is V1. The future YouTube path retains its named **EXTERNAL DEPENDENCY** on the Engage channel integration owner for the authorized connected-channel fixture, preview environment owner for outbound access, and media adapter owner for authorized matching decoder bytes. [Established R6-4 ownership](../round13-autopsy/README.md#remainder-list-and-complete-david-list-as-issued) · [R6-4 record](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md)
> - Raw-camera autonomy remains **SPECIFIED**, with the footage evidence and validation owner recorded in the David list. The inherited Review judgment rendering remains a named integration remainder for the Boss Stats build. The sole inherited readiness index gap is covered by the four pilot gates in R13-4. [R13-3 closing states](../round13-build-verify/README.md#per-item-closing-states) · [R13-4 readiness confirmation](../round13-calvary/README.md#readiness-confirmation)

[R13-3 named autonomy and Review rendering remainders](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#L63)

> Direct release-context, referee pose, hands and jersey-digit recognition from raw pixels remains **SPECIFIED**. It needs a fixed, elevated, wide recording with timestamped independent labels covering legible and obscured gestures, counted and waved-off baskets, release context and ambiguous restarts. Optional foul attribution additionally requires independently legible jersey digits and team cues. Direct display of interpretive autonomy judgments inside the inherited Phase 1 Review screen retains the named preview integration remainder. That screen would need to show the pending made-but-waved-off event at zero draft points, record its exclusion, and retain zero points in the official score. Authorized Review projection and exclusion already have SYNTHETIC evidence, and the additive Game Center renders the judgment. [R12-3 autonomy remainder](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) · [Fresh Chromium presentation output](scorekeeper-presentation-output.txt)

[R13-3 standalone presentation deviations](https://github.com/eaglevisiondigital/theboss/blob/27af7141c5b516696818cafa5fb319b0c48ad8b5/engage/video-stats/round13-build-verify/README.md#L114)

> The supplied simulation's receipt is 73,849 bytes and SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. The source and Chromium comparison confirmed Game Center terminology, dark charcoal panels, rounded cards, Segoe UI, and the orange accent `#ff6a00`. The scorekeeper Game Center uses the provisional team score cards and the scoring toolbar. It renders the waived-off explanation at zero draft points. The manual Game Center uses a shared 14 px-radius score panel, `#26262c` border, named team rows and separate entry, history and season views. The simulation uses a shared score header with quarter and clock context, an Engage sidebar, a box score and full season leaders context. Deviations are the scorekeeper's separate warm score cards and `#34343b` neutral border, and the standalone previews' missing common Engage sidebar and season leaders context. The manual preview shows season team totals with provenance, and omits the simulation's in-game clock and quarter strip on its no-video Game Center. [Source comparison](source-checks.txt) · [Scorekeeper browser output](scorekeeper-presentation-output.txt) · [Manual desktop and mobile browser output](manual-browser-output.json) · [Round 2 design reference](https://github.com/eaglevisiondigital/theboss/blob/ffe5cdcfd27dc09e3bb07a37eb4e472a91b68730/engage/video-stats/review-preview/round2-polish.md) · [Round 3 presentation verification](https://github.com/eaglevisiondigital/theboss/blob/1f73791bd30ea60d143a14d863b3a3fd6451e78e/engage/video-stats/round3-polish-integration/README.md)

### R14-2 charter input

| Item and R13 classification | Closability and owner | Evidence that settles the item or its current proof |
| --- | --- | --- |
| Shots · S2 | **EXTERNAL** · Lane 9 Round 4 task-record custodian, or David where the artifact is David-side. | The sole Shots remainder is the **PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP** quoted above. The issued request gives the three original images and their per-image replay record or faithful export. Carry the classification and request. |
| Review · V1 | **EXTERNAL** · BOSS ecosystem lane. | Authenticated connected Engage development preview with the scoped shared basketball game, authorized recording, scorekeeper and separate reader, and durable atomic state. The local loopback established scope and command behavior within its own process. Delivery would settle connected authorization, bound media, persisted revisions/audit, idempotent replay, stale command rejection, and independent reader access to the correct score and clips. State by reference. |
| Review · exact Round 4 screenshots and historical slots 1–5 | **EXTERNAL** on the R13 evidence · Lane 9 Round 4 task-record custodian, or David where the artifact is David-side. R14-2 verifies whether the original five images and replay basis now surface in a retrievable committed record. | R13 says exact reproduction **FAIL**, original checks **NOT RUN**. The original case assertions, fixture seeds, rendering targets, capture instructions and expected/failed observations, or a faithful case-by-case export with the original images and replay basis, would let R14-2 run each original check and map the four reported historical failures. |
| Review · NETLIFY-CONNECT, including historical host slots 1 and 2 | **EXTERNAL** · Lane 9 Round 7 task-record custodian, or David where the artifact is David-side. | **PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP**. The issued incident transcript request and the separately identifiable original host-slot records above give the specific evidence and decision paths. Carry the classification and request. |
| Review · V2 replacement | **CLOSED** on existing evidence. | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN**, 6/6 current SYNTHETIC Chromium checks. No contradiction found in the closing record. [R13-2 carried execution](https://github.com/eaglevisiondigital/theboss/blob/74fafcf828382abc8b048b46cb4ccf844561f684/engage/video-stats/round13-consolidation/README.md#shots-and-review-current-controls) |
| David-supplied item (c) · inherited Review judgment rendering | **ENGINEER-CLOSABLE IN-LANE** · Boss Stats build, R14-2. | Close with the existing authorized autonomy projection and a SYNTHETIC browser run on the inherited Review surface showing a pending made-but-waved-off basket, zero draft points, authorized exclusion and its review entry, and zero official contribution after certification. The inherited screen currently renders the frozen event outcome and therefore shows `Unknown outcome`. The additive sidecar already exposes `autonomyReviewLabel` through the authorized Review read. Any wiring needed for the presentation uses the existing layered shape and preserves the frozen event/Review contracts and owning-team permissions. [Inherited rendering](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/review-preview/review-screen.mjs#L125-L141) · [Authorized additive projection](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/autonomy-draft.mjs#L176-L189) · [R12-3 closure condition](https://github.com/eaglevisiondigital/theboss/blob/1365e4a3370acd60ebe60c2f07f861ff8ad0809d/engage/video-stats/round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) |
| David-supplied item (c) · raw-pixel recognition | **EXTERNAL** evidence for the **SPECIFIED** boundary · Boss Stats pipeline owner for validation, footage provider **NOT STATED**. | Timestamped, independently labeled fixed, elevated, wide footage covering release context, legible and obscured gestures, counted and waved-off baskets, rule variants and ambiguous restarts. Any optional foul exercise also needs independently legible jersey digits and team cues. Raw-pixel implementation is outside this hold-and-close round. |
| Manual-entry frozen clauses | **EXTERNAL** · David owns the ruling. | **CONTRACT CHANGE FLAGGED** for the game/source, timeline/provenance, and official result/season-total clauses. The exact ruling ask is quoted above. The layered manual-entry implementation remains **BUILT AND PROVEN SYNTHETICALLY** on R13-3 evidence. |
| Calvary real accuracy | **EXTERNAL** · David and Calvary own same-game film and independent book. David supplies the timed owning-team human review. | **0/7 real checks, UNPROVEN**. The qualifying film and same-game independent book trigger the verified package. The timed human review is a step in the run. |
| R6-4 motion/shutter and future YouTube path | **EXTERNAL** · Boss Stats pipeline owner validates motion, lighting and occlusion. Engage channel integration owner provides the authorized connected-channel fixture; preview environment owner provides outbound access; media adapter owner provides matching authorized decoder bytes. | Motion/shutter stays **CLASSIFIED, RESOLVED SYNTHETICALLY**. The representative footage and future YouTube integration dependencies remain in their historical scope. V1 is stated separately above. |
| Standalone presentation differences and inherited readiness index | **CARRIED AT THEIR R13 CLOSING STATES**. | R13-3 recorded the presentation deviations above and closed the build at its stated boundary. R14-2 applies the simulation standard to any surface touched for the named Review-rendering remainder. R13-4 supplies the four missing inline gates in its replacement index and report. R14-3 verifies the package with that index. |

The bundle states that the Round 4 branches never landed. Today's GitHub readback shows all five refs at the recorded Round 4 prefixes. The current ref state establishes neither when they landed nor which screenshots they contain. R14-2 checks the original Review artifacts and reproduction basis in the retrievable records.

~~~text
$ git ls-remote origin 'refs/heads/codex/engage-ai-stats-r4-*'
4821675f2ae790d37f8b9529b69bd5310990885f	refs/heads/codex/engage-ai-stats-r4-e2e
4e03c62381a08a5de99597dd9222af8b452a9e0c	refs/heads/codex/engage-ai-stats-r4-gaps
dff91ef1ff37ade7d459e435a9a7470f2e57cb0d	refs/heads/codex/engage-ai-stats-r4-readiness
50c19f9bdf68b6eb4c40483f9ad6a2c72692bbff	refs/heads/codex/engage-ai-stats-r4-remediation
da777a81fc9e7f222707cc35e597dbc14e2cbc3c	refs/heads/codex/engage-ai-stats-r4-verification
~~~

## Calvary acceptance package

[R13-5 committed location](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L196)

> R13-4 landed its [single-entry package](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md) on `codex/engage-ai-stats-r13-calvary` at `c9876bdbee3be68419c285f8c959fcdf45611c47`.

~~~text
$ git ls-tree c9876bdb engage/video-stats/round13-calvary/README.md engage/video-stats/round13-calvary/dry-self-check.txt
100644 blob 9948e0e56aa9f192e19e9c48c41c95e9e16d0bf3	engage/video-stats/round13-calvary/README.md
100644 blob b68a542c9ef313b60f49d59513d4cd99ba2be9ca	engage/video-stats/round13-calvary/dry-self-check.txt
~~~

[R13-4 own trigger](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L3) · [R13-4 original dry self-check statement and closing state](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#L316-L318)

> **Trigger.** Execute when both a Calvary Christian basketball game film that passes §1 and the independent Calvary stat book for the same game that passes §2 have arrived. **David and Calvary own these inputs** and David provides the owning-team human scorekeeper for the timed review. Game metadata, both rosters and the existing separate watch-source record accompany or are retrieved for the incoming game during intake. Repeat intake per game and grade only the admitted games.

> **Package dry self-check · PASS.** The trace resolved the committed inputs, pinned runtime, browser surface, CLI interfaces, fixture and output shapes. Eleven embedded Bash/Node blocks and eleven jq filters passed syntax checks. The operator template loaded without a stat book, and the authenticated loopback route returned a development review page and the documented state shape. The check used structural fixtures only and performed no grading or real-game work. [Exact commands and output](dry-self-check.txt)
>
> **Closing state · READY TO EXECUTE ON ARRIVAL.** The branch carries a single entry for a Calvary film passing §1 and the same game’s independent book passing §2, owned by David and Calvary. The timed human review is part of the acceptance run. The next accepted case needs no further preparation round.

[R13-5 quoted original dry self-check output](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L204-L212)

> ~~~text
> 11 embedded commands/templates passed Bash or Node syntax checks.
> 11 embedded jq filters compiled without evaluating grading expressions.
> 13 local document/source links and 4 pinned GitHub file targets resolve.
> 14 referenced runtime modules passed Node syntax checks.
> 9 referenced surfaces and prior fixture/evidence paths resolve.
> {"scope":"SYNTHETIC route shape only","root":302,"entry":"/engage/video-stats/review-preview/","screen":200,"state":200,"regionControls":["video","coverage","certify","certification-status"],"exportedStateKeys":["game","runId","expectedFinalScore","draft","events","official","media"],"draftEvents":0,"official":null}
> PASS. The package steps and interfaces resolve. The REAL report is blank.
> ~~~

R13-4 records no unresolved package defect at that close. The inherited index omission was named and covered in the replacement index and gate table supplied by that entry. [R13-4 readiness line](https://github.com/eaglevisiondigital/theboss/blob/c9876bdbee3be68419c285f8c959fcdf45611c47/engage/video-stats/round13-calvary/README.md#readiness-confirmation)

## Eleven-run comparison and verdict as issued

[R13-5 comparison, explanation, verdict and equivalent replacement](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L83-L105)

> Scores are home–away. All figures in this table are **SYNTHETIC**. Active browser review includes playback.
>
> | SYNTHETIC run | Draft | Certified | OCR anchors matched | Active browser review | Record |
> | --- | ---: | ---: | ---: | ---: | --- |
> | R2 | 16–3 | 16–4 | 48/48 | 50.969 s | [R2-3](https://github.com/eaglevisiondigital/theboss/blob/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records/run-record.md) |
> | R3 | 16–3 | 16–4 | 48/48 | 50.824 s | [R3-4](https://github.com/eaglevisiondigital/theboss/blob/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records/run-record.md) |
> | R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s | [R5-6](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/summary.json) |
> | R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s | [R6-6](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/summary.json) |
> | R7 closing | 16–4 | 16–4 | 48/48 | 51.402 s | [R7-6](https://github.com/eaglevisiondigital/theboss/blob/bdb298577da1af873762e5dc72be83cc0c98244b/engage/video-stats/round7-e2e/summary.json) |
> | R8 closing | 16–4 | 16–4 | 48/48 | 51.218 s | [R8-6](https://github.com/eaglevisiondigital/theboss/blob/81d99d6797fe47834aae920da39f123d25e7b951/engage/video-stats/round8-e2e/summary.json) |
> | R9 closing | 16–4 | 16–4 | 48/48 | 51.325 s | [R9-6](https://github.com/eaglevisiondigital/theboss/blob/62025f22e525fb5a5c54ed9f45bf5beef36dc509/engage/video-stats/round9-e2e/summary.json) |
> | R10 closing | 16–4 | 16–4 | 48/48 | 51.264 s | [R10-6](https://github.com/eaglevisiondigital/theboss/blob/e3756978c504e1219cdad4a10779313882b098f9/engage/video-stats/round10-e2e/summary.json) |
> | R11 closing | 16–4 | 16–4 | 48/48 | 51.250 s | [R11-6](https://github.com/eaglevisiondigital/theboss/blob/3c010bee7c2d8ea418ab2c64a6dabab9ef4fe3bc/engage/video-stats/round11-e2e/summary.json) |
> | R12 closing | 16–4 | 16–4 | 48/48 | 50.606 s | [R12-6](../round12-e2e/summary.json) |
> | R13 closing | 16–4 | 16–4 | 48/48 | 51.060 s | [R13-5](summary.json) |
>
> The Round 2 value of 16–4 in the bundle is the SYNTHETIC certified score. The archived R2-3 draft shows 16–3. The R2 and R3 SYNTHETIC drafts each missed the same made away free throw, `truth-11`, at 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored the event in both certified sheets. The later setup combines ball positions derived from footage with the established fixture calibration to draft it as `draft-shot-31000`. [Archive readback](../round12-e2e/archived-runs.txt) · [R5-6 event comparison](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)
>
> **EXPLAINED NON-REGRESSION.** R13 preserves the later SYNTHETIC draft and certified results, 16–4 and 16–4, and the closing OCR result of 48/48. Across the eleven recorded runs from the twelve rounds R2 through R13, every certified score is 16–4 and every OCR count is 48/48. The same two early drafts missed one away free throw and review restored it. The R13 drafted and reviewed ledgers contain the same scoring, player and timing facts, with an equivalent Exclude and re-add as listed below. [R13-1 comparison as issued](../round13-autopsy/README.md#ten-run-comparison-and-verdict-as-issued) · [R13 SYNTHETIC event reconciliation](summary.json)
>
> | SYNTHETIC equivalent replacement | Draft ID | Certified ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
> | --- | --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
> | Delete via Exclude and re-add | `draft-shot-5000` | `a851afe1-87d7-4a5c-8705-c55f0f34e25d` | 5000 ms | 1 | 246000 ms | away | `a1` | 3 | missed |

## David list as issued

[R13-5 complete issued David list and disposition](https://github.com/eaglevisiondigital/theboss/blob/88d8664859a4a8767e8d17138afc3da81f3fa9c8/engage/video-stats/round13-e2e/README.md#L216-L365)

> The issued list below is carried verbatim from R12-6 as established by R13-1. Its two requests retain their Round 12 routing and decision tables. [R13-1 readback](../round13-autopsy/README.md#remainder-list-and-complete-david-list-as-issued)
>
> R12-4 reissued the finding statement verbatim.
>
> > Zero criterion findings this handoff and zero historical findings to carry forward.
>
> [R12-4 finding readback](../round12-acceptance/README.md#findings-for-david)
>
> **CONTRACT CHANGE FLAGGED · Manual stat entry for games with no video.** The same David-supplied flag is recorded in R12-2 and R12-4. The affected Phase 1 clauses are game/source eligibility, timeline and provenance, and official output and season totals. The Round 11 governing charter gives the exact decision.
>
> > David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.
>
> [R12-2 verbatim flag and frozen clauses](../round12-manual-entry/README.md#contract-change-flagged--round-11-disposition-carried-verbatim) · [R12-4 verbatim decision](../round12-acceptance/README.md#findings-for-david) · [Exact ruling in the governing charter](../round11-acceptance/manual-no-video-charter.md#decision-requested)
>
> R12-3 records zero Phase 1 CONTRACT CHANGE flags. [R12-3 contract comparison](../round12-build/README.md#presentation-and-agreement)
>
> ### Record gaps and artifact asks
>
> #### S2 Round 4 Shots replay record
>
> > **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.
>
> | Evidence received | Supported disposition | In-lane step after delivery |
> | --- | --- | --- |
> | A frozen-contract discrepancy is reproducible with the original valid assertion, fixture and rendering target | **CODE DEFECT** for the reproduced behavior | Replay the preserved case and record the exact contract clause and observed discrepancy. |
> | The original assertion or fixture contradicts the frozen contract and sound architecture criteria | **ACCEPTANCE DEFECT** for the affected check | Compare the original assertion with its controlling clause and show the mismatch. Route any disputed criterion as a finding for David. |
> | A valid check requires an identified owner-controlled surface or artifact with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the owning surface, responsible party and replay enabled by delivery. |
> | The faithfully reconstructed historical check now passes | **HISTORICAL FAILURE, CURRENT PASS** with a root cause only if the original evidence supports one | Compare the current output with the original observations and preserve the historical outcome. |
> | Evidence remains absent, incomplete, or insufficient to map the check to its original fixture or assertion | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |
>
> [R12-4 owner, routing and decision table](../round12-acceptance/README.md#s2-round-4-shots-replay-record)
>
> #### NETLIFY-CONNECT Round 7 incident record
>
> > **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.
>
> | Evidence received | Supported disposition | In-lane step after delivery |
> | --- | --- | --- |
> | The historical invocation used the wrong, stale or unrelated preview target or assumed a network context the check did not establish | **ACCEPTANCE DEFECT** for the historical reachability check | Establish the target and network assumptions against the recorded invocation and cite the evidence for the mismatch. |
> | The intended target was blocked by an identified owner-controlled proxy, route or host access condition with no in-lane equivalent | **EXTERNAL DEPENDENCY** | Record the access boundary, owner and replay recipe after owner-controlled access is provided. |
> | The correct connected route reaches Boss Stats and reveals a reproducible frozen-contract divergence attributable to this build | **CODE DEFECT** for the demonstrated behavior | Replay the authorized fixture with the documented actor and compare the observed result with the exact frozen clause. |
> | The target is reachable and the report supplies no evidence of a frozen-contract contradiction | **HISTORICAL FAILURE, CURRENT PASS** for the comparable reachability check where both runs can be identified. Root cause remains unassigned absent original evidence. | Compare target, timing, invocation and contexts. V1 contract behavior still needs its own authenticated replay. |
> | Evidence remains absent, incomplete, or insufficient to associate the historical invocation with its target | **PROVEN UNCLASSIFIABLE IN-LANE** | Preserve the missing fields and the named record gap. |
>
> > The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts.
>
> [R12-4 owner, routing and decision table](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)
>
> #### Historical Round 4 Review screenshot record
>
> > **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence.
>
> [R12-4 owner, original per-slot states and decision table](../round12-acceptance/README.md#historical-round-4-review-screenshot-record)
>
> #### V1 connected preview
>
> > The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.
>
> [R12-4 connected host evidence and owner](../round12-acceptance/README.md#review-v1-connected-host)
>
> #### Labeled fixed-view footage
>
> The Boss Stats pipeline owner owns validation. The raw-camera specification leaves the footage provider unassigned.
>
> > the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.
>
> > The fixed-view specification in the closed S1c record is an elevated, wide, fixed view holding all ten players in frame. Its independently labeled optical overlap and separated controls record players' paths, visible roster numbers before and after overlap, and the witnessed shooter at release. R9 supplies those SYNTHETIC controls, their independent labels, and a duplicate-roster ambiguity case for the closed S1c criterion.
>
> The raw-camera specification remainder needs timestamped examples with independently labeled readable and obscured signals, scoring gestures, foul reports, rule variants and ambiguous restarts. [R9-1 optical fixture labels](../round9-autopsy/README.md#s1c-evidence-routes) · [R11-3 observation remainder](../round11-autonomy/README.md#referee-signal-observations) · [Framing amendment](../round11-autonomy/framing-amendment.md)
>
> #### Calvary film
>
> Owner: David.
>
> > - Include the Engage organization, game, division, ruleset, home and away team
> >   IDs, owning team, and current rosters for both teams. Include each player's
> >   Engage ID, name, and exact jersey string. Preserve the difference between
> >   `0` and `00`. Note duplicate numbers, mid-game jersey changes, and periods
> >   or possessions when a jersey could not be identified.
> > - Supply one continuous **fixed, elevated, wide** stats-feed recording for the
> >   full game. Frame both baskets, court lines, and all ten players throughout
> >   play. Keep the camera stationary without pan, tilt, zoom, or auto-tracking.
> >   Keep the scoreboard, period, clock, and home/away scores readable. Record
> >   tip-off through the final whistle, including overtime. Note every gap or
> >   obscured sequence and include the full-game start and end offsets in the
> >   original recording.
> > - **Framing amendment (David-supplied product direction).**
> >   > the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.
> > - Preferred delivery is a playable MP4 (`video/mp4`). WebM (`video/webm`)
> >   and QuickTime MOV (`video/quicktime`) are also accepted. For the YouTube
> >   path, supply a completed `https://www.youtube.com/watch?v=VIDEO_ID` or
> >   `https://youtu.be/VIDEO_ID` recording from the organization's connected
> >   channel, along with authorized access to the same video bytes for analysis
> >   and a playable link for review. The separate family watch stream has its
> >   own source record.
>
> [R11-5 amended game and film intake](../round11-accuracy/readiness-pack/intake-for-david.md#game-and-film)
>
> #### Independent stat book
>
> Owner: David.
>
> R11-5 calls for an independent human book kept without sight of the draft. [R11-5 intake verification](../round11-accuracy/readiness.md#part-by-part-verification)
>
> > - Send the human book and a timestamped transcription against the original
> >   stats-feed recording. Reviewers may read the complete film to annotate
> >   timecodes. Record absolute video time from the start of the file, period,
> >   remaining clock if visible, team side, shot value (1, 2, or 3), outcome
> >   (made or missed), and player or jersey number if independently identifiable
> >   for **every** shot attempt, including free throws and misses. Identify the
> >   matching roster entry where the jersey alone is ambiguous. Mark the
> >   attempt team-only when the player's identity cannot be established.
> > - Include cumulative home and away scores at the start and end of each
> >   period, including overtime, and after every score change, with the video
> >   offset, period, and remaining clock. Include both the points scored per
> >   period and each side's official final total. If available, supply enough
> >   clock/score observations to label each planned OCR sample time against the
> >   film, including stoppages. Preserve blanks for unreadable observations.
> > - Supply checked attempts, makes, and points by team and player, separating
> >   free throws, twos, and threes. Subtotals must include clearly marked
> >   team-only attempts and makes. Reconcile the ledger to the final score.
> >   Send both the source book and the transcription so a discrepancy can be
> >   traced to the original record.
>
> [R11-5 exact independent book intake](../round11-accuracy/readiness-pack/intake-for-david.md#independent-human-stat-book)
>
> #### Timed human review
>
> Owner: David.
>
> > - Arrange for a human scorekeeper authorized for the owning team to review
> >   the original draft against the full fixed-view recording. Complete the
> >   independent stat book before the reviewer opens the draft. Keep the book
> >   available for grading after certification.
> > - Start the active timer when the reviewer begins watching the segment or
> >   working in the review queue. Pause for breaks, setup, and interruptions.
> >   Record the start and stop of each active interval and the total in
> >   milliseconds. Include film watching, confirming, correcting, adding,
> >   excluding, checking segment coverage, and reconciling the certified score.
> > - Keep the reviewer action audit, the official box score, and the review
> >   timer log under the same game ID. Report any stretch of the recording the
> >   reviewer cannot inspect.
>
> The pilot gate is median active review time of five minutes or less. [R11-5 timed review intake](../round11-accuracy/readiness-pack/intake-for-david.md#timed-human-review) · [Grading runbook](../round11-accuracy/readiness-pack/grading-runbook.md#3-review-and-export)
>
> ### Round 13 disposition
>
> - David's role eligibility, parent-admin exception, add-on positioning, framing and optional-fouls decisions are decided. The open manual-entry ruling concerns the [three frozen clauses and exact proposed changes](#manual-entry-contract-flag), with the unchanged ruling quote above. R13-3 flagged zero additional Phase 1 clauses. [R13-3 contract disposition](../round13-build-verify/README.md#manual-entry-contract-change-flagged)
> - The evidence requests remain outstanding with the named custodians, or David where the artifact is David-side. The same Review screenshot, connected-preview and labeled fixed-view requests are listed above. The established record contains zero criterion findings and R13-2 and R13-3 issued none. [R13-1 evidence requests](../round13-autopsy/README.md#out-of-lane-evidence-requests-as-issued) · [R13-2 consolidation](../round13-consolidation/README.md#consolidation-statement)
> - The current Calvary run uses a qualifying postgame file upload and the same game's independent stat book, owned by David and Calvary. David provides the timed human review. The package's trigger and report are committed. [R13-4 package trigger](../round13-calvary/README.md)

### Cross-check of David-facing items

The committed David list already carries the two named record gaps, historical Review screenshots, V1, labeled fixed-view footage, the three-clause manual-entry ruling, and the Calvary film, book and timed review. R13-1 records the same evidence requests. R13-2 carries the Review and Shots requests. R13-3 adds zero contract flags and gives the build evidence and local Review-screen integration remainder. R13-4 states the package trigger and supplies the replacement readiness index. No additional David-facing ruling or artifact ask was found in R13-1 through R13-4 beyond what R13-5 issued. The open Review rendering proof belongs to the Boss Stats build. The inherited R6-4 YouTube path retains the technical owners named in the closing record. The governance flag for manual entry remains open in the exact wording quoted above.

## R14-1 closing and working map

Round 13 closed **CONSOLIDATED**. Its exact requirement lines are quoted above. R14-1 establishes the committed history and the limit on standalone task access.

- **S2 · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 4 task-record custodian owns the outstanding issued evidence request. David is the alternate where the artifact is David-side.
- **NETLIFY-CONNECT · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 7 task-record custodian owns the outstanding issued evidence request. David is the alternate where the artifact is David-side.

| Round 14 handoff | Work based on this establishment |
| --- | --- |
| R14-2 | Close the named inherited Review rendering remainder on quoted local SYNTHETIC evidence, or bound the gap on the evidence that exists. State V1 by reference, carry the established V2 proof, and close the original Review screenshots in one of the two chartered forms. |
| R14-3 | Re-verify the Calvary postgame acceptance package at the established GitHub location and entry path, including its intake, grading procedure, report and dry self-check. |
| R14-4 | Issue the closing statement from the landed handoff records with the complete owned open-item list and the real accuracy statement. |

Any new evidence that changes the closing form of S2 or NETLIFY-CONNECT belongs in a quoted addendum on this branch.
