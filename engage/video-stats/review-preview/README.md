# Game film review preview

From the repository root, run `python3 -m http.server 8765 --bind 127.0.0.1` and open
`http://127.0.0.1:8765/engage/video-stats/review-preview/`. The preview starts
with the synthetic review fixture. Open a compatible local video file to
enable playback and seeking.

To review pipeline data, open a JSON file containing `game`, `runId`,
`expectedFinalScore`, `anchors`, and `draftEvents`. All events and anchors
use the frozen v1 schemas. The run ID can be inferred from the first draft
event. For a served run and video, use the same-origin query parameters
`?run=/path/run.json&media=/path/game.webm`. An attached YouTube stats source
uses its video ID and requires embeddable video.

An autonomy post-game run may also include the `autonomy` sidecar from
`processAutonomyPostGame`. Review uses the sidecar's `reviewEvents` as the
draft and displays the AI judgment alongside the pending model event. A
made basket that the AI marks as waved off stays pending at zero draft
points for a human decision. For the local authenticated host, pair that
run with `autonomy.draftBoxScore`.

Select an event to seek to its timestamp. Save corrections before confirming.
Deleting an event excludes it from scoring and retains its audit record.
Certification requires a full-segment review, complete confirmed attribution,
and a box score that reconciles with the expected final score.

Review state and official snapshots live in this preview session. Reloading
the page resets them.
