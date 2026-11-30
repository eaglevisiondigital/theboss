# Boss Stats Round 13 · R13-1 establishment

Boss Stats is a basketball development preview and an add-on to Boss Engage. It ships on its own schedule. The David-supplied product direction keeps the Engage launch independent.

## Checkout and document receipt

The checkout at `/workspace/theboss` was fetched from `eaglevisiondigital/theboss`. The R13-1 worktree at `/workspace/work/r13-1` starts at the verified R12-6 record `a19bfb040b20befa2bf99bb81b445e92918630bf`. Its parent `0abf3ef62f64b06db093157f03bf31b8fd472b80` is the exact tested closing pipeline named by R12-6. Their entire tree difference is the R12-6 evidence directory. R12-6 preserves the final integrated line and its evidence. All six Round 12 refs resolve to their committed records. The archived Round 12 pipeline is the base, with no fallback.

~~~text
$ git remote -v
origin	https://github.com/eaglevisiondigital/theboss.git (fetch)
origin	https://github.com/eaglevisiondigital/theboss.git (push)
Exit 0
$ git rev-parse HEAD 'HEAD^'
a19bfb040b20befa2bf99bb81b445e92918630bf
0abf3ef62f64b06db093157f03bf31b8fd472b80
Exit 0
$ git ls-remote --exit-code origin 'refs/heads/codex/engage-ai-stats-r12-*' refs/heads/codex/engage-ai-stats-phase1-contracts refs/pull/4/head
bbd620f4d197cc66040d37e0eb880a02408990d7	refs/heads/codex/engage-ai-stats-phase1-contracts
c597741e9607d5402ec84b9fc51b10e249308cb7	refs/heads/codex/engage-ai-stats-r12-acceptance
0abf3ef62f64b06db093157f03bf31b8fd472b80	refs/heads/codex/engage-ai-stats-r12-accuracy
38a13572777c8ae7ea9d3d41c785c26001c6dcdc	refs/heads/codex/engage-ai-stats-r12-autopsy
1365e4a3370acd60ebe60c2f07f861ff8ad0809d	refs/heads/codex/engage-ai-stats-r12-build
a19bfb040b20befa2bf99bb81b445e92918630bf	refs/heads/codex/engage-ai-stats-r12-e2e
e60dfc4404fc11a94fa2082beed7264344bb5b4e	refs/heads/codex/engage-ai-stats-r12-manual-entry
bbd620f4d197cc66040d37e0eb880a02408990d7	refs/pull/4/head
Exit 0
$ wc -c /workspace/attachments/58f4f01b-997b-421a-b597-4c66f6d93e87/BOSS_Basketball_Simulation.html
73849 /workspace/attachments/58f4f01b-997b-421a-b597-4c66f6d93e87/BOSS_Basketball_Simulation.html
Exit 0
$ sha256sum /workspace/attachments/58f4f01b-997b-421a-b597-4c66f6d93e87/BOSS_Basketball_Simulation.html
016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17  /workspace/attachments/58f4f01b-997b-421a-b597-4c66f6d93e87/BOSS_Basketball_Simulation.html
Exit 0
~~~

The 73,849-byte simulation receipt matches the bundle SHA-256. GitHub's open-draft PR search returned PR #4. Its head above matches the frozen Phase 1 branch. [PR #4](https://github.com/eaglevisiondigital/theboss/pull/4)

R12-6's source audit records a linear integration with the original branch contributions verified on their changed paths. The audited ancestry range has zero merge commits. Round 13 uses that linear cherry-pick convention to bring completed handoffs onto its closing line. [Round 12 pipeline evidence](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/pipeline-head.txt)

~~~text
$ git diff --name-only 0abf3ef62f64b06db093157f03bf31b8fd472b80 a19bfb040b20befa2bf99bb81b445e92918630bf
engage/video-stats/round12-e2e/README.md
engage/video-stats/round12-e2e/accuracy-without-reference.json
engage/video-stats/round12-e2e/accuracy.json
engage/video-stats/round12-e2e/archived-runs.txt
engage/video-stats/round12-e2e/confirmed-box-score.json
engage/video-stats/round12-e2e/console.txt
engage/video-stats/round12-e2e/draft-box-score.json
engage/video-stats/round12-e2e/integrated-tests.txt
engage/video-stats/round12-e2e/motion-observations.json
engage/video-stats/round12-e2e/pipeline-head.txt
engage/video-stats/round12-e2e/reviewed-events.json
engage/video-stats/round12-e2e/reviewer-action-log.json
engage/video-stats/round12-e2e/run.json
engage/video-stats/round12-e2e/sha256.txt
engage/video-stats/round12-e2e/source-audit.txt
engage/video-stats/round12-e2e/summary.json
engage/video-stats/round12-e2e/truth.json
Exit 0
$ git rev-list --count --merges 3c010bee..0abf3ef
0
Exit 0
~~~

The earlier bundle summary describes Round 4's historical landing failure. The five corresponding refs now resolve to the listed SHAs. R12-1 credits R5-1 with recovering those heads, and R12-4 records the missing original case material. This ref observation establishes publication today. [R12-1 source](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence)

~~~text
$ git ls-remote --exit-code origin 'refs/heads/codex/engage-ai-stats-r4-*'
4821675f2ae790d37f8b9529b69bd5310990885f	refs/heads/codex/engage-ai-stats-r4-e2e
4e03c62381a08a5de99597dd9222af8b452a9e0c	refs/heads/codex/engage-ai-stats-r4-gaps
dff91ef1ff37ade7d459e435a9a7470f2e57cb0d	refs/heads/codex/engage-ai-stats-r4-readiness
50c19f9bdf68b6eb4c40483f9ad6a2c72692bbff	refs/heads/codex/engage-ai-stats-r4-remediation
da777a81fc9e7f222707cc35e597dbc14e2cbc3c	refs/heads/codex/engage-ai-stats-r4-verification
Exit 0
~~~

## Round 12 source verification

Each named handoff record was read at the GitHub-verified SHA. The tree at the Round 12 closing record contains the same record blobs. The excerpts preserve the original Markdown verbatim. Resolve relative paths in a quote from its linked source document.

