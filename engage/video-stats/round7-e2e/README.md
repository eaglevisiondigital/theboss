# Boss Stats Round 7 closing verification and conformance

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Pinned closing run

The final verification ran on `17883573dbd3cebb58fd619fadcd9dcaf021327a`
after remote verification of R7-1 through R7-5. The source diff against the
R7-5 measured parent `29b963865050d9533e018866eed8de6592311155` was empty
outside that handoff's accuracy records. The worktree was clean when
verification started. [Remote heads](pipeline-head.txt) · [Source diff and suite output](integrated-tests.txt)

The pinned renderer regenerated the 79,057-byte, 48-second canonical
SYNTHETIC game `r2-full-synthetic-game`, SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
Run `r7-full-synthetic` ingested it as a qualified fixed-view upload
with a separate watch source and retained the inherited fixture-specific
release calibration and footage-derived motion fallback.
[Commands and receipt](console.txt) · [Timestamped draft stream](run.json)

A separate agent-operated Chromium pass played the full SYNTHETIC clip,
sought 16 draft events and used the owning team's authorized
scorekeeper and certified-reader grants. The SYNTHETIC log records
16 confirms, 8 corrections, 1 delete/exclude,
1 add and 1 certification.
[Draft box score](draft-box-score.json) · [Reviewer command log](reviewer-action-log.json) · [Confirmed box score](confirmed-box-score.json)

## SYNTHETIC run comparison

| SYNTHETIC run | Draft home–away | Certified home–away | Matched OCR anchors | Active browser review |
| --- | ---: | ---: | ---: | ---: |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s |
| R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s |
| R7 closing | 16–4 | 16–4 | 48/48 | 51.402 s |

**EXPLAINED NON-REGRESSION.** The SYNTHETIC closing draft and certified ledgers agree on scoring and identity facts.

