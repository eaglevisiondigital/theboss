# Boss Stats Round 12 manual stat entry

**David-supplied product direction (f) · BUILT AND PROVEN SYNTHETICALLY.** Boss Stats is a basketball development preview and an add-on to Boss Engage. The preview starts in Game Center. The add-on ships on its own lane without gating the Engage launch.

## Game Center and Stats

The game binding establishes the owning organization and team, the home and guest rosters, and whether video exists. A game qualifies with the authoritative `NO_VIDEO` / `NO_RECORDING` state, a null stats source and an empty source list. A game with inaccessible or unqualified footage fails eligibility. The Game Center enters stats under jersey numbers in each team's game roster. It shows the official game score, an explicit correction form, the entry history and the contributing results behind season team totals.

The visual reference is the attached `BOSS_Basketball_Simulation.html`, SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`. The preview uses its Game Center section name, Segoe UI, charcoal panels, orange rule and action, compact state pill, paired team score header and tabular stats. This carries the [Round 2 presentation polish](https://github.com/eaglevisiondigital/theboss/blob/ffe5cdcfd27dc09e3bb07a37eb4e472a91b68730/engage/video-stats/review-preview/round2-polish.md) and [Round 3 presentation verification](https://github.com/eaglevisiondigital/theboss/blob/1f73791bd30ea60d143a14d863b3a3fd6451e78e/engage/video-stats/round3-polish-integration/README.md).

```text
node engage/video-stats/round12-manual-entry/host.mjs 8768
```

Open `http://127.0.0.1:8768/` with the fixture-only account `coach` and password `synthetic-coach`. Pass a writable SQLite file path after the port to retain the fixture journal across restarts. `admin` / `synthetic-admin` can correct the same game. The designated `parentAdmin` / `synthetic-parentAdmin` account owns `/?game=synthetic-no-video-parent`. The preview fixture host binds to loopback.

## Layered contract

[Manual service](manual-entry.mjs) accepts the frozen organization and game envelope and reads the game through the trusted server `lookupGame` callback. The host passes the principal ID resolved from authentication. The server `roleAssignments` callback returns current grants by that ID. Each read and command requires a trusted `administrator` or `coach` assignment matching both the game's organization and its owning team. A listed parent administrator uses the same assignment check. Commands supply jersey numbers and stats and gain no authority from their supplied properties.

David's rule is issued in the [committed Round 11 charter](../round11-acceptance/manual-no-video-charter.md#david-supplied-product-direction).

> Permission rule: manual entry is available only to an administrator or a coach. Exception: where an individual parent or a group of parents uses Boss Engage without a coach or admin, a parent is listed as admin and holds that ability.

The complete original submission requires an explicit roster line for each side. Each submitted line resolves one unique roster identity by jersey number and side and stores the roster revision, player ID, and team ID. Lines carry the six frozen shooting counts `FGM`, `FGA`, `3PM`, `3PA`, `FTM`, and `FTA`. Points are derived from made shots. Team rows derive from those identities' totals. A foul count can be supplied. Blank foul cells stay absent, and team records carry stated and total line counts for foul coverage.

An accepted submission is official immediately with `MANUAL ENTRY` provenance, the organization and game key, the no-video basis and the active revision. The correcting actor selects the active entry behind one player line, enters the replacement counts and supplies a reason. The authoritative journal stores the submitting or correcting actor ID, scoped role, timestamp, game/roster binding, and prior entry ID for corrections. A command must carry the expected active record revision and the game revision. A stale game or roster binding prevents a lookup from reassigning historical stats. A repeat of the identical command by the same already authorized principal is idempotent. A revision check at append time prevents competing writes from creating a fork. The record family carries shooting stats rather than events, labels, media timestamps or clips.

[Season aggregation](season.mjs) consumes one active official result per organization/game key. A certified video box score enters through the additive `confirmedVideoResult` adapter with explicit `AI-confirmed` or `scorekeeper-confirmed` provenance from its trusted caller. Manual records preserve `MANUAL ENTRY` through the same game-keyed interface. The adapter keeps each certified team's existing total, including any team-only contribution. Season, team, and player outputs preserve per-game counts and provenance, with links to the manual entry IDs, so every game contribution can be traced. Cross-organization results and duplicate official game keys are rejected. Reported foul sums describe only the available counts. Automatic replacement after video appears is part of David's outstanding decision.

## SYNTHETIC proof