| Handoff | Verified ref | Full head | Committed record blob |
| --- | --- | --- | --- |
| R12-1 | `codex/engage-ai-stats-r12-autopsy` | `38a13572777c8ae7ea9d3d41c785c26001c6dcdc` | [72f7e78c9aee18ce15d09f3f6aaa349e815eb3f0](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md) |
| R12-2 | `codex/engage-ai-stats-r12-manual-entry` | `e60dfc4404fc11a94fa2082beed7264344bb5b4e` | [041f20b3ccaf2ce1654be69f2e32173d934f85c6](https://github.com/eaglevisiondigital/theboss/blob/e60dfc4404fc11a94fa2082beed7264344bb5b4e/engage/video-stats/round12-manual-entry/README.md) |
| R12-3 | `codex/engage-ai-stats-r12-build` | `1365e4a3370acd60ebe60c2f07f861ff8ad0809d` | [aa5f4aabeaf8ccdcafd89ee76f25d6de280c36f3](https://github.com/eaglevisiondigital/theboss/blob/1365e4a3370acd60ebe60c2f07f861ff8ad0809d/engage/video-stats/round12-build/README.md) |
| R12-4 | `codex/engage-ai-stats-r12-acceptance` | `c597741e9607d5402ec84b9fc51b10e249308cb7` | [a49454f9be63aca16bdf9f5eed0cdc4b41873336](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md) |
| R12-5 | `codex/engage-ai-stats-r12-accuracy` | `0abf3ef62f64b06db093157f03bf31b8fd472b80` | [d434f6fbf8316de874c4dfe0869d05f1b463fba5](https://github.com/eaglevisiondigital/theboss/blob/0abf3ef62f64b06db093157f03bf31b8fd472b80/engage/video-stats/round12-accuracy/README.md) |
| R12-6 | `codex/engage-ai-stats-r12-e2e` | `a19bfb040b20befa2bf99bb81b445e92918630bf` | [3df25c69403ee81b8afc62aef10c36354e625dad](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md) |

**ABSENT** from direct readback. Standalone Round 12 task `6b0d68e5` returned HTTP 403. The six committed records supply the final table, issued David list, request decision tables and other evidence quoted below. Task-only text, including any additional verdict or external acknowledgement, remains unavailable to this handoff.

~~~text
$ curl --max-time 12 -sS -o /dev/null -w 'HTTP %{http_code}\n' https://chatgpt.com/codex/tasks/6b0d68e5
HTTP 403
Exit 0
~~~

## Round 12 final conformance as issued

[R12-6 final table](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#final-conformance)

> ## Final conformance
>
> Four component rows are CONFORMS and two are DEVIATES. Accuracy conformance is SYNTHETIC.
>
> | Component | State | Evidence |
> | --- | --- | --- |
> | Ingest | **CONFORMS** | The Round 6 conformance carries through the Round 7–12 source audit. The closing SYNTHETIC game ingested the qualified fixed-view `stats-1` upload beside separate `watch-1` family playback. The integrated suite covers attachment, qualification and scope. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [SYNTHETIC ingest output](console.txt) |
> | OCR | **CONFORMS** | The Round 6 conformance carries through the Round 7–12 source audit. The closing run matched 48/48 SYNTHETIC anchors. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [Source audit](source-audit.txt) · [SYNTHETIC summary](summary.json) |
> | Shots | **DEVIATES** | S1a **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** on the calibrated opaque-jersey and no-prelude controls. S1b **CODE DEFECT, FIXED AND RE-PROVEN** on the stationary-ball attempt. S1c **CODE DEFECT, FIXED AND RE-PROVEN** on labeled overlap and duplicate-roster controls. S2 **PROVEN UNCLASSIFIABLE IN-LANE**, with the original three images and per-image assertions, fixture or seed, rendering target, expected and failed observations required under the **S2 Round 4 Shots replay record**, owned by the Lane 9 Round 4 task-record custodian. [R12-1 item closings](../round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence) · [R12-4 acceptance and S2 record gap](../round12-acceptance/README.md#s2-round-4-shots-replay-record) |
> | Review | **DEVIATES** | V1 **EXTERNAL DEPENDENCY, DEPENDENCY NAMED**, with the BOSS ecosystem lane owning the connected authenticated Engage preview, scoped actors, authorized attached media and durable atomic state. The SYNTHETIC loopback confirmed revision 2, returned revision 2 for replay, rejected stale commands with `409/STALE_RUN`, and recreated at revision 1 and zero audit entries. V2 **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** on 6/6 current SYNTHETIC Chromium checks. Exact Round 4 screenshot reproduction **FAIL**, with historical screenshot slots 1, 2, 3, 4 and 5 each **CANNOT RUN** and their source artifacts assigned to the Lane 9 Round 4 task-record custodian. NETLIFY-CONNECT **PROVEN UNCLASSIFIABLE IN-LANE**, with the exact target, invocation, proxy and network context, complete failure, and proof of relationship to V1 due under **NETLIFY-CONNECT Round 7 incident record**, owned by the Lane 9 Round 7 task-record custodian. Historical host slots 1 and 2 each **CANNOT RUN** without identifiable hosts or endpoints, fixture game, authenticated actors and grants, exact invocation and failure transcript. [V1 interim proof and dependency](../round12-acceptance/README.md#review-v1-connected-host) · [Historical Review screenshot slots](../round12-acceptance/README.md#historical-round-4-review-screenshot-record) · [NETLIFY-CONNECT and host slots](../round12-acceptance/README.md#netlify-connect-round-7-incident-record) |
> | Accuracy | **CONFORMS** | **CONFORMS-SYNTHETIC** confirms and supersedes R11 on the changed integrated line. The SYNTHETIC authored-book grading measured 16/16 each for attempt precision and recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooters, and exact certified rows and period totals. The one-session SYNTHETIC browser median changed from 51.328 s to 50.656 s. The SYNTHETIC manual result and its season aggregation are reported separately from the pilot gates. [Measured R12-5 gates](../round12-accuracy/README.md#measured-categories-and-pilot-gates) · [SYNTHETIC supersession verdict](../round12-accuracy/README.md#verdict) |
> | E2E | **CONFORMS** | The closing SYNTHETIC integrated suite passed 38/38. The byte-identical basketball fixture was ingested and played in full before confirmed review. Draft and certified scores were 16–4 and 16–4. SYNTHETIC OCR was 48/48 and active browser review was 50.606 s. **EXPLAINED NON-REGRESSION**. [Integrated output](integrated-tests.txt) · [SYNTHETIC comparison](summary.json) · [SYNTHETIC action log](reviewer-action-log.json) |

### Item definitions and current controls

[R12-1 item definitions and historical evidence](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence) · [R12-4 verified current controls](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md#carried-item-closings)

> ### Carried item closings
>
> | Item | Closing form | Round 12 SYNTHETIC evidence |
> | --- | --- | --- |
> | S1a | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | Corrected opaque-jersey fixture attributes with calibration and abstains with the no-prelude control. [Current output](records/jersey.txt) |
> | S1b | **CODE DEFECT, FIXED AND RE-PROVEN** | The stationary-ball attempt remains detected at SYNTHETIC 5,000 ms and the footage-only attribution remains null. [Current optical controls](records/s1b.txt) |
> | S1c | **CODE DEFECT, FIXED AND RE-PROVEN** | Both SYNTHETIC jersey tracks keep their identity through overlap and the duplicate-roster case abstains. [Current labeled overlap and duplicate-roster controls](records/s1c.txt) |
> | V2 | **ACCEPTANCE DEFECT, CORRECTED AND RE-PROVEN** | 6/6 SYNTHETIC current contract-bound Chromium cases passed. [Current Chromium output](records/review-browser.txt) |
>
> The SYNTHETIC Shots Chromium acceptance passed 3/3, covering separated qualified sources, unique tracked identity and ambiguous-jersey abstention. See the named artifacts and observed per-check results in the [current-browser output](records/shots-browser.txt).

R12-1 carries the definitions of S1a as the unreadable-jersey assertion, S1b as the missing timestamped attempt, and S1c as optical track continuity and reacquisition. V1 is the connected authenticated Engage Review host check. V2 is the corrected current Review acceptance check. S2 and the historical NETLIFY-CONNECT incident carry their issued definitions below. [R12-1 definitions](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence)

## Round 12 verdict and cause lines as issued

[R12-6 classification objective](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#round-12-classification-objective)

> ## Round 12 classification objective
>
> **ROUND FAILURE.** S2 and NETLIFY-CONNECT each close **PROVEN UNCLASSIFIABLE IN-LANE**. R12-4 routed two named record gaps to their custodians. The Lane 9 Round 4 task-record custodian owns the original three S2 screenshots and case-by-case replay evidence or an equivalent export. The Lane 9 Round 7 task-record custodian owns the timestamped original NETLIFY-CONNECT incident transcript or equivalent export, including the exact preview target, invocation, proxy context, complete error and the connection to V1. [S2 Round 4 Shots replay record](../round12-acceptance/README.md#s2-round-4-shots-replay-record) · [NETLIFY-CONNECT Round 7 incident record](../round12-acceptance/README.md#netlify-connect-round-7-incident-record)
>
> The cause lines carried by R12-1 from the Round 11 record read:
>
> > S2 remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the original Round 4 Shots acceptance files, assertions, seed, render target and failed observations are missing. NETLIFY-CONNECT remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the Round 7 target URL, command, proxy context, raw failure and evidence tying its target to V1 are missing.
>
> Both carried items have the stated closing form. Zero Round 12 pipeline items carry out in an **INCOMPLETE** state. [R12-1 cause lines and closing forms](../round12-autopsy/README.md#r12-1-closing-and-working-map) · [R12-4 named gaps and decision tables](../round12-acceptance/README.md)

The cause lines embedded in R12-6 are historical. The Round 12 closing form is the bold **PROVEN UNCLASSIFIABLE IN-LANE** disposition above.

## Out-of-lane evidence requests as issued

[R12-4 issued routing record](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md#out-of-lane-evidence-requests)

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
>
> ### Historical Round 4 Review screenshot record
>
> **RECORD GAP · Historical Round 4 Review screenshot record.** The Lane 9 Round 4 task-record custodian owns the request. Exact Round 4 screenshot reproduction remains **FAIL** and the original checks remain **NOT RUN**. R12-1 records the historical four failures among five checks with original slot mapping unavailable.
>
> > **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence.
>
> [R12-1 exact per-slot evidence and missing artifact](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#item-definitions-and-lead-item-closing-evidence) · [R11-4 per-slot readback](../round11-acceptance/README.md#historical-round-4-review-checks)
>
> | Original screenshot check | Closing state | Required evidence |
> | --- | --- | --- |
> | Round 4 Review slot 1 | **CANNOT RUN** | Original slot 1 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
> | Round 4 Review slot 2 | **CANNOT RUN** | Original slot 2 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
> | Round 4 Review slot 3 | **CANNOT RUN** | Original slot 3 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
> | Round 4 Review slot 4 | **CANNOT RUN** | Original slot 4 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
> | Round 4 Review slot 5 | **CANNOT RUN** | Original slot 5 image and case record with filename, asserted state, fixture seed, rendering target, capture steps, and expected and observed result. |
>
> | Evidence received | Supported disposition | In-lane step after delivery |
> | --- | --- | --- |
> | Full case materials or faithful executable export, with faithfully reproduced match to the assertion | Historical slot replay **PASS** | Run and record that original comparison individually, retaining its historical state and any verified historical failure mapping. |
> | Full case materials show a reproducible mismatch with a valid, controlling requirement | Historical slot replay **FAIL**, with **CODE DEFECT** if demonstrated in the implementation | Replay the original scope and cite the frozen clause and observed mismatch. |
> | Original screenshot or recorded criterion conflicts with the frozen requirement | **ACCEPTANCE DEFECT** if the original criterion is shown unsound | Document the criterion contradiction and forward any disputed reading to David for ruling. |
> | Original materials identify a missing owner-controlled host, state, or artifact | **EXTERNAL DEPENDENCY, DEPENDENCY NAMED** for the affected slot | Document the exact input, owner, and the replay it enables. |
> | Only individual slot bundles arrive | Replay any fully documented slots and keep **CANNOT RUN** on the remaining slots | Record exactly which assertions and fixtures arrived and the missing fields for each other slot. |
> | No executable historical inputs arrive | Exact reproduction **FAIL**, original checks **NOT RUN** | Carry the current named external dependency. |
>
> The request routes out of Lane 9 via the R12-6 David list. Newly arrived evidence and dispositions belong to the receiving round's committed addendum. The record gap remains open while replay inputs are absent. Current V2 acceptance is tracked by its own executable evidence.
>
> ## Review V1 connected host
>
> **EXTERNAL DEPENDENCY, DEPENDENCY NAMED.** The controlling owner and delivery terms carry from Round 11. [R12-1 V1 readback](https://github.com/eaglevisiondigital/theboss/blob/38a13572777c8ae7ea9d3d41c785c26001c6dcdc/engage/video-stats/round12-autopsy/README.md#round-11-refreshed-acceptance-review-dependency-and-current-controls) · [R11-4 owning dependency](../round11-acceptance/README.md#review-v1-connected-host)
>
> > The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.
>
> The Round 12 SYNTHETIC loopback run refreshes the tested build head. Its quoted output reproduces the Round 11 behavior, including the process-local restart boundary. The connected response, authorization and durability evidence remains outstanding under the same owner. [Round 12 command and output](records/host-local.txt) · [Round 11 output](../round11-acceptance/host-local.txt)
>
> ~~~text
> Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
> Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
> Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
> Exit 0
> ~~~

### Current state of the two lead requests

| Request | Issued state | Owner recorded in Round 12 |
| --- | --- | --- |
| S2 Round 4 Shots replay record | Issued and routed through the R12-6 David list. Pending the evidence identified in the request. External acknowledgement or direct delivery **NOT STATED**. | Lane 9 Round 4 task-record custodian |
| NETLIFY-CONNECT Round 7 incident record | Issued and routed through the R12-6 David list. Pending the evidence identified in the request. External acknowledgement or direct delivery **NOT STATED**. | Lane 9 Round 7 task-record custodian |

Round 13 carries both exact requests and both decision tables. David is the alternate owner where an artifact is David-side, as stated in the Round 13 bundle. The original filename, assertion, seed and observations still have the limits recorded in the source. [R12-6 David list](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#record-gaps-and-artifact-asks)

## David-supplied build closing states as issued

[R12-6 closing states](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#david-supplied-build)

> ## David-supplied build
>
> | Product direction | Closing state | Evidence |
> | --- | --- | --- |
> | (a) Scorekeeper Confirm | **BUILT AND PROVEN SYNTHETICALLY** | The owning-team Game Center surface accepts `+1`, `+2` and `+3`, linked add and take-away corrections, and roster-number shooter confirmation. The preserved SYNTHETIC fixture proves MATCHED, VALUE CONFLICT, SHOOTER CONFLICT, SCOREKEEPER ONLY and AI ONLY. Round 12 verified the carried source and fixtures byte for byte. [R12-3 scorekeeper record](../round12-build/README.md#scorekeeper-confirm-and-team-setup) |
> | (b) Team setup | **BUILT AND PROVEN SYNTHETICALLY** | The owning-team setup binds home and guest to the game and its roster revisions. The SYNTHETIC duplicate jersey `11` fixture resolves home to `cedars-11` and guest to `creek-11` by selecting the team from jersey color before number lookup. Ambiguous or missing evidence remains unattributed. [R12-3 setup record](../round12-build/README.md#scorekeeper-confirm-and-team-setup) |
> | (c) AI autonomy and framing | **BUILT AND PROVEN SYNTHETICALLY** | The structured observation layer proves SYNTHETIC value, ruling and draft points at 6/6 each. Two-point, three-point, free-throw and indeterminate values are exercised alongside counted, waved-off and unresolved rulings. The referee-signal vocabulary covers counted and waved-off baskets plus optional foul reports. Raw-pixel recognition and direct display of the autonomy judgment in the inherited Review UI remain named specification remainders. R12-5 verified the scorer's table amendment in the intake. [R12-3 SYNTHETIC proof and remainders](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) · [R12-5 framing confirmation](../round12-accuracy/readiness.md) |
> | (d) Optional fouls | **BUILT AND PROVEN SYNTHETICALLY** | The optional authenticated foul event is present and exercised with roster identity. The SYNTHETIC scoring browser scenario also completes with foul events omitted. Structured referee-report input includes jersey `00`. [R12-3 optional foul evidence](../round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls) |
> | (f) Manual entry | **BUILT AND PROVEN SYNTHETICALLY** | The game-keyed no-video contract stores jersey-resolved shooting stats and optional fouls with `MANUAL ENTRY` provenance. SYNTHETIC owning-team coach, administrator and listed parent-admin submissions each became official at 9–4. A player and an unlisted parent were denied `FORBIDDEN_ROLE` and the opposing coach was denied `FORBIDDEN_TEAM_SCOPE`. A linked administrator correction changed the SYNTHETIC result to 8–4 and SQLite restart preserved both revisions and actor roles. The SYNTHETIC season totaled 24–8 from AI-confirmed 16–4 and MANUAL ENTRY 8–4, with per-game sources retained on team and player totals. The video adapter also accepts the distinct scorekeeper-confirmed label. [SYNTHETIC contract and proof](../round12-manual-entry/README.md#synthetic-proof) · [SYNTHETIC browser and restart evidence](../round12-manual-entry/browser-proof.json) |
>
> The verified presentation attachment now supports the source comparison for the carried Game Center preview. Shared colors, type and panel hierarchy match. R12-3 records the standalone preview's neutral border color and separate team score cards as deviations from the simulation's shared score header, sidebar and surrounding season context. [Presentation proof](../round12-build/README.md#presentation-and-agreement)

### R12-3 detailed carry and original outputs

[R12-3 carried build proof](https://github.com/eaglevisiondigital/theboss/blob/1365e4a3370acd60ebe60c2f07f861ff8ad0809d/engage/video-stats/round12-build/README.md)

> | David-supplied item | Inherited state | R12-3 closing state and evidence |
> | --- | --- | --- |
> | (a) Scorekeeper Confirm | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. The same Game Center scoring and corrections paths and all five mutual-verification states carry on the unchanged source. The supplied simulation can now be compared by its verified receipt. [R11-2 scoring contract and proof](../round11-scorekeeper/README.md) · [Presentation comparison](presentation.txt) |
> | (b) Team setup | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. The same scoped pregame setup, jersey-color-first attribution and both sides of the duplicate-number fixture carry. [R11-2 setup and roster contract](../round11-scorekeeper/README.md#game-binding-and-pregame-setup) · [SYNTHETIC proof](../round11-scorekeeper/proof.json) |
> | (c) AI autonomy | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY** for the structured-observation layer. The shot-value, officiating and points results carry. Raw-pixel recognition and direct rendering on the inherited Review screen remain the named specification remainders below. [R11-3 contract and proof](../round11-autonomy/README.md) · [SYNTHETIC integrated bridge](../round11-acceptance/interop.txt) |
> | (d) Fouls optional | BUILT AND PROVEN SYNTHETICALLY | **BUILT AND PROVEN SYNTHETICALLY**. The optional scorekeeper foul event and structured referee-report observation are present and proven. The scoring flow and the autonomy cases succeeded with foul evidence omitted. [SYNTHETIC scorekeeper ledger](../round11-scorekeeper/proof.json) · [SYNTHETIC browser without a foul](../round11-scorekeeper/browser.txt) · [SYNTHETIC autonomy checks](../round11-autonomy/proof.json) |
>
> ## Scorekeeper Confirm and team setup
>
> The owning-team permission checks precede setup, reading and scoring. A trusted Engage game binding supports setup before a stats source exists. The Game Center controls accept `+1`, `+2` and `+3`, add and take away points through linked corrections, and confirm the shooter against the selected team's roster. Unconfirmed scores retain a null identity. The scorekeeper journal carries provisional entries and separate harness labels. Official video stats still require the human Review certification path. [Contract and controls](../round11-scorekeeper/README.md#game-binding-and-pregame-setup) · [Implementation](../round11-scorekeeper/scorekeeper.mjs)
>
> The committed SYNTHETIC proof records `"permissions": "PASS"`, `"pregameWithoutStatsSource": "PASS"`, nine events and nine labels, including a linked add, a linked take-away, a later shooter confirmation and an unconfirmed shot. Its separate labeled-grade sample includes intentional value and shooter disagreements. The committed SYNTHETIC Chromium record confirms the authenticated desktop controls, stacked mobile team cards and a visible made-but-waved-off case with zero draft points. [SYNTHETIC command and output references](../round11-scorekeeper/README.md#synthetic-proof) · [SYNTHETIC full ledger and grading](../round11-scorekeeper/proof.json) · [SYNTHETIC Chromium output](../round11-scorekeeper/browser.txt)
>
> | SYNTHETIC mutual-verification state | Archived scorekeeper event | Archived AI event | Matched evidence |
> | --- | --- | --- | --- |
> | MATCHED | `sk-2` | `ai-match` | Same shooter and value on the same team. |
> | VALUE CONFLICT | `sk-6` | `ai-value` | Same shooter and different values. |
> | SHOOTER CONFLICT | `sk-7` | `ai-shooter` | Same value and different roster identities. |
> | SCOREKEEPER ONLY | `sk-8` | — | The unconfirmed shooter has no assigned counterpart. |
> | AI ONLY | — | `ai-missing-score` | The AI candidate has no assigned counterpart. |
>
> Team setup binds the designated home and guest teams to canonical game sides and the pinned roster revisions. The proof resolves SYNTHETIC home jersey `11` to `cedars-11` and SYNTHETIC guest jersey `11` to `creek-11` using the declared jersey color before the roster lookup. Missing color, missing number, unknown color and a number duplicated within one roster all return null. [SYNTHETIC reconciliation and attribution output](../round11-scorekeeper/proof.json)
>
> ## AI autonomy, referee signals and optional fouls
>
> The additive autonomy adapter derives value independently from release and calibrated court observations. Its outcome uses officiating cues or the specified restart and OCR evidence. The historical SYNTHETIC structured-observation proof records agreement of **6/6** for value, **6/6** for basket ruling and **6/6** for draft points. The evidence uses an independently authored SYNTHETIC reference embedded in the fixture for the comparison. [SYNTHETIC proof command and fixture provenance](../round11-autonomy/README.md#synthetic-proof) · [SYNTHETIC machine output](../round11-autonomy/proof.json)
>
> | SYNTHETIC fixture time | Value | Officiating result | Draft points |
> | ---: | --- | --- | ---: |
> | 1,200 ms | 2, inside the arc | COUNTED | 2 |
> | 2,800 ms | 3, outside the arc | COUNTED | 3 |
> | 4,400 ms | 1, administered free throw | COUNTED | 1 |
> | 6,000 ms | INDETERMINATE, unreadable boundary | UNRESOLVED | 0 |
> | 7,600 ms | 3, outside the arc | WAVED OFF | 0 |
> | 9,200 ms | 2, inside the arc | UNRESOLVED | 0 |
>
> The structured signal vocabulary covers `BASKET COUNTED`, `BASKET WAVED OFF` and optional `FOUL REPORT`. The SYNTHETIC proof emits scoring and waved-off gestures plus a foul report with jersey digits `00`. It also checks that conflicting evidence leaves the ruling unresolved, a dead-ball continuation can establish a waved-off ruling, and omitting a foul preserves shot decisions. A physical make waived off stays in the review queue with zero draft points. The authorized Review API shows that case and permits the human to exclude it. The separate SYNTHETIC bridge delivered six autonomy events to scorekeeper reconciliation. Its counted three-pointer matched and its waved-off make remained AI ONLY at zero points. [SYNTHETIC signal and review output](../round11-autonomy/proof.json) · [SYNTHETIC interoperation output](../round11-acceptance/interop.txt)
>
> The open specification remainder is pixel-level recognition of release context, referee arms, hands and digits, and game restarts. Proof needs a timestamped fixed, elevated, wide-view sequence with independently labeled release context, readable and obscured gestures, counted and waved-off baskets, rule variants and ambiguous restarts. Optional foul exercises additionally need readable jersey digits and independent team cues for attribution. The committed framing amendment adds the scorer’s table reporting area to the fixed view holding all ten players and is already present in the Round 11 reissued intake. R12-5 owns confirmation of that incorporation. [Referee-signal specification](../round11-autonomy/README.md#referee-signal-observations) · [Framing amendment](../round11-autonomy/framing-amendment.md) · [Reissued intake](../round11-accuracy/readiness-pack/intake-for-david.md)
>
> Direct rendering of the human-readable autonomy judgment in the inherited Phase 1 Review screen remains a preview integration remainder. The existing SYNTHETIC evidence covers its authorized review projection and an actual exclude command, and separately covers the rendered judgment in the additive scorekeeper Game Center. Closing the inherited-screen remainder would require a browser run on that screen showing a pending waved-off basket and zero draft points, then checking the resulting review entry and official score after its exclusion. [Review projection proof](../round11-autonomy/proof.json) · [Game Center rendering proof](../round11-scorekeeper/browser.txt)
>
> The optional scorekeeper event is present in the authenticated event endpoint and the SYNTHETIC ledger as `sk-9`, scoped to its roster identity. The Game Center scoring browser scenario completed without a foul. The optional structured referee-report input leaves scoring decisions independent of foul availability. [Scorekeeper event contract](../round11-scorekeeper/README.md#scorekeeper-event-family) · [SYNTHETIC ledger](../round11-scorekeeper/proof.json) · [SYNTHETIC omission checks](../round11-scorekeeper/browser.txt)

[R11-2 original SYNTHETIC proof and output links](https://github.com/eaglevisiondigital/theboss/blob/bf1da6fafa8f3c9ed9a9d3974ff1c807778fb9b1/engage/video-stats/round11-scorekeeper/README.md#synthetic-proof)

> ## SYNTHETIC proof
>
> ```sh
> node engage/video-stats/round11-scorekeeper/proof.mjs
> PLAYWRIGHT_MODULE=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs node engage/video-stats/round11-scorekeeper/browser-proof.mjs
> sha256sum engage/video-stats/round11-scorekeeper/synthetic-game.json
> ```
>
> - SYNTHETIC fixture SHA-256 `7ee3a8253751caaa9448da8930c6eb76660de32755f5245563d77609904a59f4`. [Game script](synthetic-game.json)
> - SYNTHETIC proof exits successfully with `"permissions": "PASS"`, `"pregameWithoutStatsSource": "PASS"`, nine timestamped events and nine separately sourced labels. The stream includes add `sk-3` and take-away `sk-4`, both linked to `sk-2`, shooter confirmation `sk-5`, unconfirmed score `sk-8`, and optional foul `sk-9`. The provisional total is 4–4. [Complete event stream and labeled store output](proof.json)
> - SYNTHETIC reconciliation produces five of five states. The recorded pairs are `sk-2 / ai-match` **MATCHED**, `sk-6 / ai-value` **VALUE CONFLICT**, `sk-7 / ai-shooter` **SHOOTER CONFLICT**, `sk-8` **SCOREKEEPER ONLY** and `ai-missing-score` **AI ONLY**. Both of two color-resolved #11 cases return their distinct roster identities. Four unreadable or ambiguous controls remain null. [Full proof](proof.json)
> - SYNTHETIC labeled grading deliberately finds a value conflict and a different shooter conflict. The output is `"basis": "scorekeeper-confirmed"`, nine labels, three paired confirmed scores, two of three shot values correct and two of three shooter identities correct. This is a separate new-scope harness measurement. [Full proof](proof.json)
> - SYNTHETIC Chromium proof exercises both widths, the real authenticated HTTP command path, eight events and eight labels without the optional foul, and an incoming made-but-waved-off event rendered with zero draft points. [Browser command output](browser.txt)
>
> The layered path requires no Phase 1 contract changes. Real accuracy remains at 0/7 checks, awaiting David's Calvary game film, independent stat book and timed human review.

R12-3 carries the effective five reconciliation dispositions, including the exact match, value conflict, shooter conflict, scorekeeper-only and AI-only outcomes. Explicit transitions for an AI draft event corrected and confirmed by a scorekeeper in one complete synthetic game are **ABSENT** from the R12-3 runtime proof. The current evidence shows case-based pairing, a deliberately conflicting label grade and an additive Game Center session. The separate inherited Review-screen rendering and raw-pixel recognition remainders remain at their already stated specification boundary. [R12-3 scope and output](https://github.com/eaglevisiondigital/theboss/blob/1365e4a3370acd60ebe60c2f07f861ff8ad0809d/engage/video-stats/round12-build/README.md#ai-autonomy-referee-signals-and-optional-fouls)

### R12-2 manual-entry contract and executed proof

[R12-2 layered contract and SYNTHETIC proof](https://github.com/eaglevisiondigital/theboss/blob/e60dfc4404fc11a94fa2082beed7264344bb5b4e/engage/video-stats/round12-manual-entry/README.md#layered-contract)

> ## Layered contract
>
> [Manual service](manual-entry.mjs) accepts the frozen organization and game envelope and reads the game through the trusted server `lookupGame` callback. The host passes the principal ID resolved from authentication. The server `roleAssignments` callback returns current grants by that ID. Each read and command requires a trusted `administrator` or `coach` assignment matching both the game's organization and its owning team. A listed parent administrator uses the same assignment check. Commands supply jersey numbers and stats and gain no authority from their supplied properties.
>
> David's rule is issued in the [committed Round 11 charter](../round11-acceptance/manual-no-video-charter.md#david-supplied-product-direction).
>
> > Permission rule: manual entry is available only to an administrator or a coach. Exception: where an individual parent or a group of parents uses Boss Engage without a coach or admin, a parent is listed as admin and holds that ability.
>
> The complete original submission requires an explicit roster line for each side. Each submitted line resolves one unique roster identity by jersey number and side and stores the roster revision, player ID, and team ID. Lines carry the six frozen shooting counts `FGM`, `FGA`, `3PM`, `3PA`, `FTM`, and `FTA`. Points are derived from made shots. Team rows derive from those identities' totals. A foul count can be supplied. Blank foul cells stay absent, and team records carry stated and total line counts for foul coverage.
>
> An accepted submission is official immediately with `MANUAL ENTRY` provenance, the organization and game key, the no-video basis and the active revision. The correcting actor selects the active entry behind one player line, enters the replacement counts and supplies a reason. The authoritative journal stores the submitting or correcting actor ID, scoped role, timestamp, game/roster binding, and prior entry ID for corrections. A command must carry the expected active record revision and the game revision. A stale game or roster binding prevents a lookup from reassigning historical stats. A repeat of the identical command by the same already authorized principal is idempotent. A revision check at append time prevents competing writes from creating a fork. The record family carries shooting stats rather than events, labels, media timestamps or clips.
>
> [Season aggregation](season.mjs) consumes one active official result per organization/game key. A certified video box score enters through the additive `confirmedVideoResult` adapter with explicit `AI-confirmed` or `scorekeeper-confirmed` provenance from its trusted caller. Manual records preserve `MANUAL ENTRY` through the same game-keyed interface. The adapter keeps each certified team's existing total, including any team-only contribution. Season, team, and player outputs preserve per-game counts and provenance, with links to the manual entry IDs, so every game contribution can be traced. Cross-organization results and duplicate official game keys are rejected. Reported foul sums describe only the available counts. Automatic replacement after video appears is part of David's outstanding decision.
>
> ## SYNTHETIC proof
>
> The named [no-video fixture](synthetic-games.json) has SHA-256 `da5d35a0c9dd63f9b9942c9388fae89dfb96de5d536757ab8550d8a99a294a58`. The video input to the aggregation is the independently certified [canonical Round 11 synthetic game record](https://github.com/eaglevisiondigital/theboss/blob/3c010bee7c2d8ea418ab2c64a6dabab9ef4fe3bc/engage/video-stats/round11-e2e/confirmed-box-score.json), keyed to media SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. It was built from the same video bytes as the closing comparison. The proof can also read a fresh canonical run by passing its records directory.
>
> ```text
> node engage/video-stats/round12-manual-entry/prove.mjs
> node engage/video-stats/round12-manual-entry/browser-proof.mjs
> ```
>
> The commands emitted the full [SYNTHETIC calculation and permission proof](proof.json) and [SYNTHETIC Chromium and SQLite restart proof](browser-proof.json).
>
> ```text
> SYNTHETIC complete game by coach: official, MANUAL ENTRY, 9–4
> SYNTHETIC complete game by administrator: official, MANUAL ENTRY, 9–4
> SYNTHETIC complete game by parent listed as administrator: official, MANUAL ENTRY, 9–4
> SYNTHETIC manual-2 by administrator corrects manual-1 by coach: 8–4
> SYNTHETIC player and unlisted parent on the coached team: FORBIDDEN_ROLE
> SYNTHETIC opposing coach: FORBIDDEN_TEAM_SCOPE
> SYNTHETIC existing inaccessible or unqualified video: NO_VIDEO_REQUIRED
> SYNTHETIC season: 24–8; AI-confirmed 16–4, MANUAL ENTRY 8–4
> SYNTHETIC shared away player a1: 8 points; AI-confirmed 4, MANUAL ENTRY 4
> SYNTHETIC Chromium: desktop 1280 px entry, mobile 390 px correction, no page overflow
> SYNTHETIC SQLite restart: restored manual-1 and manual-2 with their actors and correction link
> ```

R12-2 proves the opposing coach denial and a separate out-of-organization administrator denial. A same-organization opposing administrator case is **ABSENT** from the recorded proof. The executed aggregate uses the canonical certified game as `AI-confirmed` plus the manual game as `MANUAL ENTRY`. R12-2 asserts the adapter can produce a `scorekeeper-confirmed` result. An executed aggregation including that label is **ABSENT**. [SYNTHETIC proof driver](https://github.com/eaglevisiondigital/theboss/blob/e60dfc4404fc11a94fa2082beed7264344bb5b4e/engage/video-stats/round12-manual-entry/prove.mjs)

### Manual-entry CONTRACT CHANGE FLAGGED disposition

[R12-2 flag and disposition](https://github.com/eaglevisiondigital/theboss/blob/e60dfc4404fc11a94fa2082beed7264344bb5b4e/engage/video-stats/round12-manual-entry/README.md#contract-change-flagged--round-11-disposition-carried-verbatim)

> ## CONTRACT CHANGE FLAGGED · Round 11 disposition carried verbatim
>
> The layered implementation above leaves the frozen Phase 1 source, timeline and official/video output contracts in place. The [Round 11 flag](https://github.com/eaglevisiondigital/theboss/blob/3ae53b80f832578444f87eb452357e9c00895e12/engage/video-stats/round11-acceptance/manual-no-video-charter.md#frozen-clauses-and-changes-needed) governs the remaining David decision. No additional Phase 1 clause alteration was needed for the layered result.
>
> > | Contract | Current clause and proposed change |
> > | --- | --- |
> > | Game and source | Phase 1 requires a qualified fixed-view stats source and a watch source. The video Review run derives the owning team from that stats source. Add a distinct manual-no-video game stats path whose owner comes from the trusted Engage game binding and whose eligibility is checked server-side for that specific game. A game with existing video remains outside this path, including when its video is inaccessible or its stats feed is unqualified. [Frozen game and roster validator](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L16-L56) · [Frozen Review run creation](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L53-L76) |
> > | Timeline and provenance | The v1 event requires a source ID, media time within the source segment and a model or reviewer origin. Even a manual scoreboard anchor is media-bound. Add a separate game-keyed human-entry record and correction contract with explicit manual-no-video provenance, actor, time of entry, team, roster identity where applicable and revision. Use actual game timing when supplied and leave unavailable timing absent. The record carries no invented footage, media timestamp, OCR anchor or clip. [Frozen event, anchor and review-command validators](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L100) · [Frozen Review add path](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L140-L168) |
> > | Official output and season totals | The v1 official box score comes from confirmed events and a coverage-reviewed, exact-score video certification. Add a game-keyed official manual result with the same roster and team-total integrity, explicit manual-no-video provenance, and auditable correction revisions. Season aggregation needs one active official result per game. Count eligible official manual results once and define replacement when video later becomes available so the season never counts both versions. Preserve video review, human certification, qualified-source and clip rules on the video path. [Frozen certification](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L129-L139) · [Frozen official snapshot and revision](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L171-L189) · [Frozen score reduction and output](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/box-score.mjs#L23-L55) |
> >
> > David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

The flag is included in the issued R12-6 David list below. R12-2 implemented the new layered game-keyed record family. The Phase 1 contract decision remains open. [Governing clause and decision text](https://github.com/eaglevisiondigital/theboss/blob/3ae53b80f832578444f87eb452357e9c00895e12/engage/video-stats/round11-acceptance/manual-no-video-charter.md#decision-requested) · [Issued David list](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#david-list)

## Ten-run comparison and verdict as issued

[R12-6 ten-run comparison](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#ten-run-comparison)

> ## Ten-run comparison
>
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
> | R12 closing | 16–4 | 16–4 | 48/48 | 50.606 s | [R12-6](summary.json) |
>
> The Round 2 value of 16–4 in the bundle is the SYNTHETIC certified score. The archived R2-3 draft shows 16–3. The R2 and R3 SYNTHETIC drafts each missed the same made away free throw, `truth-11`, at 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored the event in both certified sheets. The later setup combines ball positions derived from footage with the established fixture calibration to draft it as `draft-shot-31000`. [Archive readback](archived-runs.txt) · [R5-6 event comparison](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)
>
> **EXPLAINED NON-REGRESSION.** The Round 12 SYNTHETIC video run retains the SYNTHETIC scores and OCR coverage issued in Round 11 and the later comparison records. The reviewed and drafted ledgers contain the same scoring, player and timing facts. [SYNTHETIC event reconciliation](summary.json)
>
> | SYNTHETIC equivalent replacement | Draft ID | Certified ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
> | --- | --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
> | Delete via Exclude and re-add | `draft-shot-5000` | `8271a881-f6c5-49a7-a4dc-fb5846626451` | 5000 ms | 1 | 246000 ms | away | `a1` | 3 | missed |

## Remainder list and complete David list as issued

[R12-6 carry-in and remaining evidence](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#carry-in-accounting-and-remaining-evidence) · [R12-6 complete David list](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#david-list)

> ## Carry-in accounting and remaining evidence
>
> The final table accounts for (i) S2, (ii) NETLIFY-CONNECT, (iii) the historical Review checks, (iv) the carried S1a/S1b/S1c/V2 results, (v) the Review row and V1, and (vi) accuracy. The register below accounts for the other numbered carry-ins. The David-supplied build section contains the item-level verdicts for (viii) and (ix).
>
> | Carry-in | Closing disposition and owner | Evidence |
> | --- | --- | --- |
> | (vii) Calvary readiness pack | **CLASSIFIED**. The amended intake, grading runbook, timed review and SYNTHETIC-VS-SYNTHETIC dry run are **PRESENT AND COMMITTED**. The pack index is **NOT FINAL** because it omits the four required pilot gate lines beside the parts. The authorized confirmation preserved the issued pack and dry run. R12-5 verified the scorer's table amendment word for word. David owns carrying the material and tester offer personally. | [R12-5 readiness confirmation](../round12-accuracy/readiness.md) |
> | (viii) David-supplied carry-forward | [Scorekeeper Confirm, team setup, AI autonomy and optional fouls](#david-supplied-build) | [R12-3 record](../round12-build/README.md) |
> | (ix) David-supplied manual entry | [Manual entry](#david-supplied-build), with the frozen Phase 1 decision carried in the David list | [R12-2 record](../round12-manual-entry/README.md) |
> | (x) R6-4 gap dispositions | **CLASSIFIED, RESOLVED SYNTHETICALLY** for the motion-shutter observation, with an **EXTERNAL DEPENDENCY** on representative court motion, lighting changes and occlusion, owned by the Boss Stats pipeline owner for validation. **EXTERNAL DEPENDENCY** on the connected Review host, owned by the BOSS ecosystem lane under V1. **EXTERNAL DEPENDENCY** on the YouTube link. The Engage channel integration owner supplies authorized metadata and a connected-channel sample, the preview environment owner supplies outbound API, player and media access, and the Engage media adapter owner supplies authorized matching decoder bytes. | R6-4 recovered eight SYNTHETIC luminance observations during 31,000–31,700 ms and increased SYNTHETIC draft attempts from 15 to 16 with no supplied player or release observations. The recovered event remained pending with null team and player. The R6-4 loopback proved scoped review and game-keyed certification. Its historical YouTube evidence recorded `YOUTUBE_LOOKUP_UNAVAILABLE`, CONNECT HTTP 403, `playbackEstablished:false` and `STATS_MEDIA_UNAVAILABLE`. Its controlled decoder produced 15 SYNTHETIC events and 48 SYNTHETIC OCR anchors for the probe game. [R6-4 evidence](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md) |

> ## David list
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
> ## Real accuracy gate
>
> **0/7 real checks.** Real accuracy proof waits on David's Calvary film, an independent human stat book, and a timed human review of that game. All three remain outstanding. Every Round 12 handoff proceeded without those inputs. The Round 12 measurements apply to the SYNTHETIC fixture and browser workflow. [R12-5 real-evidence gate](../round12-accuracy/README.md)

R12-4 carries zero criterion findings, and the R12-6 list includes the contract flag and both evidence requests. The separately listed historical Review host slots sit under the NETLIFY-CONNECT item. [R12-4 findings](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md#findings-for-david) · [Recorded host slots](https://github.com/eaglevisiondigital/theboss/blob/a19bfb040b20befa2bf99bb81b445e92918630bf/engage/video-stats/round12-e2e/README.md#netlify-connect-round-7-incident-record)

## SYNTHETIC accuracy verdict and readiness as issued

[R12-5 measured gates](https://github.com/eaglevisiondigital/theboss/blob/0abf3ef62f64b06db093157f03bf31b8fd472b80/engage/video-stats/round12-accuracy/README.md#measured-categories-and-pilot-gates) · [R12-5 verdict and supersession](https://github.com/eaglevisiondigital/theboss/blob/0abf3ef62f64b06db093157f03bf31b8fd472b80/engage/video-stats/round12-accuracy/README.md#verdict)

> ## Measured categories and pilot gates
>
> Every measurement in these tables is **SYNTHETIC**, with the fixture author's book as the reference.
>
> | Category | SYNTHETIC measurement |
> | --- | --- |
> | Attempt matching | 16/16 precision (100.0%), 16/16 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
> | Make matching | 12/12 precision (100.0%), 12/12 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
> | OCR scoreboard synchronization | 48/48 precision (100.0%), 48/48 recall (100.0%), F1 100.0%. 0 false positives and 0 false negatives. |
> | Draft shooter attribution | 8/8 identifiable matched attempts correct (100.0%). The draft had 8 unattributed attempts. |
> | Scoring-play coverage | 12/12 matched (100.0% recall). |
> | Score reconciliation | Draft 16–4, certified 16–4, expected 16–4. Certified minus expected 0–0. |
> | OCR confidence | 48 anchors, minimum 0.881630, median 0.961894, maximum 0.965570. |
>
> | Pilot gate | Threshold | SYNTHETIC measurement | Verdict |
> | --- | --- | --- | --- |
> | Shot-attempt precision and recall | Both ≥95% | 100.0% precision and 100.0% recall | **PASS** |
> | Shooter attribution | ≥95% on identifiable matched attempts | 8/8, 100.0% | **PASS** |
> | After-review agreement | Exact team, player, and team-only v1 rows and period totals | 0 differing rows, exact period totals | **PASS** |
> | Median active review | ≤300,000 ms | 50,656 ms across one agent-operated Chromium session | **PASS** |
>
> The SYNTHETIC session logged 27 review commands and 48,000 ms of full playback. The SYNTHETIC schedule-matched diagnostic paired 48/48 draft anchors and 48/48 book anchors. The SYNTHETIC event-time diagnostic paired 4/48 draft anchors and 4/16 book anchors. Those diagnostic books use committed Round 5 certified events and either the fixture clock schedule or event-time anchors. Their distinct cadences account for the different match counts. [SYNTHETIC authored grade](synthetic-authored-grade.json) · [SYNTHETIC diagnostic grades](synthetic-scheduled-grade.json) · [SYNTHETIC event-time grade](synthetic-grade.json) · [SYNTHETIC period reconciliation](periods.txt) · [SYNTHETIC reviewer action log](reviewer-action-log.json)
>
> ```json
> {"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":50656,"officialScore":{"home":16,"away":4}}
> {"evidence":"SYNTHETIC","book":"synthetic-authored","activeReviewMs":50656,"reference":{"attempts":{"matched":16,"draftCount":16,"humanCount":16,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"makes":{"matched":12,"draftCount":12,"humanCount":12,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"scoreSync":{"matched":48,"draftCount":48,"humanCount":48,"falsePositives":0,"falseNegatives":0,"precision":1,"recall":1,"agreement":1},"shooterAttribution":{"identifiableMatched":8,"correct":8,"accuracy":1},"exactAfterReview":{"exact":true,"differences":[]}}}
> ```

> ## Verdict
>
> **CONFORMS-SYNTHETIC.** The Round 12 replay confirms and supersedes the Round 11 SYNTHETIC verdict on the changed integrated line. The two rounds measured the same 16/16 attempt precision, 16/16 attempt recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooter attributions, and exact certified rows. The one-session SYNTHETIC browser median moved from 51,328 ms in Round 11 to 50,656 ms in Round 12. Both sessions included full playback. [Round 11 SYNTHETIC authored grade](https://github.com/eaglevisiondigital/theboss/blob/af4f82c6a160ab22b8c652e69eece8d3a370ac02/engage/video-stats/round11-accuracy/synthetic-authored-grade.json) · [Round 12 SYNTHETIC authored grade](synthetic-authored-grade.json)
>
> Real accuracy stands at **0/7 real checks**. The gate is David's Calvary film, an independent human stat book, and a timed human review. All three remain outstanding. The real pilot median is **NOT MEASURED** pending the timed human review. The run grades SYNTHETIC records only. Confirmed scorekeeper taps can supply separately sourced real-game labels once those labels exist. [Calvary readiness confirmation](readiness.md)

[R12-5 part-by-part readiness confirmation](https://github.com/eaglevisiondigital/theboss/blob/0abf3ef62f64b06db093157f03bf31b8fd472b80/engage/video-stats/round12-accuracy/readiness.md)

> # Boss Stats Round 12 · Calvary readiness confirmation
>
> Boss Stats is a basketball development preview and a planned Boss Engage add-on. The scorer's table framing amendment is David-supplied product direction.
>
> Round 6 published the source pack on `codex/engage-ai-stats-r6-readiness` at `aec8d64a1e8d0775b54094e0b4d671a3f03aae1a`. Round 8 established the parts on `codex/engage-ai-stats-r8-accuracy` at `4c6b993bd4192ccd524693b130beae219de3e0d8`, Round 9 confirmed them at `7e3cf9b186a2c9bb94892d0d3bf2bf7a613799d3`, and Round 10 confirmed them again at `261743d774c2db12d681f0c7c467a7ee95a6846c`. Round 11 reissued the pack at `03f6194797e71a4f968718efd91425a83bfa053a` on `codex/engage-ai-stats-r11-accuracy`, verified at the branch head `af4f82c6a160ab22b8c652e69eece8d3a370ac02`. I verified ancestry and tree equality between the reissue and that branch head. The committed byte-comparison script verified that the reissue changes the intake only, with the exact addition below. [R11-5 reissue record](../round11-accuracy/readiness.md) · [R12 verification command output](readiness-verification.txt)
>
> ## Framing amendment
>
> > the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.
>
> This wording appears verbatim under **Game and film** in the committed intake. The optional foul-report capability retains its Round 11 scope. [Framing authority at `fc8c12b`](https://github.com/eaglevisiondigital/theboss/blob/fc8c12b9876b2e750bf62cef0e0003922cbcf6cf/engage/video-stats/round11-autonomy/framing-amendment.md) · [Amended intake at `03f6194`](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/intake-for-david.md#game-and-film)
>
> ## Part-by-part confirmation
>
> The part references point to the verified Round 11 reissue on `codex/engage-ai-stats-r11-accuracy` at `03f6194797e71a4f968718efd91425a83bfa053a`. The percentages and timing below are pilot thresholds.
>
> | Part | Verdict | Confirmed contents and relevant pilot thresholds |
> | --- | --- | --- |
> | Intake spec | **PRESENT AND COMMITTED** | Blob `b7c47ffef24fff687223720d427687d3ec25e1b7`. Defines full-game fixed, elevated, wide coverage and incorporates the exact framing amendment. Accepts playable MP4, WebM, QuickTime MOV or completed connected-channel YouTube with authorized access to the same bytes. The independent human book is completed before the draft is opened. It supplies time-aligned attempts and makes by shot value, identifiable roster attribution or team-only status, score and clock anchors, period totals, and reconciled team and player subtotals. **Thresholds** are at least 95% shot-attempt precision and recall, at least 95% correct shooter attribution on identifiable matched attempts, and exact after-review agreement. [Intake](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/intake-for-david.md) |
> | Grading runbook | **PRESENT AND COMMITTED** | Blob `170826bade18f082df2a305b6f387debf4c331d4`. Provides commands for pinning the checkout, attaching film and freezing the draft, building an independent reference, reviewing, exporting certified results and timings, and invoking `accuracy.mjs --post-game` plus period reconciliation. **Thresholds** are at least 95% shot-attempt precision and recall, at least 95% correct shooter attribution on identifiable matched attempts, exact after-review agreement, and median active review of five minutes or less. [Runbook](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/grading-runbook.md) |
> | Timed review session | **PRESENT AND COMMITTED** | Intake blob `b7c47ffef24fff687223720d427687d3ec25e1b7` retains the original session directions byte for byte. Runbook blob `170826bade18f082df2a305b6f387debf4c331d4` retains the export procedure. The owning-team human scorekeeper works the original draft cold and logs confirm, correct, delete via Exclude, and add. The audit, official result, and active intervals use the same game ID. **Threshold** is median active review of five minutes or less. [Intake timing](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/intake-for-david.md#timed-human-review) · [Runbook procedure](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/grading-runbook.md#3-review-and-export) |
> | Dry run | **PRESENT AND COMMITTED** | Blob `ed61293ab9d16442e392ca3bdf63e382f42282e5` retains the pinned pipeline, input hash, commands, **SYNTHETIC-VS-SYNTHETIC** outputs and browser timing. Both book paths exercise the measures for all four thresholds. Those require at least 95% shot-attempt precision and recall, at least 95% correct shooter attribution on identifiable matched attempts, exact after-review agreement, and median active review of five minutes or less. [Dry run](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/dry-run.md) |
> | Pack index | **NOT FINAL** | Blob `95002ab0a27e320635c19b21158ddb541fad18f7` links the committed parts, states the evidence gate, and still omits its required inline pilot thresholds beside the parts. Those missing lines are the shot-attempt precision and recall threshold, the identifiable matched shooter attribution threshold, exact agreement after review, and the median active review threshold. [Pack index](https://github.com/eaglevisiondigital/theboss/blob/03f6194797e71a4f968718efd91425a83bfa053a/engage/video-stats/round11-accuracy/readiness-pack/README.md) |
>
> The amended intake, grading runbook, timed review procedure and dry run are **PRESENT AND COMMITTED**. The index remains the sole **NOT FINAL** part because its text omits the four inline gates. Its closing paragraph still carries the Round 6 readiness statement. The later Round 11 reissue records the outstanding index gap and landed exactly in that form. This handoff confirms it and preserves the issued pack and dry run. David carries the material and tester offer personally.
>
> Real accuracy stands at **0/7 real checks** pending David's Calvary film, independent human stat book and timed human review. All three remain outstanding.

## R13-1 closing and working map

The Round 12 classification objective closed **ROUND FAILURE**. The committed Round 12 verdict and exact carried cause lines appear in [Round 12 verdict and cause lines as issued](#round-12-verdict-and-cause-lines-as-issued).

- **S2 · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 4 task-record custodian owns the outstanding request. David is the alternate where the artifact is David-side. [R12-4 issued request](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md#s2-round-4-shots-replay-record)
- **NETLIFY-CONNECT · PROVEN UNCLASSIFIABLE IN-LANE · RECORD GAP.** The Lane 9 Round 7 task-record custodian owns the outstanding request. David is the alternate where the artifact is David-side. [R12-4 issued request](https://github.com/eaglevisiondigital/theboss/blob/c597741e9607d5402ec84b9fc51b10e249308cb7/engage/video-stats/round12-acceptance/README.md#netlify-connect-round-7-incident-record)

This handoff establishes the archived evidence and its access limits. A genuinely new item arriving in-lane belongs in an addendum on this branch, with its evidence quoted.

| Round 13 handoff | Work based on this establishment |
| --- | --- |
| R13-2 | Consolidate ingest, OCR, shots and review on existing evidence. Reproduce the integrated synthetic line and bound each remaining dependency. |
| R13-3 | Verify the David-supplied scorekeeper, team setup, AI autonomy, optional fouls and manual entry end to end at their recorded Round 12 closing states. Carry the manual-entry contract flag and exact ruling request. |
| R13-4 | Package the Calvary acceptance run on the confirmed readiness parts and close the named package gaps. |
| R13-5 | Run the final synthetic verification, extend the comparison, quote the handoff results and issue the Round 13 closing verdict. |

Real accuracy stands at **0/7 checks, UNPROVEN**. David's Calvary film, independent human stat book and timed human review are the gate inputs.