The Round 7 bundle supplies 16–4 for the R2 score. The archived R2 draft score is 16–3 and its certified score is 16–4. [R2 records](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records) · [R3 records](https://github.com/eaglevisiondigital/theboss/tree/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records) · [R5 closing record](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md) · [R6 closing record](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md)

Both early SYNTHETIC drafts omitted the made away free throw `truth-11`, at media time 31,000 ms in period 3 with 153,000 ms on the clock. The orange-ball predicate missed the grayscale interval from 31.0 to 31.8 seconds. Review restored it in both certified sheets. The later comparison configuration detects the attempt using footage-derived ball positions and preserves the fixture-specific release calibration. [R5 comparison and mechanism](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

| SYNTHETIC ledger comparison | Event ID | Media time | Period | Clock remaining | Side | Player | Value | Outcome |
| --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Equivalent replacement | `draft-shot-5000 → 3367db6e-004c-4122-8e01-4271ac7ea406` | 5000 ms | 1 | 246000 ms | away | a1 | 3 | missed |

[Event-level comparison and score totals](summary.json) · [Archived score extraction](archived-scores.txt)

## Final conformance

| Component | State | Closing evidence |
| --- | --- | --- |
| Ingest | **CONFORMS** | Carried from Round 6. The final application diff leaves ingest unchanged. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [R7 diff and suite](integrated-tests.txt) |
| OCR | **CONFORMS** | Carried from Round 6. The final application diff leaves OCR unchanged. The closing replay matched 48/48 SYNTHETIC anchors. [Round 6 conformance](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/README.md#final-conformance) · [R7 diff and suite](integrated-tests.txt) |
| Shots | **DEVIATES** | S1a **CORRECTED AND RE-PROVEN** for optical identity abstention. S1b **FIXED AND RE-PROVEN** for the missing attempt. The corrected acceptance passed again on the integrated line. **UNCLASSIFIED** S1c needs a labeled qualified clip with readable roster numbers, independent tracks through overlap, a release target and an ambiguity control. Lane 9 owns the sample. **UNCLASSIFIED** S2 needs the original Round 4 Shots images, assertions, seeds and failed observations from the Lane 9 Round 4 task-record custodian. [Final-line optical proof](optical-acceptance.txt) · [R7-2 Shots closure](https://github.com/eaglevisiondigital/theboss/blob/72a82aa731b2a6692f6050ccf3d26741a3833036/engage/video-stats/round7-shots/README.md) · [R7-4 acceptance correction](https://github.com/eaglevisiondigital/theboss/blob/83fc7621d5b85937ee00e331e4ec8da80a9eeeb6/engage/video-stats/round7-acceptance/README.md) |
| Review | **DEVIATES** | V1 **EXTERNAL DEPENDENCY**. The BOSS ecosystem lane owns the connected Engage development-preview host with real actor and media adapters and durable review state. V2 **UNCLASSIFIED** needs the original Round 4 Review images, assertions, seeds and failed observations from the Lane 9 Round 4 task-record custodian. [R7-4 local proof and dependency](../round7-acceptance/README.md#v1--dependency-named) · [R7-3 code-defect disposition](../round7-review/README.md) |
| Accuracy | **CONFORMS** | R7-5 **CONFORMS-SYNTHETIC**. The new measured line confirms the Round 6 synthetic verdict. All four gates passed on the synthetic comparison, with attempts 16/16 for precision and recall, shooter attribution 8/8, exact after review and 51.298 s for one agent-operated SYNTHETIC browser pass. [R7-5 grade and supersession](../round7-accuracy/README.md) |
| E2E | **CONFORMS** | The closing suite passed 38/38. The independent SYNTHETIC replay replicated the exact bytes, exercised authorized review and produced the game-keyed confirmed 16–4 score. [Closing console](console.txt) · [Integrated suite](integrated-tests.txt) |

| Component | FIXED AND RE-PROVEN | CORRECTED AND RE-PROVEN | DEPENDENCY NAMED | UNCLASSIFIED |
| --- | ---: | ---: | ---: | ---: |
| Shots | 1 | 1 | 0 | 2 |
| Review | 0 | 0 | 1 | 1 |

The handoffs recorded zero failed fixes, criterion findings and contract-change flags.

The autopsy is **INCOMPLETE** on S1c, S2 and V2. These are three distinct unresolved evidence lines, including one historical archive line per affected component because individual historical assertions are absent. The R7-1 addendum supersedes the initial S1 classification. [Revised classification and missing evidence](https://github.com/eaglevisiondigital/theboss/blob/72c1c9f922f490334517d9c53e1a1f9834ac1dc4/engage/video-stats/round7-autopsy/s1-addendum.md#revised-classification-table)

## Carry-in dispositions

- **Motion-shutter observations, RESOLVED on SYNTHETIC material.** Round 6 reproduced eight footage-derived observations from 31,000 to 31,700 ms. Without supplied player or release observations, the SYNTHETIC run reached 16 attempts from 15 and returned a pending, unattributed event with provisional value. **EXTERNAL DEPENDENCY** for validation under real court motion, lighting and occlusion. The Boss Stats pipeline owner owns that validation. [R6-4 motion proof](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md#automatic-motion-shutter-observations--resolved-on-synthetic-material)
- **Post-game YouTube attachment, EXTERNAL DEPENDENCY.** Round 6 completed controlled attachment and local SYNTHETIC decode. The Engage channel integration owner owns authorized metadata and a connected channel with a qualified sample. The preview environment owner owns outbound API, player and media access after HTTP 403 CONNECT failures. The Engage media adapter owner owns decoder bytes from the authorized attached recording. [R6-4 browser and ingest proof](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/youtube.txt)

- **Calvary readiness pack, FINAL.** R7-5 read back the intake spec, grading runbook, SYNTHETIC-VS-SYNTHETIC dry run and pack index and found each PRESENT AND COMMITTED. David can carry the pack with the tester offer. [R7-5 confirmation](../round7-accuracy/readiness.md)

## David list

The scope records contain zero criterion findings and zero Phase 1 contract-change flags. [R7-4 findings](../round7-acceptance/README.md#closing-list) · [R7-2 closure](../round7-shots/README.md) · [R7-3 closure](../round7-review/README.md)

**EXTERNAL DEPENDENCY** for real accuracy proof. David owns supplying the Calvary film, an independent stat book and a timed human review. All three remain outstanding. The Round 7 reports measure SYNTHETIC material, and the build work did not wait on the Calvary inputs.

## Reproduction

Use clean worktrees pinned to the closing pipeline above, the R5 harness
`aee5b772bdb780616edf9667f46665ae9377a134` and the R2 renderer
`801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. Set
`PLAYWRIGHT_MODULE` to the installed Playwright ESM module. The output
directory must be fresh.

```bash
BOSS_RUN_ID=r7-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs)
```

[Executed closing transcript](console.txt) · [Integrated verification](integrated-tests.txt) · [Artifact hashes](sha256.txt)
