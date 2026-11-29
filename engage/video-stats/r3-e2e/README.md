# Boss Stats Round 3 synthetic game run

This basketball post-game development preview inside Boss Engage reuses the
Round 2 full-game fixture. The generated MP4 represents four complete
8-minute scoreboard quarters in 48 seconds. The material comes from the Round
2 E2E configuration at `11e69769489e9ae8f9b44aecdb4f4be6a27a61ab` and uses the
fixture renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`. The input
contains no third-party footage. Fixture-only release hints from Round 2 are
passed through the Round 3 release tracker. They are generated observations
and are not a real player or jersey recognition test.

Run in a clean checkout of the [final pipeline head recorded for this
run](records/run-record.md). Set `R3_E2E_CONFIG` to this records branch's
`engage/video-stats/r3-e2e` directory and `R2_MATERIAL_CHECKOUT` to a
checkout of the Round 2 renderer commit above. Use an absolute Playwright
module path if the package is unavailable from the records directory.

```sh
node "$R3_E2E_CONFIG/prepare.mjs" "$PWD" .r3-e2e "$R2_MATERIAL_CHECKOUT"
python3 -m http.server 8765 --bind 127.0.0.1
```

In a second terminal from the pipeline checkout, run

```sh
node "$R3_E2E_CONFIG/review-browser.mjs" http://127.0.0.1:8765 "$PWD" .r3-e2e
```

The runner requires Node.js, FFmpeg, FFprobe, Tesseract, Chromium, and
Playwright. Set `CHROMIUM_PATH` to override `/usr/bin/chromium`. The browser
driver exercises the preview's actual controls on the matching media. The
timed pass includes full playback and the review and certification actions.
The test harness records the review service's command results and the
certified snapshot, then grades the complete set of reviewed events using
the final pipeline's `gradePostGame` API.

[Run record](records/run-record.md) · [Runtime output](records/console.txt)
