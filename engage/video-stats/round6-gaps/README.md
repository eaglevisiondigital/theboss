# Boss Stats Round 6 gaps

Boss Stats is a basketball post-game development preview inside Boss Engage.

The verified Round 5 pipeline base is `55727aba184a2da2c428c218579ed5e8f6051aa3` on `codex/engage-ai-stats-r5-accuracy`. The [Round 5 closing record](https://github.com/eaglevisiondigital/theboss/blob/aee5b772bdb780616edf9667f46665ae9377a134/engage/video-stats/r5-e2e/records/run-record.md) identifies this as the tested head. The prior dispositions below come from the [R5-5 record at 15b9a574](https://github.com/eaglevisiondigital/theboss/blob/15b9a5742c83e945369e424247817c81d4aa2991/engage/video-stats/round5-gaps/README.md). Its review and YouTube dispositions were both REMAINDER.

## Automatic motion-shutter observations — RESOLVED on SYNTHETIC material

Round 5 proved automatic extraction on the canonical fixed-view SYNTHETIC clip. Round 6 reproduced it on the verified base and on the landed R6-2 review head `ac40467683716b8a4cb841212eb76ef797ca95fc`. The motion extraction implementation remains the one recovered at `ac33694`; the Round 6 Shots work concerns player attribution.

The SYNTHETIC clip was 79,057 bytes and matched SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The baseline color detector returned 15 events. With the geometry and fallback rectangle configured and zero hand-entered release or player observations, the SYNTHETIC run returned 16 events and 8 fallback observations from 31,000 to 31,700 ms. The recovered v1 event `draft-shot-31000` remained pending with null side and player and player confidence zero. The provisional two-point value still needs human review against the SYNTHETIC free throw. Observer validation under real court motion, changing lighting, and occlusion remains with the Boss Stats pipeline owner.

[Preparation output](prepare.txt) · [Base proof and observations](proof-base.txt) · [Base integrated tests](integrated-base.txt)

## Connected Engage review host — REMAINDER

Round 5 demonstrated the game-scoped connection on loopback and assigned Engage host integration to the BOSS ecosystem lane. Round 6 reran the connected browser proof with R6-2's review surface change `60d52918e1483e462b7af6afb94acfe3c82ccc62` on the landed R6-2 head `ac40467683716b8a4cb841212eb76ef797ca95fc`, using freshly generated pipeline output from the verified base. The host loaded the exact timestamped event stream and draft box score and rejected an absent event array and a mismatched game ID. The browser sought to 3,000 ms and excluded the selected event, moving the SYNTHETIC draft from 16–4 to 14–4. The command endpoint accepted idempotent replay and rejected a stale command with HTTP 409. Browser certification with coverage review emitted the SYNTHETIC confirmed 16–4 game box score at revision 50 and 12 highlight entries. Anonymous access returned 401. Wrong-team, wrong-organization, certified-reader draft access, wrong-team mutation and scorekeeper-only certified access returned 403. Both focused proofs passed on the review fix.

The BOSS ecosystem lane owns the host boundary. Its Engage host supplies an actor from the authenticated organization, team and role context, enforces the attached source's owning-team `scorekeep` permission and the separate `read-certified` permission, resolves the authorized stats recording and persists review state by organization, game and run. Each review mutation atomically persists event and run revisions, the audit entry, the replay result and any certified snapshot. The loopback proof used configured preview principals and in-memory state, demonstrated the existing v1 interface and touched no contracts.

[Proof on the R6-2 fix](proof-review.txt)

## Post-game YouTube attachment — REMAINDER

Round 5 proved controlled metadata attachment and game-keyed local decode. Real sample metadata, playback and authorized decode remained open. Round 6 reran each check with the same candidate, Lakeland PBS basketball segment `KQhC5yYb-7U`. Round 5 cites the Wikimedia Commons archive of the uploader's CC BY 3.0 declaration as its basis. The Round 6 Commons URL probe returned HTTP 403 from the tunnel. The sample's suitability as a qualified fixed elevated stats view remains unverified. [Sample](https://www.youtube.com/watch?v=KQhC5yYb-7U) · [License record](https://commons.wikimedia.org/wiki/File:BSU_Basketball_Getting_Ready_For_Conference_Play.webm#Licensing)

| Step | Round 6 output | Owner and remainder |
| --- | --- | --- |
| Connected-channel lookup and attachment | `YOUTUBE_LOOKUP_UNAVAILABLE` for the real sample. No YouTube Data API key was present and the Google API URL probe failed at CONNECT with HTTP 403. The controlled provider attached `abcDEF12345` and persisted the game record at `r4-youtube-probe`. | Engage channel integration owner supplies authorized metadata access and a connected channel with a qualified sample. Preview environment owner supplies outbound API access. |
| Browser playback | Chromium attempted the real iframe API and returned `net::ERR_TUNNEL_CONNECTION_FAILED`. The UI displayed “YouTube could not be loaded.” and the probe returned `playbackEstablished:false`. CONNECT returned HTTP 403 for both watch and iframe endpoints. | Preview environment owner supplies outbound player and media access. |
| Ingest events from the attached recording | The default host returned `STATS_MEDIA_UNAVAILABLE`. A controlled decoder using the canonical local SYNTHETIC clip produced 15 events and 48 anchors, all events keyed to the probe game. | Engage media adapter owner supplies an authorized decoder input matching the attached YouTube recording after qualified attachment and playback are established. |

[Browser and application output](youtube.txt) · [Network and runtime output](network.txt)

## Commands and output

Run from the pinned base checkout. `RUN_DIR` is a scratch output directory, `RENDERER_CHECKOUT` points to `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`, `REVIEW_CHECKOUT` points to the landed R6-2 head named above, and `PLAYWRIGHT_MODULE` points to the installed Playwright entry. The historical proof and fixture retain their original R4 filenames and run IDs.

```sh
node engage/video-stats/r4-e2e/prepare.mjs "$PWD" "$RUN_DIR" "$RENDERER_CHECKOUT"
git show 4e03c62:engage/video-stats/round4-gaps/prove.mjs > engage/video-stats/r4-e2e/.r6-gap-proof.mjs
node engage/video-stats/r4-e2e/.r6-gap-proof.mjs "$RUN_DIR/synthetic-game.mp4" "$RUN_DIR"
git show 4e03c62:engage/video-stats/round4-gaps/prove.mjs > "$REVIEW_CHECKOUT/engage/video-stats/r4-e2e/.r6-gap-proof.mjs"
git -C "$REVIEW_CHECKOUT" rev-parse HEAD
node "$REVIEW_CHECKOUT/engage/video-stats/r4-e2e/.r6-gap-proof.mjs" "$RUN_DIR/synthetic-game.mp4" "$RUN_DIR"
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
```

The focused output for each line included `tests 2`, `pass 2`, and `fail 0`. The base integrated output included `tests 38`, `pass 38`, and `fail 0`. The linked raw logs include the observations, browser workflow and permission outcomes.

Set `WEB_DIR` to a fresh scratch directory and run the loopback server in a separate terminal. The independent shell probes ran the curl command for each URL in the network output.

```sh
cp -as "$PWD/engage" "$WEB_DIR/engage"
ln -s "$RUN_DIR" "$WEB_DIR/.r4-e2e"
python3 -m http.server 8756 --bind 127.0.0.1 --directory "$WEB_DIR"
node engage/video-stats/r4-e2e/youtube-probe.mjs "$PWD" "$RUN_DIR" http://127.0.0.1:8756
curl -L -sS --max-time 8 -o /dev/null -w 'http=%{http_code} connect=%{http_connect}\n' "$url"
```
