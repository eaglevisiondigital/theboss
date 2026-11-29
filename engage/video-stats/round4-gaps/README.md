# Round 4 fixed-view motion and connected review

Base `1f73791bd30ea60d143a14d863b3a3fd6451e78e` on
[eaglevisiondigital/theboss](https://github.com/eaglevisiondigital/theboss).
Boss Stats is a basketball post-game development preview in BOSS Engage.

## Automatic motion-shutter observations — RESOLVED on the synthetic material

The [Round 3 remediation record](../round3-remediation/README.md) reported that automatic
player, jersey and release observation supply was open. The base
`shot-video.mjs` decoded a qualified local stats clip and found compact orange pixels.
It required a caller-supplied release resolver or player observation adapter for
identity and release hints. Its color detector omitted the rendered grayscale ball
during the third-period free throw.

`6734c9e1d9b08507b6f34e625b67125fc2ec798b` adds a fixed-view luminance
motion observer to the normal video decoder. Configure a pixel rectangle with
`shots.motionRegion` in the decoder's scaled dimensions to avoid the scoreboard or
overlays. The observer estimates a background from footage and looks for a compact
object that moves against it. The existing color tracker gets priority when it has
a candidate. The motion observer supplies an internal ball observation with reduced
confidence and supplies no release classification or identity. The pipeline
continues to return the same v1 game, events and anchors.

The [proof](proof.txt) uses the Round 2 and Round 3 synthetic MP4
(79,057 bytes, SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`).
It supplies dimensions and fixed court geometry with a scoreboard-excluding
rectangle. It supplies zero manual release or player observations. Color-only
analysis detects 15 arcs. Motion-enabled analysis detects 16 and records eight
footage-derived ball observations from 31,000 through 31,700 ms. The recovered
`draft-shot-31000` is a pending made shot with null side and player, zero player
confidence and a provisional two-point court projection. The synthetic book lists
a free throw at that moment. Review must resolve its side, value and identity.
The test requires the event to stay unattributed.

The observer assumes a fixed background with a representative starting frame.
Real footage validation for occlusion, changing lighting and interference from
court motion remains with the Boss Stats pipeline owner. This proof covers
automatic ball motion extraction and does not measure real-game performance.

## Connected Engage review host — REMAINDER

The [Round 3 remediation record](../round3-remediation/README.md) says the
browser preview used a local principal and in-memory state. It consumed static
JSON and ran review commands in the browser with no Engage authentication or
storage adapter.

Commits `286aff609f344c2acf8f22ab816a69e0e37c095a`,
`d36a67c0ebd8127e872d0b2939cdaa850dfb2187` and
`3961a75e5dfc781673cd3f3022afd7a817acf205` connect the existing review screen
to a loopback development server. The server requires the scoped v1 event
stream and anchors, validates the supplied draft box score against the events,
and verifies uploaded movie bytes against the recorded digest. Reads and
commands run through the existing Review service. Server-controlled principal
configuration supplies organization, owning-team and permission grants.
The same service enforces stale revisions, idempotent replay, human confirmation,
coverage acknowledgment and exact score reconciliation.

The [browser proof](proof.txt) loads the recorded Round 3 pipeline draft and events
for `demo-org/r2-full-synthetic-game`. It opens the digest-bound video, seeks to
3,000 ms, deletes the selected event through the UI, and checks the draft changes
from 16–3 to 14–3 behind the scoped API. The proof script then submits deterministic
synthetic review commands and certifies from the browser, after which an authorized
reader sees the official 16–4 result at revision 49 with 12 timestamped highlights.
It verifies replay and stale-revision handling and denial for missing sign-in,
wrong team, wrong organization, a read-only principal attempting draft access and
a scorekeeper without the certified-read grant attempting official access.
This is an interface proof using a scripted review.

**Owner of the remainder** — BOSS ecosystem lane. The Engage host must provide
an authenticated principal from its organization, team and role context,
owning-team `scorekeep` and separately scoped `read-certified` policy decisions,
an authorized resolver for the attached stats source, and durable game-keyed
review run and certification storage. The storage adapter must commit a run/event
revision, audit entry, replay result and any new certified snapshot atomically.
That host can consume the existing v1 timestamped events and draft box score,
submit v1 review commands, and read the v1 certified box score and clip list.
The connected preview keeps review state in the local server process.

## Run the proof

Use Node 24, FFmpeg 7, Chromium and Playwright. Extract `run.json`,
`draft-box-score.json` and `truth.json` from
`3fad35d2:engage/video-stats/r3-e2e/records/`. Regenerate the exact MP4 using
the Round 3 `prepare.mjs` and `BOSS_MATERIAL_ONLY=1` as documented on the
[Round 3 E2E branch](https://github.com/eaglevisiondigital/theboss/tree/codex/engage-ai-stats-r3-e2e/engage/video-stats/r3-e2e).
The proof also accepts the file under the content-addressed upload locator
listed in the run's stats source.

```sh
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
  node engage/video-stats/round4-gaps/prove.mjs /path/to/synthetic-game.mp4 /path/to/records
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
```

[Focused browser and motion proof](proof.txt) 2/2. [Existing suites](integrated.txt) 36/36.

## Start the local connected preview

Operator-controlled JSON configuration uses paths relative to the configuration
file. For uploads, `mediaPath` can point directly to the content-addressed file.
For a YouTube game it is omitted and the existing browser player uses the
attached video ID.

```json
{
  "port": 8765,
  "runPath": "run.json",
  "draftBoxScorePath": "draft-box-score.json",
  "mediaPath": "synthetic-game.mp4",
  "principals": [{
    "username": "local-reviewer",
    "password": "<local preview password>",
    "actor": {
      "id": "local-reviewer",
      "grants": [{
        "organizationId": "demo-org",
        "teamId": "demo-home",
        "permissions": ["scorekeep", "read-certified"]
      }]
    }
  }]
}
```

Run `node engage/video-stats/review-host.mjs /path/to/config.json` and open
`http://127.0.0.1:8765/`. The browser asks for the configured credentials.
The scoped API is `/api/review/<organizationId>/<gameId>` with
percent-encoded IDs. GET returns the draft, timestamped events and authorized
official snapshot. POST JSON to `/commands` beneath that path sends a v1 command.
GET `/official` beneath that path reads the certified box score and clips
with a separate grant.
