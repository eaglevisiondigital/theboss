# Boss Stats Round 7 Shots

Boss Stats is a basketball post-game development preview inside Boss Engage.

## S1b • FIXED AND RE-PROVEN

The [landed autopsy addendum](https://github.com/eaglevisiondigital/theboss/blob/72c1c9f922f490334517d9c53e1a1f9834ac1dc4/engage/video-stats/round7-autopsy/s1-addendum.md#s1b-encoded-attempt-omitted-after-visible-pre-release-possession) assigns S1b to Shots. On the round's remote-verified base `1ea13c1482c19869ff7dbcd9105487b1dfadb55d`, the uncalibrated SYNTHETIC clip with a visible stationary ball before release returned `"footageOnly":{"event":null,"detectedTimes":[3000,7000,9000]}`. The matching calibrated clip and the uncalibrated control without the stationary lead-in detected the 5,000 ms SYNTHETIC arc. [Before output](https://github.com/eaglevisiondigital/theboss/blob/72c1c9f922f490334517d9c53e1a1f9834ac1dc4/engage/video-stats/round7-autopsy/optical-controls.txt)

Fix commit [`1752297fa7c11916dc61c56317cc646fb32a3f88`](https://github.com/eaglevisiondigital/theboss/commit/1752297fa7c11916dc61c56317cc646fb32a3f88) identifies the start of flight when a nearly stationary ball begins two sufficiently rising steps without an observer supplying a possession flag. The existing arc check validates the resulting flight. The player matching logic still requires a trusted read and a unique roster match. The encoded regression requires the full four-event timeline and null identity without calibrated evidence. Contract and box-score diffs against the frozen V1 commit were empty. The successful browser controls cover qualified stats versus watch source separation, owning-team permissions, and a separate unattributed row for the duplicate jersey.

The rerun on byte-identical optical-control footage, SYNTHETIC SHA-256 `5f835ec08df1670695dd9e1810561fc977347926d3f120f2b91dcc42fc22bdd2`, exited zero. The uncalibrated SYNTHETIC event is now at 5,000 ms with `"playerId":null,"confidence":0`, flags `projected_release` and `unresolved_shooter`, and detected times `[3000,5000,7000,9000]`. The calibrated private-template control still gives `a1` with SYNTHETIC confidence 0.65. Proximity alone and the control without the overlay both leave the shooter null. [Executed autopsy rerun](optical-controls.txt)

The canonical clip from R2 renderer `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` retains SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The browser harness reports 16 SYNTHETIC arcs, zero named shooters, and the SYNTHETIC 31,000 ms motion-shutter arc with null side and player. [Browser output](browser.txt)

The addendum records S1a's acceptance artifact, S1c's general tracking evidence gap and S2's missing historical screenshot archive. The S1b fix closes the isolated ball-flight omission.

## Executed reproduction

```bash
git show 72c1c9f922f490334517d9c53e1a1f9834ac1dc4:engage/video-stats/round7-autopsy/optical-controls.mjs \
  > engage/video-stats/round7-shots/.autopsy-optical-controls.mjs
node engage/video-stats/round7-shots/.autopsy-optical-controls.mjs
node --test --test-reporter=spec engage/video-stats/shot-draft.test.mjs
node --test --test-reporter=spec engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
PLAYWRIGHT_MODULE=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs \
  node engage/video-stats/r6-shots/acceptance.mjs /workspace/work/r7-shots-browser \
  /workspace/work/r7-autopsy-runs/material/synthetic-game.mp4
git diff --exit-code bbd620f4 -- engage/video-stats/contracts.mjs engage/video-stats/box-score.mjs \
  engage/video-stats/fixture.mjs engage/video-stats/synthetic.mjs engage/video-stats/ui-fixture.v1.json
```

All commands exited zero. The [Shots component suite](component.txt) printed `ℹ tests 9`, `ℹ pass 9`, `ℹ fail 0`. The [integrated suite](integrated.txt) printed `ℹ tests 38`, `ℹ pass 38`, `ℹ fail 0`. The [browser transcript](browser.txt) contains three SYNTHETIC `"verdict":"PASS"` results, including HTTP 200 for the owning scorekeeper and HTTP 403 for the wrong team. The ambiguous jersey remained null before and after review, with two SYNTHETIC points in the unattributed row.
