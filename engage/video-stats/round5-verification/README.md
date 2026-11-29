# Boss Stats Round 5 baseline verification

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Checkout, attachment and Round 4 recovery

The audited checkout is `/workspace/work/r5-verification`, a worktree of `eaglevisiondigital/theboss`. Origin for fetch and push is `https://github.com/eaglevisiondigital/theboss.git`. The attached `BOSS_Basketball_Simulation.html` is 73,849 bytes. Its SHA-256 was `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`, matching the bundle. The Phase 1 contract ref and PR #4 head match `bbd620f4d197cc66040d37e0eb880a02408990d7`. The validators and box score match that commit byte for byte. [Checkout, recovery and attachment output](recovery.txt)

All five exact Round 4 heads are **RECOVERED** from their original GitHub branches. `git ls-remote --heads origin 'refs/heads/codex/engage-ai-stats-r4-*'` already advertised these heads before Round 5 branch work. The fetched remote refs and reflogs confirmed the same full SHAs. `git fsck --full --no-reflogs --unreachable` exited zero with no unreachable objects. The bundle’s local-only claim differs from the observed remote state. These original refs already satisfied the GitHub push verification rule. This recovery required no ref update or workspace snapshot.

| Round 4 handoff | Status | Exact GitHub advertisement |
| --- | --- | --- |
| R4-1 verification | RECOVERED | `da777a81fc9e7f222707cc35e597dbc14e2cbc3c refs/heads/codex/engage-ai-stats-r4-verification` |
| R4-2 remediation | RECOVERED | `50c19f9bdf68b6eb4c40483f9ad6a2c72692bbff refs/heads/codex/engage-ai-stats-r4-remediation` |
| R4-3 end to end | RECOVERED | `4821675f2ae790d37f8b9529b69bd5310990885f refs/heads/codex/engage-ai-stats-r4-e2e` |
| R4-4 gaps | RECOVERED | `4e03c62381a08a5de99597dd9222af8b452a9e0c refs/heads/codex/engage-ai-stats-r4-gaps` |
| R4-5 readiness | RECOVERED | `dff91ef1ff37ade7d459e435a9a7470f2e57cb0d refs/heads/codex/engage-ai-stats-r4-readiness` |

