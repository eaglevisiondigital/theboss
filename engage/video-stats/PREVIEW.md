# Lane 9 Phase 1 video stats preview

The five component branches start at the frozen v1 contract commit `bbd620f4d197cc66040d37e0eb880a02408990d7`. The runner applies each component's committed diff to a temporary copy and leaves all branch histories intact.

## Run the synthetic game

Install Node.js 22 or newer, FFmpeg with libx264 and drawtext, Tesseract with English data, and the DejaVu Sans font. From a fresh clone, fetch the preview branches and check out the accuracy branch.

```bash
git fetch origin '+refs/heads/codex/engage-ai-stats-phase1-*:refs/remotes/origin/codex/engage-ai-stats-phase1-*'
git switch --track origin/codex/engage-ai-stats-phase1-accuracy
bash engage/video-stats/run-preview.sh ./lane9-run
```

The output directory must be new. It receives the checked component SHAs, test output, comparison input and results, review actions, official box score, and the playable synthetic video. For local branches, the runner uses the local branch tip.

To open the review screen, serve the output on loopback and open [the seeded preview](http://127.0.0.1:8769/engage/video-stats/review-preview/?run=/review-run.json). Select `lane9-run/media/game.mp4` with **Open video file** so the browser can seek when served by Python’s simple HTTP server.

```bash
python3 -m http.server 8769 --bind 127.0.0.1 --directory ./lane9-run
```

The preview attaches the composite recording with the upload adapter, runs OCR and RGB ball tracking against the stored upload, aligns shots with clock anchors, and exercises correction, confirmation, exclusion, addition, and certification. Review storage is in memory for this preview. The YouTube branch tests use stubbed channel and video metadata. The host supplies game persistence, organization authorization, and the connected-channel binding.

The shot detector uses a calibrated fixed view. The synthetic clip supplies known release attribution and free-throw context. Ball motion and shot outcomes come from the encoded frames. The frozen contract has no coordinates field, so the detector reports a court zone in existing flags. Real-film accuracy awaits Calvary game film.
