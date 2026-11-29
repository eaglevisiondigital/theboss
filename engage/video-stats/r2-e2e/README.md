# Boss Stats Round 2 synthetic game configuration

The fixture repeats the contract baseline's rendered shot arcs across four
regulation quarters with a cumulative scoreboard. Each quarter runs from
8:00 to 0:00 on the scoreboard. The media is a 48-second synthetic
representation of the full game, with large clock advances between
possessions. No third-party footage or human stat book is used. The two
home players both have jersey 07. The review preserves those shots as
team-only. The third-quarter free throw appears in grayscale to exercise a miss in
the orange-ball detector. The ball remains visible in the review film.

Run from the completed integration checkout. Replace the paths below with
the integration checkout path and this branch's configuration directory.

```sh
node "$R2_E2E_CONFIG/prepare.mjs" "$PWD" .r2-e2e
python3 -m http.server 8765 --bind 127.0.0.1
```

In a second terminal in the integration checkout, run

```sh
node "$R2_E2E_CONFIG/review-browser.mjs" http://127.0.0.1:8765 "$PWD" .r2-e2e
```

The runner needs FFmpeg, FFprobe, Tesseract, Chromium and Playwright.
`CHROMIUM_PATH` and `PLAYWRIGHT_MODULE` override the executable and module.
The review driver plays the entire segment and uses the preview's
controls for edits. It captures successful command calls and results by
wrapping the review service in the browser for that session. Its elapsed
time includes the film playback and browser interactions.

## Measurements that require Calvary film and stat book

- Measure agreement with the human stat book for shot attempts and makes.
- Measure scoreboard period, clock and score synchronization against
  human-reviewed video references.
- Measure shot-attempt precision and recall separately against the 95%
  pilot targets.
- Measure shooter attribution on identifiable matched attempts against
  the 95% pilot target. Log ambiguous attempts separately.
- Compare the reviewed box score to the human stat book for exact
  post-review agreement.
- Measure active human scorekeeper review times and compare their median
  with the five-minute pilot target.

The fixture references are generated. The browser run is agent-driven and
cannot establish these real-film or human-review pilot measurements.
