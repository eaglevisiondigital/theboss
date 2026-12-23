# BOSS Stats video intake

Use the [preview prerequisites](PREVIEW.md) and Node.js 22.13 or later. Run commands from `engage/video-stats`. Only the trusted operator runs these jobs. All listeners bind to `127.0.0.1`. The RTMP listener records the feed. Draft analysis starts after the recording closes.

## Attach one source

Run `node attach-game-video.mjs host-config.json job.json`. The [host config](PREVIEW.md#attach-a-recording-to-a-local-preview-game) supplies the games, scorekeepers, private database and recording directory. Keep the config, video files and endpoints outside the repository. Bind the operator to the authenticated scorekeeper. Never accept this CLI's job or config directly from a browser.

Each job names the organization, game, scorekeeper, team, source, current revision and qualified fixed camera segment. This example uses the demo game before its first Stats attachment.

```json
{
  "schemaVersion": 1,
  "organizationId": "demo-org",
  "gameId": "demo-game",
  "actorId": "demo-scorekeeper",
  "ownerTeamId": "demo-home",
  "sourceId": "stats-rtmp",
  "expectedGameRevision": 1,
  "qualifiedFixedView": true,
  "segment": { "startMs": 1000, "endMs": 11000 },
  "rtmp": true
}
```

Choose one input for each job. The host checks the scorekeeper's grant and the game revision before it opens a listener or calls YouTube. The family watch source stays separate.

| Input | Job field | What the operator supplies |
| --- | --- | --- |
| Live RTMP | `"rtmp": true` | Publish one H.264 feed to the private URL. End the stream after the requested segment. FFmpeg saves the video track as MP4. The default limit is 64 MiB or 120 seconds. |
| Post-game upload | `"upload": { "mimeType": "video/mp4" }` | POST the file bytes with the matching Content-Type, Content-Length and `Authorization: Bearer <token>`. The default limit is 256 MiB or 120 seconds. WebM and QuickTime also work. A trusted local file job can instead use `uploadPath` and `uploadMimeType`. |
| YouTube | `"youtubeUrl": "https://youtu.be/abcDEF12345"` | Replace the sample ID. The host checks the completed recording with the YouTube Data API, then matches the video, game, channel and SHA-256 digest to an authorized export. |

For either listener, set `readyFile` in the host config to a new path in a private directory. The CLI writes a mode 0600 JSON file containing `url` and, for HTTP, `token`. Keep these values private. The CLI removes the file in its cleanup step. Use a fresh path if the process was killed. The host can set `rtmp.timeoutMs`, `rtmp.maxBytes` (up to 512 MiB), `upload.timeoutMs` and `upload.maxBytes`. The receivers buffer one clip in memory. Allow room for the recording and decoder.

HTTP 202 acknowledges receipt of the bytes. Wait for the CLI to return the updated game before starting a draft. A stale revision, unreadable recording or segment past the end of the video fails the job.

For YouTube, set `YOUTUBE_DATA_API_KEY` on the server or provide a scoped access token through `createYouTubeVideoLookup`. Configure `youtubeConnections` with the organization's connected channel. Add one record to `youtubeExports` with `schemaVersion`, `organizationId`, `gameId`, `channelId`, `videoId`, an absolute local `path` and a lowercase SHA-256 `digest`. Use a regular file the organization has permission to analyze. YouTube metadata and file duration must agree within one second. The operator rejects missing or ambiguous exports before saving a link. FFmpeg reads the authorized file. It never opens the link.

## Generate a draft from a saved game

Use the returned game revision. A separate trusted worker can open the same database and recording directory. The caller supplies the authenticated actor, run ID, expected score and camera calibration. The worker checks the grant, selected source, revision and video digest again. The result contains the scoreboard readings and pending shots.

```js
import { createOperatorHost, openLocalGameStore } from './attach-game-video.mjs'
import { envelope, validateGame } from './contracts.mjs'
import { generateAttachedDraft } from './post-game.mjs'

export async function draft(config, actor, game, runId, expectedFinalScore, ocr, shots) {
  const source = validateGame(game)
  const store = openLocalGameStore(config.databasePath)
  try {
    const host = createOperatorHost({ config, store })
    return await generateAttachedDraft({
      ...host, actor, runId, expectedFinalScore, ocr, shots,
      request: { ...envelope(game), expectedGameRevision: game.gameRevision,
        sourceId: source.sourceId, ownerTeamId: source.ownerTeamId },
    })
  } finally {
    store.close()
  }
}
```

## Repeat the synthetic proof

Use new directories outside the checkout. The first process renders 12 seconds of basketball, publishes the video in real time, uploads it over HTTP and resolves a sample link with a synthetic Data API response. The second process reopens the saved games and checks all three drafts.

```sh
node --test *.test.mjs review-preview/*.test.mjs
node intake-proof.mjs prepare local /path/to/new-local-run
node intake-proof.mjs draft local /path/to/new-local-run
```

For the database check, run `node intake-proof.mjs prepare staging /path/to/new-staging-run`. Use only the verified **Platform Synthetic** project. The script creates three SQL files for the generated clips. The SQL contains the fixture bytes. Keep real recordings and credentials out of this test.

1. Run each of `rtmp.sql`, `upload.sql` and `youtube.sql` in a separate transaction on Platform Synthetic. Each file contains its own BEGIN and ROLLBACK. It writes the game and video to a PostgreSQL large object, reads them back, hashes the returned video and removes the object.
2. Save each returned `receipt` object as `rtmp.receipt.json`, `upload.receipt.json` or `youtube.receipt.json` beside the SQL. With a verified staging connection, `psql -XqAt -v ON_ERROR_STOP=1 -f rtmp.sql > rtmp.receipt.json` writes that format.
3. Run `node intake-proof.mjs draft staging /path/to/new-staging-run`. The worker checks the receipt against the original game and digest, then decodes only the returned bytes in a new directory. Check `results.json` and the three `*.draft.json` files.

See [the evidence record](intake-evidence/README.md) for the measured results and limits.
