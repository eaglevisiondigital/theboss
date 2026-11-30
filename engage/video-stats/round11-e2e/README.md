# Boss Stats Round 11 closing verification and conformance

Boss Stats is a basketball development preview and a planned Boss Engage add-on. The add-on ships when ready on its own lane without gating the Engage launch. The Round 11 build sections below follow David-supplied product direction from November 29, 2026.

## Closing verification

The independent closing run measured `af4f82c6a160ab22b8c652e69eece8d3a370ac02`, the GitHub-verified R11-5 head and the parent of the closing record commit. All five predecessor refs and both fixture refs matched on GitHub before the run. [Pinned heads and remote receipt](pipeline-head.txt)

The canonical SYNTHETIC game `r2-full-synthetic-game` was regenerated from the verified Round 2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` with the verified Round 5 closing harness `aee5b772bdb780616edf9667f46665ae9377a134`. The input was 79,057 bytes and 48 seconds, with SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. Ingest attached the qualified fixed-view recording as `stats-1` alongside separate external family playback `watch-1`. [Pipeline, renderer and harness receipt](pipeline-head.txt) · [Command and media receipt](console.txt) · [SYNTHETIC draft stream](run.json)

The owning-team SYNTHETIC reviewer `synthetic-reviewer` used the authenticated loopback Chromium review surface and its separately checked certified-reader grant. The agent-operated reviewer played the full 48-second clip, sought to all 16 draft events, and logged 16 confirms, 8 corrections, 1 delete via Exclude, 1 add and 1 certification. The SYNTHETIC draft finished 16–4 and the certified box score 16–4, with 48/48 OCR anchors and 51.250 s active browser review. [SYNTHETIC draft sheet](draft-box-score.json) · [SYNTHETIC reviewer action log](reviewer-action-log.json) · [SYNTHETIC reviewed event ledger](reviewed-events.json) · [SYNTHETIC certified box score](confirmed-box-score.json)

```text
{"evidence":"SYNTHETIC","actions":{"correct":8,"confirm":16,"exclude":1,"add":1,"certify":1},"fullPlaybackMs":48000,"activeReviewMs":51250,"officialScore":{"home":16,"away":4}}

