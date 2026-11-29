# R5-5 fixed-view observations, connected review, and YouTube attachment

Boss Stats is a basketball post-game development preview inside Boss Engage.
R5-1 established the recovered pipeline base at
`4821675f2ae790d37f8b9529b69bd5310990885f`. The Round 4 evidence is retrievable
at the exact advertised commits for the
[gaps record](https://github.com/eaglevisiondigital/theboss/blob/4e03c62381a08a5de99597dd9222af8b452a9e0c/engage/video-stats/round4-gaps/README.md)
and the [YouTube record](../r4-e2e/records/youtube.md).

## Automatic motion-shutter observations — RESOLVED on the synthetic material

R4-4 recorded a working luminance motion observer at `6734c9e`. The recovered
Round 5 base contains the equivalent implementation at `ac33694`. On the
configured fixed stats feed, `shot-video.mjs` decodes the frames, prioritizes
the existing color detector, and falls back to the luminance observer in
`motion-shutter.mjs` within an operator-configured rectangle that excludes the
scoreboard. The resulting ball position and confidence are detector inputs.
The post-game output remains the v1 game, timestamped draft events, and OCR
anchors.

The proof ran the observer on the canonical SYNTHETIC MP4, with geometry and
the motion region supplied and zero hand-entered release or player
observations. The video was 79,057 bytes with SHA-256
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
The output reports `"colorOnlyEvents":15,"motionEnabledEvents":16,"fallbackObservations":8`.
The eight detections span 31,000 through 31,700 ms. The recovered draft event
`draft-shot-31000` passes the existing event interface with `side:null`,
`playerId:null`, and player confidence zero. Its provisional two-point value
requires review against the SYNTHETIC free throw. The separate connected-host
run used the archived fixture release hints, as implemented in
`r4-e2e/prepare.mjs`. Both proof cases are logged in [proof.txt](proof.txt).
Validation of the observer under real court motion, changing lighting, and
occlusion remains with the Boss Stats pipeline owner.

## Connected Engage review host — REMAINDER

R4-4 demonstrated the loopback host and left the Engage host integration with
the BOSS ecosystem lane. R5 carries the recovered host from `87530a0` and
`211fd37`. Commit `5827748915c06401619be7931fef80d23a491dfb` restores the
explicit contract-input guard for missing event or anchor arrays from the
recovered R4 gap branch. The existing review service validates the supplied
game-scoped draft against its event stream.

The browser proof consumed a freshly generated SYNTHETIC post-game run
(`demo-org/r2-full-synthetic-game`, 16 draft events, 48 OCR anchors), sought from
the event row to 3,000 ms in the uploaded clip, and deleted that event through
the browser UI. The server updated the draft from 16–4 to 14–4. Scripted review
commands exercised replay, stale command rejection, and event replacement.
Browser certification published the SYNTHETIC 16–4 box score at revision 50
with 12 highlights. Missing authentication received 401. Wrong-team,
wrong-organization, draft access with only the certified-read grant,
wrong-team commands, and certified access without the certified-read grant
each received 403. The proof also rejected a missing event array and a draft
box score with the wrong game ID. [Baseline proof](proof.txt)

The same proof passed with R5-3's connected client code
`7341525` applied on a detached verification checkout at
`1754b4b2c139211e1eb3c69d77d9b5e76cd4efd7`. [R5-3 client proof](proof-review.txt)

**Owner of the remainder** — BOSS ecosystem lane. The Engage host needs to map
its authenticated organization, team, and role context to an actor, enforce
the attached source's owning-team `scorekeep` policy and the separate
`read-certified` policy, resolve the authorized stats recording, and provide
durable organization/game/run-keyed storage. Each review mutation needs to
commit the event and run revisions, audit entry, replay result, and any
certified snapshot atomically. The existing v1 interface carries the scoped
event stream, draft box score, review commands, confirmed box score, and clip
list. The proof uses loopback, operator-configured principals, and in-memory
review state.

## Post-game YouTube attachment — REMAINDER

R4-3 recorded controlled provider attachment and decode, blocked live metadata,
and blocked player startup. R5 reran all three steps. The sample is the Lakeland
PBS basketball segment `KQhC5yYb-7U`. The recovered record cites a Wikimedia
Commons capture of the uploader's CC BY 3.0 declaration. It is a candidate for
a playback probe and its suitability as a fixed elevated stats recording
remains unverified. [Sample](https://www.youtube.com/watch?v=KQhC5yYb-7U)
· [License record](https://commons.wikimedia.org/wiki/File:BSU_Basketball_Getting_Ready_For_Conference_Play.webm#Licensing)

| Step | Fresh result | Remainder and owner |
| --- | --- | --- |
| Connected channel lookup and saved attachment | The controlled resolver attached locator `abcDEF12345` and read it back under `r4-youtube-probe`. Real metadata returned `YOUTUBE_LOOKUP_UNAVAILABLE`. The process had no YouTube Data API key and the Google API tunnel returned HTTP 403. | Engage channel integration owner supplies authorized YouTube provider access and a connected-channel registration for a qualified sample. Preview environment owner supplies outbound access. |
| Playback in the browser | Chromium attempted the real iframe bootstrap and reported `net::ERR_TUNNEL_CONNECTION_FAILED` with the UI showing “YouTube could not be loaded.” Shell probes of the watch and iframe URLs received CONNECT HTTP 403. The player reported `playbackEstablished:false`. | Preview environment owner provides player and media access for the verified qualified sample. |
| Game-keyed ingest events from a playable source | The default host produced `STATS_MEDIA_UNAVAILABLE`. With controlled metadata and the byte-identical SYNTHETIC MP4 as decoder input, the pipeline emitted 15 events and 48 anchors under the probe game. | Engage media adapter owner provides an authorized decoder input matching the attached YouTube video, after the channel, qualified sample, and playback are established. |

[Application output](youtube.txt) · [Network and runtime output](network.txt)

## Reproduce

Commands run with Node 24.22.3, Chromium 156, FFmpeg 7.1.5 and Tesseract 5.5.0.
Set `PLAYWRIGHT_MODULE` to the local Playwright entrypoint and
`CHROMIUM_PATH` if Chromium lives outside `/usr/bin/chromium`.
Use a separate worktree at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58` for
`RENDERER_CHECKOUT`, and use a scratch destination for `RUN_DIR`.
The inherited probe filenames retain their R4 names.

```sh
node engage/video-stats/r4-e2e/prepare.mjs "$PWD" "$RUN_DIR" "$RENDERER_CHECKOUT"
git show 4e03c62381a08a5de99597dd9222af8b452a9e0c:engage/video-stats/round4-gaps/prove.mjs > engage/video-stats/r4-e2e/.r5-gap-proof.mjs
node engage/video-stats/r4-e2e/.r5-gap-proof.mjs "$RUN_DIR/synthetic-game.mp4" "$RUN_DIR"
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
```

Start the static loopback preview in a second terminal from the same checkout,
then run the YouTube application probe from the first.

```sh
ln -s "$RUN_DIR" .r4-e2e
python3 -m http.server 8755 --bind 127.0.0.1
node engage/video-stats/r4-e2e/youtube-probe.mjs "$PWD" .r4-e2e http://127.0.0.1:8755
```

The independent network check used
`curl -L -sS --max-time 8 -o /dev/null -w 'http=%{http_code} connect=%{http_connect}\n' "$url"`
for the four URLs quoted in [network.txt](network.txt). The integrated suite
reported `tests 38`, `pass 38`, and `fail 0`. Both focused runs reported
`tests 2`, `pass 2`, and `fail 0`.
[Preparation output](prepare.txt) · [Integrated output](integrated.txt)
