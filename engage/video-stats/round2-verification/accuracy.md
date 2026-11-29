### Accuracy — INCOMPLETE

- Remote branch `codex/engage-ai-stats-phase1-accuracy` at `a9034d840386962ac12083a75dcae271addb2b80`. Audited detached at that SHA with Node v24.22.3.
- The frozen tree at `bbd620f4d197cc66040d37e0eb880a02408990d7` places its seven files in `engage/video-stats/`. The accuracy head leaves `contracts.mjs`, `review.mjs`, and `box-score.mjs` identical to that baseline (`git diff --exit-code` returned 0).
- `engage/video-stats/accuracy.mjs:39–60` validates the game, events, anchors, unique record IDs, game and organization scopes, and tolerance ranges. `contracts.mjs:36–56` selects a qualified fixed-view stats source and requires a distinct watch source. `contracts.mjs:59–86` checks media segment, source, timestamps, confidence, and roster membership for attributed events. The event validator checks required values but does not reject additional top-level event or confidence fields. The comparator emits an analytical report with v1 identifiers, while the synthetic stat book emits v1 events and anchors at `accuracy.mjs:82–101`. The rendered preview writes comparison, run, and report wrappers as local diagnostics. Frozen review service owns command permission, revision, replay, and certification gates, and the preview routes command mutations through it.
- `accuracy.mjs:20–37,61–79` computes one-to-one attempt and make matches by media tolerance, side, and point value. Score sync requires timestamp tolerance, same period, clock tolerance, and exact score for both teams. Unknown or absent player identity does not affect these metrics. The synthetic golden book preserves a null shooter with `team_only` (`accuracy.mjs:85–95`).
- The comparator discards matched pairs after counting them and evaluates no shooter identity, so it cannot measure the identifiable-matched-attempt pilot gate. The report contains no OCR-confidence distribution, unattributed-event breakdown, scoring-play coverage, or active review timing (`accuracy.mjs:72–79`). `demo.mjs:40–65` scripts actions directly through the service against a known synthetic stat book and marks coverage reviewed directly. This is smoke coverage and leaves the human-operated review evidence for R2-3. `demo.mjs:105–132` uses four synthetic attempts with a 4–1 certified final. The standalone branch suite and composed smoke run passed. Real accuracy awaits the film and human stat book.
- The composed smoke run reports 4/4 attempts, 3/3 makes, and 11/11 score anchors against synthetic reference records. The run is fixture evidence.

Detached test command and complete output

```text
$ node --test
✔ frozen synthetic fixture agrees with the independently authored shot and score book (2.554342ms)
✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.56487ms)
✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.589388ms)
✔ bad scope and empty observations have explicit outcomes (0.612806ms)
✔ requires a separate watch source and qualified stats source (3.082663ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (1.151851ms)
✔ rejects stale revisions and replays commands without a second mutation (1.970009ms)
✔ gates certification on attribution, coverage and exact reconciliation (2.222922ms)
✔ certifies the exact box score and preserves certified clip and score revisions (3.712159ms)
✔ checked-in UI fixture matches the server outputs (1.294633ms)
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 116.287567
```

Composed preview command and complete output (exit 0)

```text
$ bash engage/video-stats/run-preview.sh /workspace/r2-accuracy-preview
✔ frozen synthetic fixture agrees with the independently authored shot and score book (3.594996ms)
✔ one-to-one agreement counts duplicates, missed makes, and wrong scoreboard readings (0.517354ms)
✔ timestamp tolerance is inclusive and matching reassigns competing candidates (0.598283ms)
✔ bad scope and empty observations have explicit outcomes (1.060377ms)
✔ upload stores bytes and attaches the validated source to the game (14.302067ms)
✔ only accepts ready recordings under the connected YouTube channel (2.702752ms)
✔ checks the team grant and fixed-view requirement before external I/O (0.490289ms)
✔ uses compare-and-set to prevent simultaneous attachments from overwriting each other (0.720075ms)
✔ parses supported YouTube links and rejects host lookalikes and ambiguous IDs (0.375029ms)
✔ YouTube lookup binds its metadata to the requested video and parses its duration (0.804614ms)
✔ starts a review from developer-supplied draft events and OCR anchors (7.661982ms)
✔ rejects foreign, confirmed, duplicate and unanchored draft events before starting a run (1.791242ms)
✔ requires a separate watch source and qualified stats source (3.857152ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (1.205656ms)
✔ rejects stale revisions and replays commands without a second mutation (2.1815ms)
✔ gates certification on attribution, coverage and exact reconciliation (1.989354ms)
✔ certifies the exact box score and preserves certified clip and score revisions (3.725995ms)
✔ checked-in UI fixture matches the server outputs (1.769433ms)
✔ reads period, clock and score from synthetic video at the contract media timestamps (4677.641656ms)
✔ interpolates running clocks and skips discontinuities (0.886201ms)
✔ detects and projects attempts from rendered fixed-view RGB trajectories (244.947629ms)
✔ keeps outcome and attribution uncertain when the descending ball is obscured (171.4221ms)
✔ separates two shots when the tracked ball stays visible between attempts (165.414732ms)
✔ decodes an encoded post-game clip and emits v1 attempts at media timestamps (798.816054ms)
ℹ tests 24
ℹ suites 0
ℹ pass 24
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 4873.327868
{
  "runId": "lane9-synthetic-preview",
  "gameId": "demo-game",
  "gameRevision": 2,
  "anchors": 11,
  "draftEvents": 4,
  "reviewActions": [
    "correct",
    "confirm",
    "exclude",
    "add",
    "confirm",
    "confirm",
    "correct",
    "confirm",
    "certify"
  ],
  "official": [
    {
      "kind": "team",
      "side": "home",
      "playerId": null,
      "FGM": 2,
      "FGA": 2,
      "3PM": 0,
      "3PA": 0,
      "FTM": 0,
      "FTA": 0,
      "points": 4
    },
    {
      "kind": "team",
      "side": "away",
      "playerId": null,
      "FGM": 0,
      "FGA": 1,
      "3PM": 0,
      "3PA": 1,
      "FTM": 1,
      "FTA": 1,
      "points": 1
    }
  ],
  "accuracy": {
    "schemaVersion": 1,
    "organizationId": "demo-org",
    "gameId": "demo-game",
    "sourceId": "stats-1",
    "tolerancesMs": {
      "shot": 500,
      "anchor": 500,
      "clock": 1000
    },
    "attempts": {
      "matched": 4,
      "draftCount": 4,
      "humanCount": 4,
      "falsePositives": 0,
      "falseNegatives": 0,
      "precision": 1,
      "recall": 1,
      "agreement": 1
    },
    "makes": {
      "matched": 3,
      "draftCount": 3,
      "humanCount": 3,
      "falsePositives": 0,
      "falseNegatives": 0,
      "precision": 1,
      "recall": 1,
      "agreement": 1
    },
    "scoreSync": {
      "matched": 11,
      "draftCount": 11,
      "humanCount": 11,
      "falsePositives": 0,
      "falseNegatives": 0,
      "precision": 1,
      "recall": 1,
      "agreement": 1
    }
  }
}
```
