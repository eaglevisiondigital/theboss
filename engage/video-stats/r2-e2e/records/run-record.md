# R2-3 end-to-end run

**Integration commit** `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`

**Run** `r2-full-synthetic` on game `r2-full-synthetic-game`, a dev preview
with a generated fixed view and a separate watch reference. All four
8-minute scoreboard quarters are represented in 48 seconds of compressed
media. The locally uploaded MP4 has SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The synthetic source and reference data are generated from repository
fixtures. No external media or real stat book was used.

The [PlayOn test game](https://github.com/playon/basketball-analysis-samples#camera-behavior)
is published for testing and uses a panning, zooming broadcast feed with
only half the court typically visible. The
[Spiroudome dataset](https://ispgroup.gitlab.io/code/spiroudome/#terms-of-use)
limits use to non-commercial research. The
[HCTV varsity game upload on Commons](https://commons.wikimedia.org/wiki/File:Boys_Varsity_Basketball_v._Peoples_-_MARCH_7,_2026.webm#Licensing)
has a pending external license review. The synthetic run uses a qualified
source available to this build.

The [draft run](run.json) records 15 attempts and 48 OCR samples. The
[draft box score](draft-box-score.json) was home 16, away 3. The agent-driven
pass played the full 48 seconds in Chromium, clicked all 15 draft event
rows to check exact video seeks, then ran 8 corrections, 16 confirmations,
1 exclusion, 2 adds and 1 certification. The first-quarter missed
three-pointer was excluded and re-entered to exercise the delete control.
The third-quarter free throw was added after the orange-ball detector
missed its grayscale rendering. [Command and seek log](reviewer-action-log.json)

The [certified box score](confirmed-box-score.json) was 16–4, exactly equal
to the expected final score. The one-point gain for away came from the
added free throw. The eight home attempts remained team-only in the
official box score. Four draft attempts had duplicate jersey evidence,
and four had no usable shooter hint.

The [accuracy report](accuracy.json) covers the same run and the
[generated reference](truth.json). Draft precision was 15/15, draft
attempt recall was 15/16, and scoring play coverage was 11/12. The
reviewed event results covered 16/16 attempts and 12/12 makes. OCR
matched 48/48 generated references, with minimum confidence 0.882, median
0.962 and maximum 0.966. Draft shooter attribution matched 7/7
identifiable attempts using synthetic hints. The same check on confirmed
events matched 8/8. These figures characterize this synthetic fixture.
The active review elapsed 50.969 seconds. The [runtime output](console.txt) and action log capture the elapsed
browser review time including playback.

The Calvary measurements remain pending and are listed in the
[run configuration](../README.md#measurements-that-require-calvary-film-and-stat-book).

## Runtime

Node v24.22.3, FFmpeg and FFprobe 7.1.5, Tesseract 5.5.0, and Chromium
156.0.8078.79. The commands and Playwright module override are described
in the [run configuration](../README.md).
