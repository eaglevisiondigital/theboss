# Boss Stats Round 6 closing run and conformance

Boss Stats is a basketball post-game development preview inside Boss Engage.

The closing run executed on GitHub-verified pipeline head `1ea13c1482c19869ff7dbcd9105487b1dfadb55d`.
Its application parent is `115d169e1b3d151dd1a78eea8a7c162777942056`.
The R6-5 readiness dry run had landed at `aec8d64a1e8d0775b54094e0b4d671a3f03aae1a` before the
closing run started. The pinned pipeline checkout was clean.
[Remote and checkout evidence](pipeline-head.txt)

The R2 renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` rebuilt
the canonical SYNTHETIC game `r2-full-synthetic-game` for run
`r6-full-synthetic`. The 79,057-byte, 48-second clip matched SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The clip ingested as a qualified fixed-view upload with a separate watch
source. The comparison retains the archived fixture-specific release
calibration and footage-derived motion fallback used in R5.
[Fixture hash and executed commands](console.txt) · [Timestamped draft stream](run.json) · [Motion observations](motion-observations.json)

## SYNTHETIC connected review

Chromium played the full 48.000-second clip on the
loopback host as the source owning team's authorized scorekeeper and
certified reader. The agent-operated reviewer sought to each of the
16 draft events and performed
16 confirms, 8 corrections,
1 delete/exclude, 1 add and
1 certification. The command log includes the HTTP
statuses and revisioned responses.
[Draft sheet](draft-box-score.json) · [Reviewer action log](reviewer-action-log.json) · [Reviewed event ledger](reviewed-events.json) · [Confirmed box score](confirmed-box-score.json)

The SYNTHETIC draft and certified scores were 16–4 and 16–4.
The reference-free grader evaluated reconciliation against the certified
line. Draft coverage was 12/12
certified scoring plays. Across 48 SYNTHETIC OCR
anchors, the confidence minimum was 0.882, median
0.962, and maximum 0.966.
The SYNTHETIC draft contained 8 unattributed
events, 8 with origin `model`.

- `shot_zone_midrange` at 3000, 9000, 15000, 21000, 27000, 33000, 39000, 45000 ms.
- `ambiguous_jersey` at 3000, 15000, 27000, 39000 ms.
- `unresolved_shooter` at 9000, 21000, 33000, 45000 ms.

The draft and certified ledgers have equal scoring and identity facts. The R6 SYNTHETIC scores and event comparison preserve the R5 result.

| SYNTHETIC ledger comparison | Event ID | Media time | Period | Game clock remaining | Side | Player | Points value | Outcome |
| --- | --- | ---: | ---: | ---: | --- | --- | ---: | --- |
| Equivalent replacement | `draft-shot-5000 → 50e24923-9d40-4194-9ad3-d96e06983f5c` | 5000 ms | 1 | 246000 ms | away | a1 | 3 | missed |

[Reference-free grading](accuracy-without-reference.json) · [Grading against authored SYNTHETIC fixture](accuracy.json) · [Event and score comparison](summary.json)

## SYNTHETIC run comparison

| SYNTHETIC run | Draft home–away | Certified home–away | Matched OCR anchors | Active browser review |
| --- | ---: | ---: | ---: | ---: |
| R2 | 16–3 | 16–4 | 48/48 | 50.969 s |
| R3 | 16–3 | 16–4 | 48/48 | 50.824 s |
| R5 closing | 16–4 | 16–4 | 48/48 | 51.357 s |
| R6 closing | 16–4 | 16–4 | 48/48 | 51.279 s |

The R6 bundle gives 16–4 for the SYNTHETIC R2 draft. The archived draft at
`11e69769489e9ae8f9b44aecdb4f4be6a27a61ab` shows 16–3 and the certified
sheet shows 16–4. The run table uses the archived scores. [R2 evidence](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records) · [R3 evidence](https://github.com/eaglevisiondigital/theboss/tree/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records) · [R5 evidence](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md)

**EXPLAINED NON-REGRESSION.** Both early SYNTHETIC drafts omitted the same
made away free throw, `truth-11`, at media time 31,000 ms in period 3
with 153,000 ms on the clock. The orange-ball predicate missed the grayscale
interval from 31.0 to 31.8 seconds. Reviewers restored that event in each
certified sheet. The R4/R5 configuration used footage-derived ball positions
and the inherited fixture-specific release hint to draft it. [R5 comparison evidence](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/comparison.md)

## Round 4 recovery and inventory reconciliation

Round 5’s verification record identifies all five Round 4 heads as
**RECOVERED** from their original GitHub refs. The refs still advertised
these same full SHAs when Round 6 checked the repository. [R5 recovery and verification](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/recovery.txt)

| Handoff | RECOVERED head |
| --- | --- |
| R4-1 | `da777a81fc9e7f222707cc35e597dbc14e2cbc3c` |
| R4-2 | `50c19f9bdf68b6eb4c40483f9ad6a2c72692bbff` |
| R4-3 | `4821675f2ae790d37f8b9529b69bd5310990885f` |
| R4-4 | `4e03c62381a08a5de99597dd9222af8b452a9e0c` |
| R4-5 | `dff91ef1ff37ade7d459e435a9a7470f2e57cb0d` |

The R5-1 reconciliation accounts for all 48 R2-1 inventory entries.
Twenty-four entries were re-scoped from the R3 targeted runs to shared
integrated coverage. Each component had zero unreconciled entries.
R5-1 reports that the standalone R4 task transcript was unavailable there.
The published R4-1 verification record and R3 command output supported the
reconciliation. [R5-1 inventory](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/inventory.md)


## Final conformance

| Component | State | Evidence and exact cause |
| --- | --- | --- |
| Ingest | **CONFORMS** | R5-1 verified 12/12 inventory checks for inspected uploads and controlled links. The Round 6 ingest implementation is unchanged and the integrated suite passes. Provider verification is tracked under YouTube below. [R5-1 record](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/README.md) · [Source diff and test output](integrated-tests.txt) |
| OCR | **CONFORMS** | R5-1 verified 8/8 under the separate fixed-view stats feed. The Round 6 OCR implementation is unchanged, the integrated suite passes, and the closing run paired 48/48 SYNTHETIC fixture anchors. [R5-1 record](https://github.com/eaglevisiondigital/theboss/blob/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification/README.md) · [Source diff and test output](integrated-tests.txt) |
| Shots | **DEVIATES** | R6-1 verdict **STILL DEVIATES**. The ten inventory tests and three current SYNTHETIC browser checks passed after the brief-occlusion fix. Boss Stats Lane 9 owns general footage-derived player tracking, jersey reacquisition, and release association through non-separable jerseys, plus labeled fixed-view validation. The Lane 9 historical task record custodian owns recovery of the missing original R4 Shots acceptance images and assertion evidence. [R6-1 record](https://github.com/eaglevisiondigital/theboss/blob/6d06416b9a96f9717ee8600a746b9da611dbdccc/engage/video-stats/r6-shots/README.md) |
| Review | **DEVIATES** | R6-2 verdict **STILL DEVIATES**. All eight inventory checks and five named R5 scenarios passed, plus the new role-label regression. The BOSS ecosystem lane owns Engage principal and durable review integration as specified below. The Lane 9 R4 task-record custodian owns the missing original Review acceptance images and assertion evidence. [R6-2 record](https://github.com/eaglevisiondigital/theboss/blob/ac40467683716b8a4cb841212eb76ef797ca95fc/engage/video-stats/round6-review/README.md) |
| Accuracy | **CONFORMS** | R6-3 verdict **CONFORMS-SYNTHETIC** replaces the R5 verdict on the new pipeline and confirms all four SYNTHETIC gates. R6-3 records 16/16 attempt matches, 8/8 identifiable shooter matches, zero differing confirmed rows, and 51.331 seconds for a single agent-operated browser pass. [R6-3 record](https://github.com/eaglevisiondigital/theboss/blob/1ea13c1482c19869ff7dbcd9105487b1dfadb55d/engage/video-stats/round6-accuracy/README.md) |
| E2E | **CONFORMS** | The pinned SYNTHETIC closing run regenerated the exact clip, played it through authenticated review, logged all required command types and certified the game-keyed 16–4 box score. The integrated run passed 38/38. [Executed closing output](console.txt) · [Integrated test output](integrated-tests.txt) |

## Carry-in dispositions

- **Motion-shutter observations, RESOLVED on SYNTHETIC material.** The R6-4 proof recovered eight luminance observations between 31,000 and 31,700 ms and raised the number of SYNTHETIC attempts from 15 to 16 with no supplied player or release observations. The recovered event had null side and player and a provisional value. The Boss Stats pipeline owner still owns validation under real court motion, lighting changes, and occlusion. [R6-4 motion proof](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md#automatic-motion-shutter-observations--resolved-on-synthetic-material)
- **Connected Engage review host, REMAINDER.** R6-4 proved event stream and draft ingestion, scoped review, and game-keyed certification on the R6-2 loopback host. The BOSS ecosystem lane owns mapping Engage organization, team, and role context to actors, enforcing owning-team scorekeeper and separate certified-reader grants, resolving authorized media, and atomically persisting revisions, audit, replay, and certified snapshots by organization, game, and run. [R6-4 connected review evidence](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/proof-review.txt)
- **YouTube link, REMAINDER.** Controlled attachment and game-keyed ingest worked using a local SYNTHETIC decoder source. The Engage channel integration owner must supply authorized metadata and a connected channel with a qualified sample. The preview environment owner must restore outbound API, player, and media access after the HTTP 403 CONNECT failures. The Engage media adapter owner must resolve authorized decoder bytes for the attached recording after qualified attachment and playback. [R6-4 browser and ingest evidence](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/youtube.txt)


- **Calvary-arrival readiness, COMPLETE.** R6-5 published the intake checklist, grading runbook, and refreshed SYNTHETIC-VS-SYNTHETIC grading dry run in one indexed pack for David. [R6-5 readiness index](https://github.com/eaglevisiondigital/theboss/blob/aec8d64a1e8d0775b54094e0b4d671a3f03aae1a/engage/video-stats/r6-readiness/README.md)
- **Real accuracy proof, REMAINDER.** David owns supplying the Calvary film, an independent stat book, and a timed human review. All three remain outstanding. Round 6's figures measure SYNTHETIC material, and the six handoffs ran without those inputs.

## Reproduction

Run with a clean pipeline worktree at `1ea13c1482c19869ff7dbcd9105487b1dfadb55d`, the R5-6 harness worktree
at `aee5b772bdb780616edf9667f46665ae9377a134`, and the R2 renderer at
`801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. Point `PLAYWRIGHT_MODULE` to
the local Playwright ESM entry. Use a fresh scratch directory for the outputs.

```sh
mkdir "$output"
BOSS_RUN_ID=r6-full-synthetic node "$harness/engage/video-stats/r4-e2e/prepare.mjs" "$pipeline" "$output" "$renderer"
sha256sum "$output/synthetic-game.mp4"
node "$harness/engage/video-stats/r5-e2e/connected-pass.mjs" "$pipeline" "$output"
node "$harness/engage/video-stats/r5-e2e/summarize.mjs" "$output" > "$output/summary.json"
(cd "$pipeline" && node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs)
```

[Executed closing-run commands and output](console.txt) · [Source diff and test transcript](integrated-tests.txt) · [Hashes of closing-run artifacts](sha256.txt)
