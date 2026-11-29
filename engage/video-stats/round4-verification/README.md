# Boss Stats Round 4 baseline verification

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Checkout and input receipt

The fetch and push remote was `https://github.com/eaglevisiondigital/theboss.git`. The remote Round 3 end-to-end record head was `3fad35d251cb4c5d4a085bf489f7480612fee026`. Its run record names the tested pipeline head `1f73791bd30ea60d143a14d863b3a3fd6451e78e`, which matches the pre-audit checkout HEAD and remote `codex/engage-ai-stats-r3-polish-integration`. The frozen contract head was `bbd620f4d197cc66040d37e0eb880a02408990d7`. The diff of `contracts.mjs` and `box-score.mjs` against it exited 0 with no output.

The attached `BOSS_Basketball_Simulation.html` arrived at 73,849 bytes. SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17` matches the bundle.

## Current component verdicts

| Component | Full R2-1 inventory rerun | Component verdict | Basis |
| --- | ---: | --- | --- |
| Ingest | 12/12 PASS | CONFORMS | The inspected upload host and the controlled connected-channel attachment path satisfy the R2-1 checks. Live linked-video playback and event extraction are separate R4-3 verification work. |
| OCR | 8/8 PASS | CONFORMS | The integrated decoder binds to the selected attachment, validates event output and preserves unresolved identities. This is scoreboard OCR. Player vision is graded under Shots. |
| Shots | 10/10 PASS | DEVIATES | Automatic fixed-view player/jersey/release association is absent in the R3 pipeline. The decoder preserves uncertainty when observations are unavailable. |
| Review | 8/8 PASS | DEVIATES | The service enforces the contract with injected policy. The actual screen uses a local principal and in-memory state, leaving the connected Engage review host unresolved. |
| Accuracy | 10/10 PASS | INCOMPLETE | Harness metrics were verified using synthetic references. Real attempts, makes, score sync, shooter attribution, exact agreement and median active review time await David's Calvary film and stat book and the corresponding review runs. |

The [full per-item verification and reconciliation](inventory.md) accounts for all 48 component entries and records every check's test output and contract reference. Those entries cover 24 distinct test cases because the inherited service cases recur across branches. Round 3 used targeted commands that omitted inherited cases for four components. Its integrated transcripts show those omitted cases still ran. The additional targeted cases are identified individually. No test-title discrepancies remain unreconciled. The R2-1 audit has no separately numbered requirements table with those counts, so the narrative findings need their own evidence below.

These verdicts re-establish the five Round 3 component verdicts at the full recorded test scope. The source record at `bc67b268` closed most Shots and Review remediation items and left one open for each component. The bundle's wording that each component deviated on every graded item conflates passing suite counts with remediation findings. The audit at `d47586b0` and Round 3 disposition records govern.

## Commands and output

Node v24.22.3, FFmpeg and FFprobe 7.1.5, Tesseract 5.5.0. Commands ran from the worktree root.

```bash
git diff --exit-code bbd620f4 -- engage/video-stats/contracts.mjs engage/video-stats/box-score.mjs
bash engage/video-stats/run-preview.sh /workspace/work/r4-verification-preview
node engage/video-stats/round4-verification/probes.mjs
```

The preview command runs `node --test "$src"/*.test.mjs "$src"/review-preview/*.test.mjs` and then an integrated synthetic ingest, draft, scripted review and grading flow. All 36 tests passed, with zero failures. The preview command and the supplemental probes exited 0. The resulting [integrated transcript](integrated.txt) and [probe output](probes.txt) are checked in.

## Narrative findings

| R2-1 narrative check | R4 verdict at baseline | Evidence |
| --- | --- | --- |
| Ingest host grants, revision checks, and host entry point | PASS | The integrated test rejects family attachment before I/O and checks persistent revisions and org isolation in the local host. The controlled completed link and local file use the same compare-and-set. See tests titled “attaches an inspected local video” and “a connected-channel completed YouTube link”. R3-2's attachment command record supplies the CLI invocation. `contracts.mjs:21–56`, `post-game.mjs:49–83`, and `attach-game-video.mjs`. |
| Upload readability and media duration | PASS | “Preview host rejects bad upload before publishing an attachment” and “attaches an inspected local video” ran and passed. The latter rejects an overlong segment and attaches a generated MP4. The integrated preview processes an inspected upload, with 11 OCR anchors and four draft events. `contracts.mjs:47–55`, `post-game.mjs:19–46,63–69,110–120`. |
| OCR actual source binding | PASS | Integrated mismatch test rejects a wrongly resolved upload before decode, then the integrated preview reads the correctly resolved media. The standalone OCR entry point expects a trusted resolver path. Live YouTube media requires an authorized resolver. `contracts.mjs:36–56,78–87`, `post-game.mjs:100–121`. |
| OCR extra event keys and upward clock change | PASS | Probes reject a top-level extra and an extra confidence key as `INVALID_CONTRACT`; the 200 ms bracket from 450000 to 450050 remains unsynchronized. `contracts.mjs:59–87`, `scoreboard-ocr.mjs:107–138`, and `imported-events.mjs`. |
| OCR attribution and review gates | PASS | The exact sync probe emits `playerId:null`, player confidence `0`, flag `ambiguous_jersey` and anchor `truth-8`. The review suite exercises authorizations, revisions, replay and certification. The player vision responsibility is under Shots, as recorded by R3-1. `contracts.mjs:59–87`, `scoreboard-ocr.mjs:119–138`, `review.mjs:125–182`. |
| Shots source provenance and short segment | PASS | The integrated host rejects the wrong upload digest before analysis and checks full declared segment duration. The encoded-clip test passes. The low-level decoder expects a trusted resolved path. `contracts.mjs:36–76`, `post-game.mjs:106–121`, and `shot-video.mjs:75–128`. |
| Shots v1 shape and anchor referential consistency | PASS | The rendered trajectory test validates each event against v1 and rejects duplicate anchor IDs as `INVALID_CONTRACT`. Untimed and uncertain outcome paths passed. `contracts.mjs:59–87`, `shot-draft.mjs:132–174`. |
| Shots same-side hinted ID, zero-confident or ambiguous jersey | PASS | The targeted unique-jersey test rejects a caller's raw player ID without jersey evidence, a zero-confidence jersey, a mismatched number, an unknown side, and duplicate roster numbers after normalization. One matching number resolves to the appropriate side's roster. The encoded test produces IDs `[null,"a1","a1",null]` with fixture observations. The ambiguity case enters review without guessed identity and the existing certification test retains a separate unattributed row after reasoned team-only correction. `contracts.mjs:65–75`, `shot-draft.mjs:152–174`, `review.mjs:173–182`. |
| Shots continuous tracking, jersey reacquisition and association from footage | DEVIATES | The adapter-fed track-memory test passes retention through a brief occlusion, expiry, positive reacquisition, and conflicting same-frame evidence. The unassisted decoded-clip probe produces four shot timestamps (3000, 5000, 7000, 9000), all with null shooter, confidence 0, and `unresolved_shooter`. `shot-video.mjs:78–112` invokes an external player/release adapter when provided. `shooter-track.mjs:5–36` retains observations under the adapter's track ID. The pipeline still lacks the automatic player detector/tracker, jersey reader and release association needed to populate those observations. `contracts.mjs:59–75` and architecture ruling 5. |
| Review draft schema, team-only provenance and ambiguous imported ID | PASS | The draft import regression rejects unknown event/confidence keys, model-seeded `team_only`, and an ambiguous model event with a populated player. Baseline certification tests still require a reason for team-only correction, exact scoring reconciliation and coverage review. `contracts.mjs:59–99`, `review.mjs:75–85,143–182`. |
| Review separate watch/stats media and coverage | PASS for integrated local upload | The import regression rejects known watch/stats locator or digest collisions. The R3-4 browser record at `3fad35d2` exercises matching uploaded bytes and human coverage attestation through the preview. The current integrated check exercises server-side denial before certification without coverage and the exact certified result. Live YouTube playback remains unverified here. `contracts.mjs:36–56`, `stats-source.mjs:3–7`, `review.mjs:143–153`. |
| Review connected host and persisted outputs | DEVIATES | The probe rejects a family principal at run start and demonstrates a second service instance cannot read the prior draft. The existing scope/replay/certification tests pass. `review.mjs:18–33,95–122,194–203` uses a per-instance store and injected permission functions. `review-preview/review-screen.mjs:35–51` injects a preview-local principal. Engage needs a connected authenticated principal, organization/owning-team policy and persistent scoped review and official artifacts. |
| Accuracy comparable categories, shooter matching and same-run grading | PASS | Eight grader tests ran within the 36-test suite, including one-to-one scope/tolerance enforcement, null draft shooter against identifiable reference, report diagnostics and coherent certified snapshots. The scripted synthetic fixture yielded four of four attempts, three of three makes, and 11 of 11 anchors. Those numbers are synthetic fixture agreement. `contracts.mjs:59–87`, `accuracy.mjs:48–78,83–122,124–171,185–222`. |
| Accuracy human review and real stat-book reference | INCOMPLETE | The current preview exercises scripted actions. R3-4 records screen operation on synthetic footage. The live pilot gates require the David-provided Calvary film and independent stat book, measured active review by scorekeepers, and the corresponding grounded attempt, make, score and shooter references. Accuracy remains conditional on the supply and review run. |
