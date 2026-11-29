## Review

**DEVIATES** · `codex/engage-ai-stats-phase1-review` · `e2324c3f82cdd3801d9ebea74badddf6ed4c5e07`

The audit ran in a detached worktree at the same SHA as `origin/codex/engage-ai-stats-phase1-review`. The checkout's origin was `https://github.com/eaglevisiondigital/theboss.git`. The comparison used contracts commit `bbd620f4d197cc66040d37e0eb880a02408990d7` and its tracked files in `engage/video-stats/`. The branch leaves `contracts.mjs`, `box-score.mjs`, and the fixture unchanged. Its `review.mjs` change adds intake of developer-supplied draft events.

### Full test suite

`node --test` from the worktree root with Node `v24.22.3` exited 0. Eight passed, zero failed. The first two tests exercise the new draft intake. The suite exercises the review service and the checked-in fixture. Browser findings below are from source inspection.

```text
✔ starts a review from developer-supplied draft events and OCR anchors (16.074797ms)
✔ rejects foreign, confirmed, duplicate and unanchored draft events before starting a run (26.633048ms)
✔ requires a separate watch source and qualified stats source (7.493512ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (1.178723ms)
✔ rejects stale revisions and replays commands without a second mutation (6.310435ms)
✔ gates certification on attribution, coverage and exact reconciliation (6.039882ms)
✔ certifies the exact box score and preserves certified clip and score revisions (5.885423ms)
✔ checked-in UI fixture matches the server outputs (5.766518ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 268.997686
```

### Contract checks

- **Scope, sources and anchors.** `engage/video-stats/contracts.mjs:21–56` requires a basketball game, an in-game owner team, unique source IDs, a valid segment, a qualified stats record and a watch record. `review.mjs:54–81` checks owning-team scorekeeper access and validates each imported anchor and event against the stats source. It also checks org/game scope, run ID, pending/model state, unique event and anchor IDs, and existence of every referenced anchor. OCR anchors use the strict field allowlist at `contracts.mjs:78–87`. Separate backing media has a gap below.
- **Access and concurrency.** `review.mjs:16–31,54–64,89–100,119–151` delegates authenticated policy to the host and passes the org/game scope and source owner team. Draft reads and commands require scorekeeper permission. `review.mjs:46–51,111–116` uses a separate certified-read permission. The checked-in tests make org, team, and role denials explicit at `review.test.mjs:16–32`. An identical authorized command replays before stale-run checking, while a different command with the same ID or a stale run/event revision is rejected. A fresh mutation records its revision, audit, replay entry, and any official snapshot synchronously at `review.mjs:179–198`. Tests cover both stale paths and verify that replay produces a single audit record at `review.test.mjs:34–46`.
- **Review and output.** Selecting an event seeks to its media timestamp. The browser sends the v1 actions `confirm`, `correct`, `exclude` (delete), `add`, and `certify`. See `review-preview/review-screen.mjs:90–119,205–294,296–328`. The service validates allowed command fields and patch keys, records actor/reason/revisions, and saves certified snapshots keyed by run and revision. It requires a reviewer coverage attestation, every included shot confirmed and complete, and both team point totals exactly matching the expected final score. See `contracts.mjs:89–104` and `review.mjs:119–198`. Box scores and highlights use explicit output fields. Highlights link to confirmed made events, use a nullable player ID, and clamp the clip window to the stats segment. The baseline fixture tests verify output equality, excluded-event handling, source-locator omission, and immutable revisioned official scores and clips. See `box-score.mjs:1–56` and `review.test.mjs:48–98`.

### Shooter attribution and ambiguous jersey trace