ℹ tests 38
ℹ pass 38
ℹ fail 0
Exit 0
```

[Integrated suite](integrated-tests.txt) · [SYNTHETIC event reconciliation](summary.json) · [SYNTHETIC reference](truth.json) · [Raw artifact hashes](sha256.txt)

## Nine-run comparison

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
| R10 closing | 16–4 | 16–4 | 48/48 | 51.264 s | [R10-6](https://github.com/eaglevisiondigital/theboss/blob/e3756978c504e1219cdad4a10779313882b098f9/engage/video-stats/round10-e2e/summary.json) |
| R11 closing | 16–4 | 16–4 | 48/48 | 51.250 s | [R11-6](summary.json) |

The archived R2 and R3 SYNTHETIC drafts both omitted the made away free throw `truth-11` at 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored the free throw in both certified sheets. The later comparison configuration combines footage-derived ball positions with inherited fixture-specific release calibration and drafts the free throw as `draft-shot-31000`. [R5 mechanism and archived event checks](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

**EXPLAINED NON-REGRESSION.** The R11 SYNTHETIC draft and certified ledgers retain the same scoring, player and timing facts, and both match the recent comparison runs' score and OCR coverage. [SYNTHETIC reconciliation](summary.json)

| SYNTHETIC change | Draft ID | Certified ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
| --- | --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Equivalent delete and re-add | `draft-shot-5000` | `569024db-f8bb-4601-8c54-163146653ad4` | 5000 ms | 1 | 246000 ms | away | `a1` | 3 | missed |


## Round 11 classification objective

**ROUND FAILURE.** S2 and NETLIFY-CONNECT both close **PROVEN UNCLASSIFIABLE IN-LANE**. The original Round 4 Shots files and replay record and the original Round 7 Netlify CONNECT evidence remain outstanding. [R11-1 establishment and cause lines](../round11-autopsy/README.md#r11-1-closing-and-working-map)

R11-1 restates the applicable prior cause lines verbatim.

> S2 remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the original Round 4 Shots acceptance files, assertions, seed, render target and failed observations are missing. NETLIFY-CONNECT remains **UNCLASSIFIED**, classification **INCOMPLETE**, because the Round 7 target URL, command, proxy context, raw failure and evidence tying its target to V1 are missing.

> **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.

> **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.

[S2 route evidence](../round11-autopsy/README.md#s2-closing-evidence-quoted) · [NETLIFY-CONNECT route evidence](../round11-autopsy/README.md#netlify-connect-closing-evidence-quoted)

## Final conformance

Four component rows are CONFORMS and two are DEVIATES. Accuracy conformance is SYNTHETIC.

| Component | State | Evidence |
| --- | --- | --- |
| Ingest | **CONFORMS** | [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) carries through the Round 11 source audit. The fresh SYNTHETIC replay accepted the qualified uploaded `stats-1` beside separate external playback `watch-1`. The integrated suite includes attachment, qualification and scope. [Source audit](source-audit.txt) · [SYNTHETIC game record](run.json) · [Integrated suite](integrated-tests.txt) |
| OCR | **CONFORMS** | [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) carries through the Round 11 source audit. The fresh SYNTHETIC replay matched 48/48 generated OCR anchors. [Source audit](source-audit.txt) · [SYNTHETIC comparison](summary.json) |
| Shots | **DEVIATES** | Carry-in (i) and the Shots cases in (iv). S1a, **ACCEPTANCE DEFECT**, is **CORRECTED AND RE-PROVEN** on the calibrated opaque-jersey and no-prelude controls. S1b, **CODE DEFECT**, is **FIXED AND RE-PROVEN** on the SYNTHETIC 5,000 ms stationary-ball attempt. S1c, **CODE DEFECT**, is **FIXED AND RE-PROVEN** on the labeled SYNTHETIC overlap and duplicate-roster control. S2 remains **PROVEN UNCLASSIFIABLE IN-LANE**. The Lane 9 Round 4 custodian owns the three original screenshots and per-image assertions, fixture or seed, rendering target, and expected and failed observations, or a faithful export. [R11-1 source closings](../round11-autopsy/README.md#item-definitions-and-closing-evidence) · [R11-4 item evidence](../round11-acceptance/README.md#carried-item-closings) · [S2 dependency](../round11-acceptance/README.md#shots-s2) |
| Review | **DEVIATES** | Carry-ins (ii), (iii), (v) and the Review case in (iv). V1 is **EXTERNAL DEPENDENCY, DEPENDENCY NAMED**. The BOSS ecosystem lane owns the authenticated Engage development preview, scoped actors, authorized attached media and durable atomic state. SYNTHETIC loopback confirm and replay returned revision 2, stale returned `409/STALE_RUN`, and host recreation returned `revision=1 auditEntries=0`. V2, **ACCEPTANCE DEFECT**, is **CORRECTED AND RE-PROVEN**, with SYNTHETIC Chromium cases 6/6. Exact historical Round 4 reproduction remains **FAIL** and Review slots 1, 2, 3, 4 and 5 each **CANNOT RUN**. Their original archives are a named external dependency owned by the Lane 9 Round 4 custodian. NETLIFY-CONNECT remains **PROVEN UNCLASSIFIABLE IN-LANE**. The Lane 9 Round 7 custodian owns the original target URL, invocation, proxy and network context, full failure output and evidence of relationship to V1. Historical Review host slots 1 and 2 each **CANNOT RUN** without hosts, endpoints, game, actors and replay recipe. [V1 and fresh loopback](../round11-acceptance/README.md#review-v1-connected-host) · [V2 and historical Round 4 slots](../round11-acceptance/README.md#historical-round-4-review-checks) · [NETLIFY-CONNECT and historical host slots](../round11-acceptance/README.md#netlify-connect) |
| Accuracy | **CONFORMS** | Carry-in (vi). R11-5 **CONFORMS-SYNTHETIC** confirms and supersedes the Round 10 verdict on the Round 11 integrated line. The SYNTHETIC authored book yielded 16/16 attempt precision and recall, 12/12 makes, 48/48 OCR anchors, 8/8 identifiable matched shooters and exact certified rows and period totals. The SYNTHETIC browser median was 51.328 s for one run with full playback. Real median remains **NOT MEASURED**, with 0/7 real checks pending the Calvary evidence. [R11-5 SYNTHETIC verdict](../round11-accuracy/README.md#verdict) · [Measured gates](../round11-accuracy/README.md#established-synthetic-measurements) |
| E2E | **CONFORMS** | The closing SYNTHETIC suite passed 38/38. The canonical byte-identical 48-second clip was played in full and the reviewer logged all required actions. The draft was 16–4, the certified box score was 16–4, and OCR paired 48/48 anchors. SYNTHETIC active Chromium review was 51.250 s. **EXPLAINED NON-REGRESSION**. [Integrated suite](integrated-tests.txt) · [SYNTHETIC comparison](summary.json) · [SYNTHETIC action log](reviewer-action-log.json) |

## Carry-in and remaining evidence

The conformance table accounts for carry-ins (i) through (vi). This list accounts for carry-ins (vii) through (ix).

| Carry-in | Disposition and owner | Evidence |
| --- | --- | --- |
| (vii) Calvary readiness pack | **PRESENT AND COMMITTED** for the intake, grading runbook, timed review procedure and SYNTHETIC-VS-SYNTHETIC dry run. **NOT FINAL** for the inherited index, whose own text omits the four required pilot gates beside the parts. David carries the material and tester offer personally. | R11-5 reissued the pack at `03f6194797e71a4f968718efd91425a83bfa053a` with one intake amendment. Source verification confirms the rest byte-for-byte, including the historical dry run and inherited index. [Part-by-part verification](../round11-accuracy/readiness.md#part-by-part-verification) · [Source comparison](../round11-accuracy/readiness-source.txt) |
| (viii) Stats-feed framing amendment | **CLASSIFIED, PRODUCED AND COMMITTED**. R11-3 owns the addition of the scorer’s table reporting area to the fixed stats feed. | [R11-3 framing amendment](../round11-autonomy/framing-amendment.md) · [R11-5 reissue](../round11-accuracy/readiness.md#framing-amendment) |
| (ix) Round 6 gap dispositions | **EXTERNAL DEPENDENCIES**. Motion-shutter validation under representative court motion, changing lighting and occlusion belongs to the Boss Stats pipeline owner. The connected Review host belongs to the BOSS ecosystem lane under the V1 disposition above. For post-game YouTube attachment, the Engage channel integration owner supplies authorized metadata and a qualified connected-channel sample, the preview environment owner supplies outbound API, player and media access, and the Engage media adapter owner supplies matching authorized decoder bytes. | The R6-4 SYNTHETIC motion-shutter run recovered eight luminance observations from 31,000 to 31,700 ms and increased attempts from 15 to 16 with zero supplied player or release observations. The recovered event remained pending with null side and player. The loopback host established event stream and draft ingestion, scoped review and game-keyed certification. Historical YouTube results were `YOUTUBE_LOOKUP_UNAVAILABLE`, CONNECT HTTP 403, `playbackEstablished:false` and `STATS_MEDIA_UNAVAILABLE`. The controlled SYNTHETIC decoder produced 15 events and 48 anchors keyed to the probe game. [R6-4 gap dispositions](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md) |

## David-supplied build

| Product direction | Closing state | Evidence |
| --- | --- | --- |
| (a) Scorekeeper Confirm | **BUILT AND PROVEN SYNTHETICALLY** | The owning-team Game Center preview recorded SYNTHETIC nine timestamped events and nine labels, plus add and take-away corrections, a numbered shooter confirmation and an unconfirmed score. SYNTHETIC reconciliation produced 5/5 states, MATCHED, VALUE CONFLICT, SHOOTER CONFLICT, SCOREKEEPER ONLY and AI ONLY. Desktop and mobile Chromium exercised authenticated controls and displayed the made-but-waved-off result with zero draft points as it arrived. The exact presentation-standard comparison remains unverified because the supplied HTML differs from the bundle’s receipt. The preview follows the archived Round 2 and Round 3 design references. [R11-2 specification and SYNTHETIC proof](../round11-scorekeeper/README.md) · [SYNTHETIC browser output](../round11-scorekeeper/browser.txt) · [Attachment receipt](../round11-autopsy/checkout.txt) |
| (b) Team setup | **BUILT AND PROVEN SYNTHETICALLY** | Game and roster bindings and the owning-team scorekeeper gate passed on SYNTHETIC material, including setup before a stats recording exists. Jersey color selects the team roster before jersey-number lookup. Both SYNTHETIC sides of the duplicate-number case, home and guest wearing #11, selected their own roster identity. Four unreadable or ambiguous cases remained unattributed. [R11-2 team setup and proof](../round11-scorekeeper/README.md#game-binding-and-pregame-setup) · [SYNTHETIC output](../round11-scorekeeper/proof.json) |
| (c) AI autonomy and stats-feed framing | **BUILT AND PROVEN SYNTHETICALLY** | The structured-observation adapter proved SYNTHETIC value classification 6/6, officiating outcomes 6/6 and draft-point consequences 6/6. The fixture exercised two-point, three-point and free-throw makes, indeterminate value, counted and waved-off rulings and unresolved outcome. The made-but-waved-off event retained its review entry and added zero points. The specified counted, waved-off and optional foul-report vocabulary was exercised on structured input. Pixel-level recognition of raw release context, referee signals and restarts awaits independently labeled fixed-view footage. Direct rendering in the inherited Phase 1 review screen remains a preview integration remainder. The framing amendment adds the scorer’s table reporting area. [R11-3 specification and SYNTHETIC proof](../round11-autonomy/README.md) · [Framing amendment](../round11-autonomy/framing-amendment.md) |
| (d) Optional fouls | **BUILT AND PROVEN SYNTHETICALLY** | The optional scorekeeper foul event is present and was exercised by the SYNTHETIC fixture. A second SYNTHETIC browser run completed the scoring and review flow without a foul. The structured referee-report path also exercised jersey `00`. Foul observation and attribution remain optional throughout the scoring and acceptance paths. [R11-2 optional event proof](../round11-scorekeeper/proof.json) · [R11-2 SYNTHETIC browser run](../round11-scorekeeper/browser.txt) · [R11-3 signal proof](../round11-autonomy/proof.json) |

The integrated SYNTHETIC interoperability run passed six actual autonomy events into the scorekeeper service. The counted three-pointer reconciled as MATCHED, while the made-but-waved-off event remained AI ONLY with zero draft points and the indeterminate event remained AI ONLY. The tap retained its `scorekeeper-confirmed` label source. [Integrated SYNTHETIC interoperability output](../round11-acceptance/interop.txt) · [Closing fixture and output readback](new-scope.txt)

## David list

R11-4 re-issues the finding statement verbatim. [R11-4 findings](../round11-acceptance/README.md#findings-for-david)

> Zero criterion findings this handoff and zero historical findings to carry forward.

R11-2 and R11-3 issued zero Phase 1 CONTRACT CHANGE flags for their additive work. [R11-2](../round11-scorekeeper/README.md) · [R11-3](../round11-autonomy/README.md)

**CONTRACT CHANGE FLAGGED · Manual stat entry for games with no video.** David-supplied product direction, relayed by DT on November 29, 2026, at 9:32 p.m. CST. The flagged frozen clauses concern game/source eligibility, timeline/provenance and official output/season totals. [Frozen clauses and changes needed](../round11-acceptance/manual-no-video-charter.md#frozen-clauses-and-changes-needed) · [Permission and roster scope](../round11-acceptance/manual-no-video-charter.md#permission-and-roster-scope)

> Manual stat entry for games with no video. Where no video exists for a specific game, stats for that game may be entered manually so season stats remain accurate. Permission rule: manual entry is available only to an administrator or a coach. Exception: where an individual parent or a group of parents uses Boss Engage without a coach or admin, a parent is listed as admin and holds that ability.

> David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.

[Exact decision requested](../round11-acceptance/manual-no-video-charter.md#decision-requested)

### S2

> **S2 — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 4 task-record custodian owns the original three Shots screenshot files and a per-image assertion and replay record from task `6b0c6e0c`, or a faithful export recording each filename, referenced image, expected and observed state, fixture/seed, rendering target and failed observations. Image format and filenames are themselves absent. Delivery enables exact case identification and controlled replay. A reproducible contract contradiction in the implementation would support CODE DEFECT. A stale fixture or assertion contradicted by the frozen contract would support ACCEPTANCE DEFECT. An otherwise valid check demonstrably requiring an owner-controlled surface or artifact with no in-lane substitute would support EXTERNAL DEPENDENCY. A faithful historical run that now passes would identify a historical failure and a current pass, without assigning a cause unsupported by the original evidence.

[R11-4 controlling request](../round11-acceptance/README.md#shots-s2) · [R11-1 exact evidence](../round11-autopsy/README.md#s2-closing-evidence-quoted)

### NETLIFY-CONNECT

> **NETLIFY-CONNECT — PROVEN UNCLASSIFIABLE IN-LANE.** The Lane 9 Round 7 task-record custodian owns the original task's timestamped transcript or equivalent text export with exact development-preview target URL, executed invocation, its proxy and network context, full failure output and evidence identifying whether the target was the V1 connected Engage development preview. Supply fixture and actor mapping if the original invocation requires them. Delivery enables reachability replay on the documented target and a comparison with the recorded context. A wrong, stale or unrelated target or presupposed network context would support ACCEPTANCE DEFECT in the historical check. A demonstrated external proxy, routing or host-access block with an identified owner and no in-lane substitute would support EXTERNAL DEPENDENCY. A valid connected route reaching Boss Stats but yielding a reproducible frozen-contract divergence attributable to this build would support CODE DEFECT for that demonstrated behavior. Connection success alone does not verify V1 authentication, authorization, media or persistence.

> The historical Review host slots additionally require the separately identifiable hosts or endpoints, fixture game, authenticated actor and grant mapping, invocations and original failure transcripts.

[R11-4 controlling request and historical host slots](../round11-acceptance/README.md#netlify-connect) · [R11-1 exact evidence](../round11-autopsy/README.md#netlify-connect-closing-evidence-quoted)

### Historical Review screenshots

> **DEPENDENCY NAMED.** The **Lane 9 Round 4 task-record custodian** owns the five original Review screenshot files and their accompanying case assertions, fixture seeds, rendering targets, capture instructions and expected and failed observations from task `6b0c6e0c`. A faithful case-by-case export with the original images and replay basis would also satisfy the request. Delivery allows the documented comparisons to run individually and the four reported failures to be mapped to their original checks. The dependency concerns historical reproduction. V2's corrected acceptance retains its own executable evidence. [R9-4 corrected V2 acceptance](https://github.com/eaglevisiondigital/theboss/blob/63150db/engage/video-stats/round9-acceptance/README.md)

[R11-4 exact per-slot request](../round11-acceptance/README.md#historical-round-4-review-checks)

### V1 connected preview

> The BOSS ecosystem lane supplies a connected Engage development-preview host and shared basketball post-game test game with authenticated actors, owning-team scorekeeping, a separate certified-reader grant, the authorized qualified recording and durable atomic state scoped by organization, game and run. Delivery lets acceptance reopen the run on a new host, find the retained revision and audit entry, replay the command without a second mutation, reject a stale command and retrieve the exact certified score and clips as the separately authorized reader.

[R11-4 controlling request](../round11-acceptance/README.md#review-v1-connected-host)

### Labeled fixed-view footage

> the stats feed is a FIXED, elevated, wide view holding all ten players in frame for the full game, AND the framing includes the scorer's table reporting area so the referee's signals to the table (counted, waved off, foul number) are readable on the feed.

> The fixed-view specification in the closed S1c record is an elevated, wide, fixed view holding all ten players in frame. Its independently labeled optical overlap and separated controls record players' paths, visible roster numbers before and after overlap, and the witnessed shooter at release. R9 supplies those SYNTHETIC controls, their independent labels, and a duplicate-roster ambiguity case for the closed S1c criterion.

The raw-camera specification remainder needs timestamped examples with independently labeled readable and obscured signals, scoring gestures, foul reports, rule variants and ambiguous restarts. [R9-1 optical fixture labels](../round9-autopsy/README.md#s1c-evidence-routes) · [R11-3 observation remainder](../round11-autonomy/README.md#referee-signal-observations) · [Framing amendment](../round11-autonomy/framing-amendment.md)

### Calvary film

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

### Independent stat book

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

### Timed human review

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

### Presentation-standard file

Exact comparison needs the original `BOSS_Basketball_Simulation.html` identified by the bundle at 73,849 bytes and SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. The supplied file has 4,204 bytes and SHA-256 `0ab28c090353d90f8c666d84c233feef1c2f8074207a3e982e656c0243848576`. [R11-1 receipt](../round11-autopsy/checkout.txt) · [R11-2 presentation evidence](../round11-scorekeeper/README.md#presentation-and-runnable-preview)

## Real accuracy gate

**0/7 real checks.** David's Calvary film, independent human stat book and timed human review remain outstanding. All Round 11 handoffs proceeded without those inputs. The measured results apply to the SYNTHETIC fixture and agent-operated Chromium workflow. [R11-5 real-evidence gate](../round11-accuracy/README.md#verdict)

## Reproduction

Check out the pinned pipeline, Round 5 harness and Round 2 renderer in separate clean worktrees. Set `PLAYWRIGHT_MODULE` to the installed Playwright ESM entry point and choose a fresh scratch output directory. Verify the landed Round 11 upstream refs in [the pinned-head receipt](pipeline-head.txt).

```bash
mkdir "$output"
BOSS_RUN_ID=r11-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs)
```

[Executed commands](console.txt) · [Integrated test output](integrated-tests.txt) · [Source audit](source-audit.txt) · [Artifact hashes](sha256.txt)