The named [no-video fixture](synthetic-games.json) has SHA-256 `da5d35a0c9dd63f9b9942c9388fae89dfb96de5d536757ab8550d8a99a294a58`. The video input to the aggregation is the independently certified [canonical Round 11 synthetic game record](https://github.com/eaglevisiondigital/theboss/blob/3c010bee7c2d8ea418ab2c64a6dabab9ef4fe3bc/engage/video-stats/round11-e2e/confirmed-box-score.json), keyed to media SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. It was built from the same video bytes as the closing comparison. The proof can also read a fresh canonical run by passing its records directory.

```text
node engage/video-stats/round12-manual-entry/prove.mjs
node engage/video-stats/round12-manual-entry/browser-proof.mjs
```

The commands emitted the full [SYNTHETIC calculation and permission proof](proof.json) and [SYNTHETIC Chromium and SQLite restart proof](browser-proof.json).

```text
SYNTHETIC complete game by coach: official, MANUAL ENTRY, 9–4
SYNTHETIC complete game by administrator: official, MANUAL ENTRY, 9–4
SYNTHETIC complete game by parent listed as administrator: official, MANUAL ENTRY, 9–4
SYNTHETIC manual-2 by administrator corrects manual-1 by coach: 8–4
SYNTHETIC player and unlisted parent on the coached team: FORBIDDEN_ROLE
SYNTHETIC opposing coach: FORBIDDEN_TEAM_SCOPE
SYNTHETIC existing inaccessible or unqualified video: NO_VIDEO_REQUIRED
SYNTHETIC season: 24–8; AI-confirmed 16–4, MANUAL ENTRY 8–4
SYNTHETIC shared away player a1: 8 points; AI-confirmed 4, MANUAL ENTRY 4
SYNTHETIC Chromium: desktop 1280 px entry, mobile 390 px correction, no page overflow
SYNTHETIC SQLite restart: restored manual-1 and manual-2 with their actors and correction link
```

## CONTRACT CHANGE FLAGGED · Round 11 disposition carried verbatim

The layered implementation above leaves the frozen Phase 1 source, timeline and official/video output contracts in place. The [Round 11 flag](https://github.com/eaglevisiondigital/theboss/blob/3ae53b80f832578444f87eb452357e9c00895e12/engage/video-stats/round11-acceptance/manual-no-video-charter.md#frozen-clauses-and-changes-needed) governs the remaining David decision. No additional Phase 1 clause alteration was needed for the layered result.

> | Contract | Current clause and proposed change |
> | --- | --- |
> | Game and source | Phase 1 requires a qualified fixed-view stats source and a watch source. The video Review run derives the owning team from that stats source. Add a distinct manual-no-video game stats path whose owner comes from the trusted Engage game binding and whose eligibility is checked server-side for that specific game. A game with existing video remains outside this path, including when its video is inaccessible or its stats feed is unqualified. [Frozen game and roster validator](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L16-L56) · [Frozen Review run creation](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L53-L76) |
> | Timeline and provenance | The v1 event requires a source ID, media time within the source segment and a model or reviewer origin. Even a manual scoreboard anchor is media-bound. Add a separate game-keyed human-entry record and correction contract with explicit manual-no-video provenance, actor, time of entry, team, roster identity where applicable and revision. Use actual game timing when supplied and leave unavailable timing absent. The record carries no invented footage, media timestamp, OCR anchor or clip. [Frozen event, anchor and review-command validators](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L100) · [Frozen Review add path](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L140-L168) |
> | Official output and season totals | The v1 official box score comes from confirmed events and a coverage-reviewed, exact-score video certification. Add a game-keyed official manual result with the same roster and team-total integrity, explicit manual-no-video provenance, and auditable correction revisions. Season aggregation needs one active official result per game. Count eligible official manual results once and define replacement when video later becomes available so the season never counts both versions. Preserve video review, human certification, qualified-source and clip rules on the video path. [Frozen certification](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L129-L139) · [Frozen official snapshot and revision](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L171-L189) · [Frozen score reduction and output](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/box-score.mjs#L23-L55) |
>
> David's direction establishes eligibility and roles. The contract change to settle is the manual record and official-output shape, how administrator or coach submission and later corrections set the active official revision, and how the manual result is replaced if video later becomes available. This charter records the requested work for a later implementation. It is a documentation-only addendum. The Round 11 classification objective and the measured acceptance evidence carry forward.