1. The review component consumes an upstream `side` and `playerId`. It does not read jersey numbers from frames or update tracks during occlusion. `validateEvent` requires any non-null player ID to appear on the roster for the event side. The browser edits the player from that side's roster using explicit player IDs and labels that show the jersey number and name. Changing the side rebuilds the choices with **Unattributed** selected. The fixture has two home players wearing `07`. The unresolved `shot-4` enters with `playerId: null`, zero player confidence and an `ambiguous_jersey` flag. See `contracts.mjs:59–75`, `review-preview/review-screen.mjs:75–78,128–133,212–240,258–264`, `fixture.mjs:8–12`, and `synthetic.mjs:5–17`.
2. An incomplete upstream event stays pending. If team, value and outcome are known, it contributes to the draft team totals. `deriveBoxScore` reserves the explicit unattributed row for a shot marked `team_only`. Unknown team, value or outcome excludes a pending shot from scoring until corrected. A null player on `shot-4` initially blocks confirmation. A reviewer may identify a player using evidence or explicitly correct the event to team-only. The latter requires a null player plus a review reason. Correction returns a pending revision, and the reviewer confirms that revision. Team-only selection clears the player field. See `box-score.mjs:23–47`, `review.mjs:149–176`, and `review-preview/review-screen.mjs:223–240,258–264`.
3. The fixture applies the documented team-only correction and confirmation to `shot-4`, reviews coverage, and reconciles home 4 / away 1. The home team has four points, the identified home player has two, and the separate home unattributed row has two. `shot-4` retains `playerId: null` and its clip remains linked to the event without a player ID. See `fixture.mjs:59–71`, `review.mjs:40–44,137–147`, and `review.test.mjs:58–94`. That ordinary path preserves uncertainty. Imported input can evade the same attribution treatment in the two ways below.

### Deviations and functional gaps

1. **V1 draft event field boundary.** The bundle requires artifacts to contain only their contract schema fields. `contracts.mjs:59–76` checks values but applies no field allowlist to the event or its confidence object. The new import at `review.mjs:72–81` stores externally supplied fields as received. `review.mjs:103–108,158–166,186–198` can return them in event pages and subsequent commands. A detached-worktree probe supplied an extra field at each level and observed both fields in the page and confirm response. The intake boundary can validate/project events using the existing v1 shape while leaving the frozen shared validator intact.
2. **Team-only provenance.** The contract fixture requires a reviewer correction with a reason for an unresolved player to become knowingly team-only. `review.mjs:76–80` accepts a model event with a preexisting `team_only` flag. The reason check at `review.mjs:167–173` only executes when applying a team-only patch. `box-score.mjs:23–25` considers the preexisting flag complete, and `review.mjs:137–147,174–176` can confirm and certify the shot after ordinary confirmation and coverage. A probe certified the fixture's ambiguous shot from a model-seeded flag. The audit contained only a reasonless confirm and certify. The import should reserve that flag for the reviewer path.
3. **Unresolved jersey with a populated roster ID.** A model event can have both `ambiguous_jersey` and a roster-valid player ID. `contracts.mjs:73–75` checks membership, and `box-score.mjs:23–25` considers that identity complete. `review.mjs:164–176` carries the ambiguity flag through ordinary confirm. A probe supplied `h1` on the unresolved `shot-4` from the duplicate-number fixture and certified its two points in the `h1` row with no separate attribution resolution. The integrated model boundary should keep an explicitly unresolved identity null. An explicit roster choice or a reasoned team-only correction remains the review path.
4. **Separate stats and watch media.** `contracts.mjs:36–55` ensures distinct source records and their declared purposes. `review.mjs:55–58` trusts that qualification. A probe started a review with different source IDs but matching provider, locator and digest. Enforce actual source separation where integrated media is attached. In the local screen, an open-file selection or same-origin `media` URL can override the source's video without matching its locator/digest. Those controls are at `review-preview/review-screen.mjs:351–364,382–402,443–451`. The browser supplies coverage attestation as a manual checkbox, even if no media has been bound.
5. **Engage host boundary.** This is a local preview. Its constructors at `review-preview/review-screen.mjs:11–12,35–43` create a local principal and grant that exact object all review/certified-read permissions for the loaded JSON. The service hooks are correctly exercised with an injected policy in the baseline tests. The preview is session-local, with state and snapshots lost on reload (`review-preview/README.md:20–21`). A hosted surface must source the authenticated principal and its org/team/role policy from Engage and retain whatever review/official records the host intends to consume.

Detached-worktree probe output (supplemental to the eight discovery tests):

```text
Observed: undeclared event and confidence keys survive the imported event page and confirm response.
Observed: the ordinary ambiguous null shooter blocks confirm and counts in the team total. Reasoned team-only correction creates the explicit unattributed row.
Observed: a model-seeded team_only flag confirms and certifies with no reviewer correction or reason.
Observed: an event explicitly marked ambiguous can certify to player h1 from the duplicate-number roster.
Observed: two different source records backed by the identical locator and digest can start a run.
```
