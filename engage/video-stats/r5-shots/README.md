# Boss Stats Round 5 Shots

**Verdict — STILL DEVIATES.** The remediated development preview passes the ten R2-1 Shots inventory checks and three independently captured SYNTHETIC browser checks. General automatic player tracking, jersey reacquisition and release association from fixed-view game footage are still open to Lane 9. The historic Round 4 acceptance screenshot set is unavailable for exact replay.

## Checkout and evidence

This basketball post-game development preview inside Boss Engage was developed in `/workspace/work/r5-shots`, a worktree of `https://github.com/eaglevisiondigital/theboss.git`. R5-1 verified base `4821675f2ae790d37f8b9529b69bd5310990885f` and published its [inventory and verdict](https://github.com/eaglevisiondigital/theboss/tree/3f11350d495cec637446f183f0ca97c674b537ed/engage/video-stats/round5-verification). The 73,849-byte presentation attachment `BOSS_Basketball_Simulation.html` returned SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`.

The exact Round 4 remediation head was already advertised by origin, contrary to the bundle's local-only claim.

```text
50c19f9bdf68b6eb4c40483f9ad6a2c72692bbff refs/heads/codex/engage-ai-stats-r4-remediation
3f11350d495cec637446f183f0ca97c674b537ed refs/heads/codex/engage-ai-stats-r5-verification
```

R3-1's [disposition record](../round3-remediation/README.md) and R4-2's [published record](../round4-remediation/README.md) each name one unresolved Shots work item. The `7/7` and `9/9` counts characterize their component test commands. R5-1 reconciled those commands to the ten R2-1 inventory items and re-ran all ten successfully. The R4-2 record does not name the claimed two failed screenshots or list their contents. The standalone R4 task transcript and screenshots were unavailable. A `git ls-tree -r --name-only` search of the five exact Round 4 heads (`da777a8`, `50c19f9`, `4821675`, `4e03c62`, `dff91ef`) returned no Shots image files. R4-3's browser script has an optional review screenshot path, and its published commit has no corresponding image. The screenshots below establish present behavior using fresh browser runs.

## R2-1 inventory and carried findings

All ten inventory items appear below in R5-1 order. The integrated transcript contains their direct test output. R3 closed source provenance on the trusted path and unique scoped anchor IDs in `c6ec300fc385654f02b04b243a9d0afc85220e80`. The same change made positive observed jersey evidence and a unique side roster match prerequisites for a named shooter. R4 added watch/stats collision checks to both Shots entry points in `2171d655df475a3b9bfaf8edfad13b507e0b5d35`. The remediated line preserves those protections.

| # | R2-1 item | Clause and remediated result |
| ---: | --- | --- |
| 1 | requires a separate watch source and qualified stats source | **PASS**. `contracts.mjs:21–56` and `stats-source.mjs`. Direct frame and video tests reject a common watch locator. The browser check rejects a common digest, unqualified view and mismatched upload bytes. The integrated host duration and resolver guards run before analysis. |
| 2 | applies org, owning-team and explicit scorekeeper policy on the server | **PASS**. `review.mjs:20–33,48–52,56–62,95–103`. The scope check and the host's owning scorekeeper 200 / wrong-team 403 both passed. |
| 3 | rejects stale revisions and replays commands without a second mutation | **PASS**. `contracts.mjs:89–99` and `review.mjs:125–157`. Integrated revision and replay checks passed. |
| 4 | gates certification on attribution, coverage and exact reconciliation | **PASS**. `review.mjs:143–182` and `box-score.mjs:23–25`. Integrated certification gates and the browser team-only confirmation check passed. |
| 5 | certifies the exact box score and preserves certified clip and score revisions | **PASS**. `review.mjs:143–153,185–203` and `box-score.mjs:28–56`. The certified SYNTHETIC ambiguous attempt had null player ID and its two points in the unattributed row. The revisioned score and clip test passed. |
| 6 | checked-in UI fixture matches the server outputs | **PASS**. `review.mjs:95–122` and `box-score.mjs:28–56`. Checked-in fixture comparisons passed. |
| 7 | detects and projects attempts from rendered fixed-view RGB trajectories | **PASS**. `contracts.mjs:59–87` and `shot-draft.mjs`. The independent tests check V1 pending draft fields and fail on duplicate game/source anchor IDs. |
| 8 | keeps outcome and attribution uncertain when the descending ball is obscured | **PASS**. `contracts.mjs:59–75` and `shot-draft.mjs`. The obscured event retains unknown outcome and null identity. The roster-specific test also rejects unsupported or zero-confidence identity, and keeps duplicate jersey identities null. |
| 9 | separates two shots when the tracked ball stays visible between attempts | **PASS**. `contracts.mjs:59–72` and `shot-draft.mjs`. Distinct shot timestamps survive a rebound with continuous ball detections. |
| 10 | decodes an encoded post-game clip and emits v1 attempts at media timestamps | **PASS**. `contracts.mjs:21–76` and `shot-video.mjs`. Encoded timestamp controls and footage-only optical checks passed. |

| Remaining item | Failure history, fix and closing evidence |
| --- | --- |
| Footage-derived continuous tracks, jersey reacquisition and release association. Architecture ruling 5 and `contracts.mjs:59–75` | **STILL DEVIATES.** R2-1 observed caller-hinted identity and no continuous player vision. R3's `8fc4867f3af34189e25822c2e2e2cda7a870f9d3` proved track identity persistence/reacquisition on supplied observations. R4's `2171d655df475a3b9bfaf8edfad13b507e0b5d35` added calibrated uniform components, exact templates and a single-frame proximity association. R5-1 independently verified that the byte-identical canonical clip has no visible jersey evidence. R5's `af959829e9a8545d154152170e5926a27cd62126` requires consecutive unique near-ball observations on the same track before optical attribution, aligns the event to the ensuing rise, and permits tightly bounded calibrated template differences only with a separated best number. The encoded SYNTHETIC positive case resolves `a1` at 5,000 ms with confidence 0.65. An otherwise matching jersey next to the ball for one frame has null identity, as do duplicates in a side roster. On the canonical footage without supplied identity, the run again gives 16 SYNTHETIC arcs and zero named players. The code still needs a general player detector for overlapping or non-separable uniform components, jersey recognition beyond camera-specific templates, and release-to-track validation on representative labeled fixed-view captures. Lane 9 owns that work. |
| Historical Round 4 screenshot set | **FAIL to reproduce historical set.** R4-2's recovered record documents source, attribution and review behavior but gives no screenshot filenames, captures or per-screenshot assertions. The task summary gives a count of two failures out of three without naming them. Exact replay requires the missing acceptance artifacts or original assertions from the Round 4 task record. Lane 9 owns that evidence boundary. |

The authoring diff for frozen `contracts.mjs`, `box-score.mjs`, `fixture.mjs`, `synthetic.mjs` and `ui-fixture.v1.json` against `bbd620f4d197cc66040d37e0eb880a02408990d7` was empty. No contract change was needed.

## Current acceptance screenshots

All three are fresh Chromium captures of the local development preview. The accompanying script verifies the service and browser states before capturing.

| Screenshot | Result and evidence |
| --- | --- |
| [qualified-stats-source.png](qualified-stats-source.png) | **PASS.** Browser playback bytes match the digest of `stats-1`, the qualified source. `watch-1` remains separate. Owning scorekeeper HTTP returned 200 and a different team's scorekeeper got 403. The same-media collision, unqualified view and mismatched bytes rejected with their named errors. |
| [unique-tracked-shooter.png](unique-tracked-shooter.png) | **PASS on the SYNTHETIC optical clip.** The selected 5,000 ms event seeks the video and shows `#00 Demo Away One` (`a1`), confidence 0.65. The counterpart with the same visible jersey and no prior possession produces null player ID. |
| [ambiguous-jersey-unattributed.png](ambiguous-jersey-unattributed.png) | **PASS on the SYNTHETIC review fixture.** The duplicate `07` made attempt has null player ID and `ambiguous_jersey`. A premature confirm rejects. The owning scorekeeper records a reason for team-only attribution, confirms, attests coverage and certifies the 2–0 box score. Its two home points appear in the separate unattributed row with null player ID. The optical test independently exercises a duplicate roster match. |

## Commands and quoted output

Node v24.22.3, FFmpeg 7.1.5 and Chromium 156.0.8078.79. The SYNTHETIC browser acceptance fixture uses a short distinct optical clip with deliberately drawn uniforms. The canonical footage-only probe reads the byte-identical R2/R3/R4 clip and verifies its digest first.

```bash
node --test --test-reporter=spec engage/video-stats/shot-draft.test.mjs
node --test --test-reporter=spec engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
PLAYWRIGHT_MODULE=/opt/codex/cua_node/lib/node_modules/playwright/index.mjs \
  node engage/video-stats/r5-shots/acceptance.mjs engage/video-stats/r5-shots \
  /workspace/work/r5-e2e-prepare/synthetic-game.mp4
```

All three exited zero. The first printed `ℹ tests 9`, `ℹ pass 9`, `ℹ fail 0`. The second printed `ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`. The browser output lists the exact results and data under each named screenshot. See the full [Shots output](shots.txt), [integrated output](integrated.txt) and [browser output](acceptance.txt).