The [Round 3 run record](https://github.com/eaglevisiondigital/theboss/blob/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records/run-record.md) names `1f73791bd30ea60d143a14d863b3a3fd6451e78e` as its pipeline. The verified R5 baseline is `4821675f2ae790d37f8b9529b69bd5310990885f`, the [R4-3 record](../r4-e2e/records/run-record.md). Its parent is the R4-3 pipeline `211fd379ad06e35b69a7588b117e16c1097127bd`. This line contains the R3 final pipeline, exact R4-2 remediation and the integrated R4 motion extraction, connected local review interface and content-addressed playback. The R4-4 side branch contains a distinct explicit-input validation patch `3961a75e5dfc781673cd3f3022afd7a817acf205`. R5-5 evaluates that patch with the review/connection evidence. R4-1 and R4-5 carry verification and readiness records on their own refs.

## Current baseline verdicts

| Component | R2-1 rerun | Current verdict | Supersession and scope |
| --- | ---: | --- | --- |
| Ingest | 12/12 PASS | **CONFORMS** | Reproves R3 and R4 for scoped, inspected uploads and controlled completed-link attachment. Live YouTube playback and decode are R5-5’s provider verification. |
| Scoreboard OCR | 8/8 PASS | **CONFORMS** | Reproves R3 and R4 for the fixed-view scoreboard role, with actual media binding, strict output and safe time/attribution handling. |
| Shots | 10/10 PASS | **DEVIATES** | R3 lacked any footage-to-identity adapter. R4 added a calibrated fixture path, and R5 independently confirmed that scope. Continuous player tracking, jersey re-acquisition and release association across real fixed-view footage remain open for Lane 9. |
| Review | 8/8 PASS | **DEVIATES** | R3 and R4-1 described local in-browser review and the absent connected host. The recovered baseline now proves the local HTTP contract boundary. Actual Engage-authenticated principals, owning-team role resolution and durable scoped review/certified publication remain open to the BOSS ecosystem lane. |
| Accuracy | 10/10 PASS | **INCOMPLETE** | Reproves R3 and R4’s grader behavior. Real per-category and pilot-gate measurements await David’s Calvary game film and independent stat book and the timed scorekeeper pass on those materials. R5-4 owns the full synthetic verdict on the final integrated line. |

The [48-row verification and reconciliation](inventory.md) lists the exact R2-1 inventory, the V1 clauses, and this run’s result for each item. The corresponding unabridged test lines are in the integrated transcript. The shared inherited tests account for 24 distinct R2-1 titles. R4-1’s [published reconciliation](https://github.com/eaglevisiondigital/theboss/blob/da777a81fc9e7f222707cc35e597dbc14e2cbc3c/engage/video-stats/round4-verification/inventory.md) and the Round 3 transcripts account for every inventory item. All 24 of the component entries that R3 omitted from its targeted commands were included in its integrated coverage. No inventory item is unreconciled. The standalone R4 task transcript was unavailable in this workspace. The published R4-1 record contains the complete inventory and its per-item reconciliation.

## Commands and output

Node v24.22.3, FFmpeg/FFprobe 7.1.5, Tesseract 5.5.0. Commands ran from the repository root at the verified baseline. The material renderer’s HEAD was `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`.

```bash
bash engage/video-stats/run-preview.sh /workspace/work/r5-verification-preview
BOSS_MATERIAL_ONLY=1 node engage/video-stats/r4-e2e/prepare.mjs "$PWD" \
  /workspace/work/r5-verification-material /workspace/work/r5-e2e-r2
node engage/video-stats/round5-verification/probes.mjs \
  /workspace/work/r5-verification-material/synthetic-game.mp4
```

All three commands exited zero. The first ran `node --test "$src"/*.test.mjs "$src"/review-preview/*.test.mjs` (`ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`) and the scripted synthetic post-game preview. The second independently regenerated the byte-identical 79,057-byte canonical synthetic MP4 (`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`). The third verified OCR probes, footage-only Shots behavior, and the scoped HTTP review and restart behavior using those exact bytes. [Integrated output](integrated.txt) · [Media regeneration output](material.txt) · [Probe output](probes.txt)

## Functional findings

The component verdicts include the original R2-1 narrative work orders in addition to the passing inventory. Each entry lists the evidence rerun or the exact condition still open. Code references are relative to `engage/video-stats` at the verified baseline.

| Component and R2-1 finding | V1 clause | R5 disposition and evidence |
| --- | --- | --- |
| Ingest authorization, attachment revisions and the host entry point | `contracts.mjs:21–56`, `post-game.mjs:49–83`, `attach-game-video.mjs` | **PASS**. `✔ checks the team grant and fixed-view requirement before external I/O (0.51117ms)` and `✔ attaches an inspected local video and preserves the scoped revision across host restarts (460.041867ms)`. The controlled connected-channel and compare-and-set tests also ran. |
| Ingest media readability and duration | `contracts.mjs:47–55`, `post-game.mjs:19–46,63–69` | **PASS**. `✔ preview host rejects bad upload before publishing an attachment and checks ownership (90.604923ms)`. The persistent attachment test rejects an overlong segment. The preview processed the inspected MP4. |
| OCR source-to-media provenance | `contracts.mjs:36–56,78–87`, `post-game.mjs:101–126` | **PASS**. `✔ pipeline refuses a mismatched resolver before analysis (5.031108ms)` and `✔ reads period, clock and score from synthetic video at the contract media timestamps (4770.766816ms)`. The standalone OCR caller resolves its media path through the host. |
| OCR undeclared event fields and increasing clock | `contracts.mjs:59–87`, `scoreboard-ocr.mjs:107–138` | **PASS**. `OCR extra event keys: INVALID_CONTRACT; extra confidence keys: INVALID_CONTRACT` and `OCR upward clock: 450000 -> null -> 450050; anchorRefs=[]`. |
| OCR unresolved identity | `contracts.mjs:65–75`, `scoreboard-ocr.mjs:119–138` | **PASS**. `OCR ambiguity: {"playerId":null,"playerConfidence":0,"flags":["ambiguous_jersey"],"anchors":["truth-8"]}`. Jersey recognition belongs to the Shots pipeline. |
| Shots source provenance and short-segment handling | `contracts.mjs:21–76`, `post-game.mjs:101–126`, `shot-video.mjs:81–139` | **PASS**. `✔ rejects a watch source backed by the stats media before either shot entry point runs (99.276666ms)` and `✔ decodes an encoded post-game clip and emits v1 attempts at media timestamps (640.90097ms)`. The integrated mismatch and duration checks ran before analysis. |
| Shots distinct scoped anchor references | `contracts.mjs:59–87`, `shot-draft.mjs` | **PASS**. `✔ detects and projects attempts from rendered fixed-view RGB trajectories (327.315257ms)`. The test checks each V1 event and verifies a duplicate anchor ID throws `INVALID_CONTRACT`. |
| Shots untrusted ID, zero-confidence and ambiguous jersey | `contracts.mjs:65–75`, `shot-draft.mjs`, `review.mjs:173–182`, `box-score.mjs:28–56` | **PASS**. `✔ attributes a shooter only with positive release evidence for a unique jersey on that side (73.894117ms)`. Duplicate numbers after normalization, zero confidence, missing number, unknown side and a raw roster ID without a jersey read leave the player null. It also checks `0` and `00` stay distinct. The certified fixture explicitly preserves the null player in the unattributed row. |
| Shots continuous footage-derived tracking, jersey reacquisition and release association | Architecture ruling 5 with nullable V1 roster identity at `contracts.mjs:65–75`, `calibrated-players.mjs:74–120`, `shot-video.mjs:81–123` | **DEVIATES**. `✔ carries a unique jersey by track through brief occlusion and reacquires after expiry (0.903111ms)` with supplied track observations. `✔ reads a unique visible jersey from decoded footage and abstains without a matching read (2393.375443ms)` with a calibrated synthetic jersey mask. In the byte-identical canonical material, which has no visible jersey pixels, processing with zero supplied identity observations found 16 SYNTHETIC arcs and zero named shooters. The 31,000 ms SYNTHETIC arc was made with null side, null player, zero player confidence and `unresolved_shooter`. The calibrated observer requires known uniform colors, supplied exact jersey masks and proximity to an arc. Lane 9 owns real fixed-view player/jersey tracking and release-association behavior. |
| Review undeclared draft keys, team-only provenance and imported ambiguous IDs | `contracts.mjs:59–99`, `review.mjs:68–85,143–182` | **PASS**. `✔ rejects extra draft data and attribution that bypasses the reviewer (1.012966ms)`. The fixture confirms reasoned team-only correction retains null identity; scoring lands in the unattributed row. |
| Review separate stats/watch and digest-bound coverage | `contracts.mjs:36–56`, `stats-source.mjs`, `review.mjs:143–153`, `review-host.mjs` | **PASS** for the scoped upload preview. The separate-source test ran. The HTTP probe read exact uploaded bytes (`bound media digest matches`) and verified `missing coverage=COVERAGE_REVIEW_REQUIRED` and `pending shots=REVIEW_REQUIRED`. The service tests verify exact score reconciliation before certification. |
| Review connected Engage authorization and durable records | Architecture ruling 3, `review.mjs:20–52,95–122,185–203`, `review-host.mjs` | **DEVIATES**. Local HTTP verified `unsigned=401 reader-draft=403 other-team=403 reader-official=200`, replay stayed at revision 2, a stale command returned `409/STALE_RUN`, and a new host instance from the same inputs returned `revision=1 auditEntries=0`. A local authenticated interface exists. The BOSS ecosystem lane owns Engage principal/role integration and durable, game-keyed run, audit, replay and certified snapshot storage. |
| Accuracy stable attempt pairing, identifiable shooter scoring, diagnostics and certified-run guard | `contracts.mjs:59–87`, `accuracy.mjs:23–122,124–222` | **PASS** for grader behavior. `✔ grades null draft shooters as incorrect on identifiable matched attempts (0.36569ms)`, `✔ shooter grading follows the closest shot pairing independently of input order and shooter IDs (0.342566ms)`, `✔ reports score deltas, OCR confidence, coverage, and review time (0.762979ms)`, and `✔ grades the certified run and keeps external agreement conditional on an independent reference (4.369416ms)`. Paired shooter grading uses shot time, side and value for matching and compares the independently supplied identity afterward. |
| Accuracy independent game agreement, exact box score and timed scorekeeper review | Phase 1 pilot gates and `accuracy.mjs:185–222` | **INCOMPLETE** for the real game. The executed preview’s report identifies `"basis": "synthetic_fixture"`. It demonstrates the harness on a short scripted sample. David owns supplying the Calvary film and stat book, with corresponding independent shot/score/identity references and active scorekeeper timing needed for the real gates. R5-4 measures the full canonical synthetic material on the final line. |

The receipts and records show a dev/preview pipeline. Real accuracy proof waits on David’s Calvary film and human stat book.
