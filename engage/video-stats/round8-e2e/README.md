# Boss Stats Round 8 closing verification and conformance

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pinned closing run

The final verification ran on `4c6b993bd4192ccd524693b130beae219de3e0d8`, after verifying R8-1 through R8-5 on GitHub. The clean pipeline integrates the handoff evidence by cherry-pick. The application diff against the Round 7 tested line is empty outside the Round 8 evidence directories. [Remote head receipt](pipeline-head.txt) · [Source diff and test output](integrated-tests.txt)

The pinned renderer regenerated the 79,057-byte, 48-second canonical SYNTHETIC game `r2-full-synthetic-game`, SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. Run `r8-full-synthetic` ingested the game as a qualified fixed-view upload alongside a separate watch source. The fixture-specific release calibration and footage-derived motion fallback match the prior comparison. [Command output and fixture receipt](console.txt) · [Timestamped run](run.json) · [SYNTHETIC reference](truth.json)

The loopback Chromium pass used the actual review surface under the fixture owning team's scorekeeper and certified-read grants. The agent-operated browser played the complete clip and exercised confirm, correct, delete/exclude and add before certification. The SYNTHETIC command log captures each operation and its response. [Draft box score](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Reviewed ledger](reviewed-events.json) · [Confirmed box score](confirmed-box-score.json)

## SYNTHETIC run comparison

| SYNTHETIC run | Draft home–away | Certified home–away | Matched OCR anchors | Active browser review |
| --- | ---: | ---: | ---: | ---: |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s |
| R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s |
| R7 closing | 16–4 | 16–4 | 48/48 | 51.402 s |
| R8 closing | 16–4 | 16–4 | 48/48 | 51.218 s |

