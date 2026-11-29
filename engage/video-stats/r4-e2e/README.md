# Boss Stats Round 4 synthetic game run

This basketball post-game development preview inside Boss Engage reuses the
same generated 48-second basketball game used in R2 and R3. The preview
runner exercises the actual review controls in Chromium with the archived
synthetic reference as its guide. Review timing includes full playback.

Check out the [recorded pipeline head](records/run-record.md) and the
material renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` in separate
worktrees. In the pipeline checkout set `R4_E2E_CONFIG` to an absolute
path to this directory, and `R2_MATERIAL_CHECKOUT` to the renderer worktree.
Use Node.js, FFmpeg, FFprobe, Tesseract, Chromium and Playwright. Set
`PLAYWRIGHT_MODULE` to the absolute Playwright entry point if normal module
resolution cannot find it, and set `CHROMIUM_PATH` to override
`/usr/bin/chromium`.

```sh
node "$R4_E2E_CONFIG/prepare.mjs" "$PWD" .r4-e2e "$R2_MATERIAL_CHECKOUT"
python3 -m http.server 8768 --bind 127.0.0.1
```

With the local server running, execute these commands in another terminal
from the pipeline checkout.

```sh
node "$R4_E2E_CONFIG/review-browser.mjs" http://127.0.0.1:8768 "$PWD" .r4-e2e
node "$R4_E2E_CONFIG/youtube-probe.mjs" "$PWD" .r4-e2e http://127.0.0.1:8768
```

[Three-run record](records/run-record.md) · [R2 and R3 comparison](records/comparison.md) · [Post-game YouTube link verification](records/youtube.md)
