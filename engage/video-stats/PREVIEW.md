# Boss Stats post-game development preview

Boss Stats is a basketball development preview inside Boss Engage. The frozen v1 baseline is `bbd620f4d197cc66040d37e0eb880a02408990d7`. The integration branch runs the bound post-game pipeline from a single checkout.

Install Node.js 22 or newer, FFmpeg with libx264 and drawtext, Tesseract with English data, and the DejaVu Sans font. On `codex/engage-ai-stats-r2-integration` run:

```bash
bash engage/video-stats/run-preview.sh ./lane9-run
python3 -m http.server 8769 --bind 127.0.0.1 --directory ./lane9-run
```

Use a new output directory. It receives the checkout SHA, tests, synthetic recording, draft, review commands, official box score, and accuracy results. The [seeded preview](http://127.0.0.1:8769/engage/video-stats/review-preview/?run=/review-run.json&media=/media/game.mp4) verifies the attachment digest before playback.

The preview processes a calibrated fixed view. The synthetic clip supplies release evidence and free-throw context. Ball motion and shot outcomes come from the rendered frames. The detector represents calibrated zones using v1 flags. Connected-channel YouTube attachment tests use stubbed metadata. A host integration supplies organization credentials, an authorized media resolver, authenticated principals and persistent storage. The browser preview exercises the review service in memory.