The Round 8 bundle supplies one R2 score, 16–4. The archived R2 draft shows 16–3 and its certified sheet shows 16–4. [R2 records](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records) · [R3 records](https://github.com/eaglevisiondigital/theboss/tree/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records) · [R5 closing record](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md) · [R6 closing record](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md) · [R7 closing record](https://github.com/eaglevisiondigital/theboss/blob/bdb298577da1af873762e5dc72be83cc0c98244b/engage/video-stats/round7-e2e/README.md)

The prior verdict was **EXPLAINED NON-REGRESSION**. Both early SYNTHETIC drafts omitted the same made away free throw, `truth-11`, at media time 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored the event in each certified sheet. The later comparison configuration detects it with footage-derived ball positions and the fixture-specific release calibration. [R5 comparison and mechanism](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

**EXPLAINED NON-REGRESSION** is confirmed. The R8 SYNTHETIC draft and certified ledgers agree on scoring and identity facts. The equivalent replacement shown below changes the event ID and preserves those facts.

| SYNTHETIC ledger comparison | Event ID | Media time (ms) | Period | Clock remaining (ms) | Side | Player | Value | Outcome |
| --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Equivalent replacement | draft-shot-5000 → a0c4ef0b-5875-455d-ba70-2fb7a2e77f8f | 5000 | 1 | 246000 | away | a1 | 3 | missed |

## Final conformance

| Component | State | Closing evidence |
| --- | --- | --- |
| Ingest | **CONFORMS** | The source diff between the R6 record and the R8 closing pipeline leaves Ingest unchanged. The integrated suite passed. The canonical SYNTHETIC ingest accepts the qualified fixed-view upload alongside a separate watch source. [R6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [R8 source diff and tests](integrated-tests.txt) |
| OCR | **CONFORMS** | The source diff leaves OCR unchanged. The integrated suite passed and the closing run paired 48/48 SYNTHETIC fixture anchors. [R6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [R8 OCR result](summary.json) |
| Shots | **DEVIATES** | S1b **FIXED AND RE-PROVEN** in R7-2 and freshly verified. S1a **CORRECTED AND RE-PROVEN** in R8-4. S1c and S2 remain **UNCLASSIFIED**, classification **INCOMPLETE** for each. Their missing evidence and owners appear below. [R8-1 reconciliation](https://github.com/eaglevisiondigital/theboss/blob/c20a8eed46565f7b27edbd6f3562533ece14e99e/engage/video-stats/round8-autopsy/README.md#shots-reconciliation-and-handoff-map) · [R8-2 fresh proof](https://github.com/eaglevisiondigital/theboss/blob/9101f384d82c205b106f662260a455fa07ccf86c/engage/video-stats/round8-shots/README.md) · [R8-4 S1a verification](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/jersey.md) |
| Review | **DEVIATES** | V1 **EXTERNAL DEPENDENCY** on connected Engage development-preview adapters. V2 remains **UNCLASSIFIED**, classification **INCOMPLETE**, with missing evidence and owner below. [R8-3 local replay](https://github.com/eaglevisiondigital/theboss/blob/9318c1e780207d438b20a00ac4ec99341a2a40cf/engage/video-stats/round8-review/README.md) · [R8-4 host settlement](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#review-v1-host-settlement) |
| Accuracy | **CONFORMS** | **CONFORMS-SYNTHETIC** on the Round 8 line. R8-5 confirms the Round 7 synthetic verdict on unchanged application code. SYNTHETIC results were 16/16 attempt precision and recall, 8/8 identifiable attributions, zero certified differences, and 51.245 s for one agent-operated Chromium review. [R8-5 accuracy evidence](../round8-accuracy/README.md) |
| E2E | **CONFORMS** | The integrated suite passed. The closing run used the byte-identical canonical SYNTHETIC clip, exercised the four review actions and certified the game-keyed score. [Console](console.txt) · [Integrated tests](integrated-tests.txt) · [Run comparison](#synthetic-run-comparison) |

| Component | FIXED AND RE-PROVEN | CORRECTED AND RE-PROVEN | DEPENDENCY NAMED | UNCLASSIFIED |
| --- | ---: | ---: | ---: | ---: |
| Shots | 1 (Round 7, verified again) | 1 | 0 | 2 |
| Review | 0 | 0 | 1 | 1 |

No remaining code fixes were assigned. NETLIFY-CONNECT is tracked below as a historical evidence line outside the product inventory.

## Carry-in and remaining evidence

The committed Round 7 closing record reconciled Shots by item. R7-2 fixed S1b, adding the missing SYNTHETIC attempt at 5,000 ms after stationary possession through patch `1752297fa7c11916dc61c56317cc646fb32a3f88`, integrated as `113ff360c7b0ac83542468ecc3e4018cfc88f62c`. R8-1 freshly reproduced the S1b result with null identity and zero player confidence. R7-4 corrected the S1a acceptance assertion separately. S1c and S2 account for the remaining Shots deviation. [R8-1 item reconciliation](https://github.com/eaglevisiondigital/theboss/blob/947b6bebe7007764188b7adc208cf28a34d6ffd5/engage/video-stats/round8-autopsy/README.md#shots-reconciliation-and-handoff-map)

The Round 7 autopsy is retrievable at its committed README and controlling addendum. The exact failing URL and original Codex task transcripts remain unavailable. The three remaining classification failures are listed separately because the committed record omits decisive evidence for each. [R8-1 checkout and evidence recovery](https://github.com/eaglevisiondigital/theboss/blob/947b6bebe7007764188b7adc208cf28a34d6ffd5/engage/video-stats/round8-autopsy/README.md#checkout-and-evidence-recovery)

| Item | Classification and owner | Evidence still needed |
| --- | --- | --- |
| Shots S1c | **UNCLASSIFIED, INCOMPLETE**. Boss Stats Lane 9. | Qualified elevated fixed-view footage with readable roster numbers before and after player overlap, independent track and release labels, and an ambiguity control. |
| Shots S2 | **UNCLASSIFIED, INCOMPLETE**. Lane 9 Round 4 task-record custodian. | Original shots screenshots, acceptance assertions, seeds, rendering target and failed observations or equivalent evidence. |
| Review V2 | **UNCLASSIFIED, INCOMPLETE**. Lane 9 Round 4 task-record custodian. | Original review screenshots, acceptance assertions, seeds, rendering target and failed observations or equivalent evidence. |
| NETLIFY-CONNECT | **UNCLASSIFIED, INCOMPLETE** historical evidence line. Lane 9 Round 7 task-record custodian. | Exact target URL, command, proxy context, full failure, and evidence identifying any connection with the V1 host. [R8-1 addendum](https://github.com/eaglevisiondigital/theboss/blob/c20a8eed46565f7b27edbd6f3562533ece14e99e/engage/video-stats/round8-autopsy/host-evidence-addendum.md) |

R8-3 verified zero assigned Review code defects and recorded the local stand-in suites and browser replay. Both historical hosts remain **NOT RUN** because the verified records omit the distinct target names, endpoints, actors, fixtures, commands and original failures. The Lane 9 Round 7 task-record custodian owns the missing replay recipes. [R8-3 per-host evidence](https://github.com/eaglevisiondigital/theboss/blob/9318c1e780207d438b20a00ac4ec99341a2a40cf/engage/video-stats/round8-review/README.md#reported-two-host-replay)

- **Motion-shutter validation, EXTERNAL DEPENDENCY.** The Boss Stats pipeline owner owns representative validation under real court motion, changing light and occlusion. The R6 SYNTHETIC fixed-view proof recovered eight observations between 31,000 and 31,700 ms, raising attempts from 15 to 16 without supplied release or player observations. The recovered draft item remained pending and unattributed with a provisional value. [R6-4 motion proof](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md#automatic-motion-shutter-observations--resolved-on-synthetic-material)
- **Post-game YouTube attachment, EXTERNAL DEPENDENCY.** The Engage channel integration owner owns authorized metadata and a connected channel with a qualified sample. The preview environment owner owns outbound API, player and media access. The Engage media adapter owner owns authorized decoder bytes for the actual recording. CONNECT returned HTTP 403, the browser reported `playbackEstablished:false`, and default attached-media ingestion returned `STATS_MEDIA_UNAVAILABLE`. The controlled decoder returned 15 SYNTHETIC events and 48 SYNTHETIC anchors keyed to the probe game. [R6-4 controlled proof and unresolved delivery](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/youtube.txt)

- **Calvary readiness pack, FINAL.** R8-5 read all four parts from the GitHub-verified R6 readiness head `aec8d64a1e8d0775b54094e0b4d671a3f03aae1a` and confirmed the R7-5 record. The intake spec, grading runbook, SYNTHETIC-VS-SYNTHETIC dry run and pack index are each **PRESENT AND COMMITTED**. The pack is ready for David to carry personally with the tester offer. [R8-5 readback and part links](https://github.com/eaglevisiondigital/theboss/blob/4c6b993bd4192ccd524693b130beae219de3e0d8/engage/video-stats/round8-accuracy/readiness.md)

## Review host settlement

**EXTERNAL DEPENDENCY, V1.** The BOSS ecosystem lane owns the connected Engage development-preview host and shared post-game test game. The frozen Review contract specifies, “The host supplies authenticated principals and trusted team-policy decisions.” The connected criterion exercises authenticated actor mapping, scoped grants, authorized attached stats media, and durable atomic review records through actual Engage adapters. The loopback stand-in proved role scoping, stale-edit rejection, replay and certification. After host recreation the command had advanced to revision 2, while the replacement process returned `revision=1 auditEntries=0`. The host owner must supply authorized media, real test actors and persistent game/run state across instances to complete connected acceptance. The two reported R7 host attempts have no recoverable commands or targets. NETLIFY-CONNECT remains a separate incomplete historical evidence line. [Frozen Review boundary](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L16-L63) · [R8-4 connected settlement and exact local proof](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#review-v1-host-settlement)

## David list

The landed scope records contain zero criterion findings, including carry-forward from R7-4, and zero Phase 1 contract-change flags. [R8-4 findings](https://github.com/eaglevisiondigital/theboss/blob/de8aefc4d83a69ad87cd66edfa9272037170650c/engage/video-stats/round8-acceptance/README.md#findings-for-david) · [R8-2 zero assignment](https://github.com/eaglevisiondigital/theboss/blob/9101f384d82c205b106f662260a455fa07ccf86c/engage/video-stats/round8-shots/README.md) · [R8-3 zero assignment](https://github.com/eaglevisiondigital/theboss/blob/9318c1e780207d438b20a00ac4ec99341a2a40cf/engage/video-stats/round8-review/README.md)

**EXTERNAL DEPENDENCY for real accuracy proof.** David owns delivery of the Calvary film, an independent stat book and a timed human review. All three remain outstanding. Round 8 measurements use SYNTHETIC material and the handoffs ran without waiting for these inputs.

## Reproduction

Use the R8 pipeline head above, the R5 harness at `aee5b772bdb780616edf9667f46665ae9377a134` and the R2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. Set `PLAYWRIGHT_MODULE` to the installed Playwright ESM entry and choose a fresh output directory.

```bash
BOSS_RUN_ID=r8-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs)
```

[Closing transcript](console.txt) · [Integrated suite transcript](integrated-tests.txt) · [Artifact hashes](sha256.txt)
