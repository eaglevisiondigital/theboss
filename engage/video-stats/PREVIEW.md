# Boss Stats post-game development preview

Boss Stats is a basketball development preview inside Boss Engage. The frozen v1 baseline is `bbd620f4d197cc66040d37e0eb880a02408990d7`. The integration branch runs the bound post-game pipeline from a single checkout.

Install Node.js 22 or newer, FFmpeg with libx264 and drawtext, Tesseract with English data, and the DejaVu Sans font. Run the preview from the repository root.

```bash
bash engage/video-stats/run-preview.sh ./lane9-run
python3 -m http.server 8769 --bind 127.0.0.1 --directory ./lane9-run
```

Use a new output directory. It receives the checkout SHA, tests, synthetic recording, draft, review commands, official box score, and accuracy results. The [seeded preview](http://127.0.0.1:8769/engage/video-stats/review-preview/?run=/review-run.json&media=/media/game.mp4) verifies the attachment digest before playback.

The preview processes a calibrated fixed view. The synthetic clip supplies release evidence and free-throw context. Ball motion and shot outcomes come from the rendered frames. The detector represents calibrated zones using v1 flags. Connected-channel YouTube attachment tests use stubbed metadata. A host integration supplies organization credentials, an authorized media resolver, authenticated principals and persistent storage. The browser preview exercises the review service in memory.

### Attach a recording to a local preview game

[Video intake](INTAKE.md) covers the live RTMP feed, HTTP upload, YouTube link and how to start a draft from the saved game. [Test results](intake-evidence/README.md) cover the local and staging runs.

Run `node engage/video-stats/attach-game-video.mjs host-config.json attachment-job.json` from a trusted local operator session. The host config contains `databasePath`, `uploadDirectory`, `games`, and `principals` with their organization/team grants. Optional `youtubeConnections` records contain the organization's `organizationId` and connected `channelId`. Game records seed the local SQLite database only when their organization and game key is absent, so a repeat run preserves revisions. Use Node.js 22.13 or newer for this command.

A job supplies `actorId`, the v1 organization/game envelope, `expectedGameRevision`, `ownerTeamId`, `sourceId`, the qualified fixed-view flag `qualifiedFixedView`, and `segment` with `startMs` and `endMs`. For uploads, set `uploadPath` and `uploadMimeType` to an accessible MP4, WebM, or QuickTime file and its MIME type. For an organization-connected post-game YouTube link, set `youtubeUrl` and provide `YOUTUBE_DATA_API_KEY` to the trusted process. Attachment checks the video's channel, completion status and duration through the provider metadata. The operator also needs the authorized export described in [Video intake](INTAKE.md).

### Grade a certified preview run

The scripted synthetic preview saves `graded-review-input.json` and `graded-review.json`. Run `node engage/video-stats/accuracy.mjs --post-game graded-review-input.json` to reproduce the grading. The combined input takes the original `run`, the certified `official` snapshot, all `reviewedEvents` for that snapshot, and measured `activeReviewMs`. Optional `reference` carries `basis` (`synthetic_fixture` or `human_stat_book`), `humanEvents` and `humanAnchors`. With no independent reference, the scoring coverage denominator comes from the certified review events. The scripted preview's timing measures automation, while the pilot uses active human review time.
