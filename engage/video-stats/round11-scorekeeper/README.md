# R11-2 Scorekeeper Confirm and team setup

David-supplied product direction, November 29, 2026, 8:19–8:24 p.m. Central, items (a), (b) and optional (d). Boss Stats is a basketball development preview add-on for Boss Engage. The bundle's Round 11 baseline is `261743d774c2db12d681f0c7c467a7ee95a6846c`, with the required [R11-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/b0247776128fab11c6d8715d38afd64f4f799a2b/engage/video-stats/round11-autopsy/README.md) on GitHub.

## Game binding and pregame setup

The setup is keyed by the Phase 1 scope `schemaVersion`, `organizationId` and `gameId`. It records the Engage game revision and two entries, `home` and `guest`. Each entry carries the selected Engage team ID, trusted host-supplied name, canonical Phase 1 side, roster revision and jersey color as lowercase `#rrggbb`. The two distinct teams must be the teams on the Engage game. Their jersey colors must differ. Home and Guest are presentation positions in the scorekeeper journal. A draft's Phase 1 `home` or `away` side maps to the game team ID even when the scorekeeper chooses the opposite presentation position.

The authenticated host supplies an actor ID and evaluates the explicit scorekeep permission for the owner in the same organization and game. A configured stats source determines the owner when available. Pregame setup can use the Engage host's trusted owning-team binding before a stats recording exists. Each read and write checks both the game envelope and the owning-team scorekeeper permission. The guest-team scorekeeper, a principal from another organization, a read-only member and a wrong game scope all receive `FORBIDDEN`. Setup is locked after the first score so historical events keep their original team/color binding.

A detected player is attributed to a team by jersey color matched against the setup record, then to a roster identity by jersey number within that team's roster. The same number on both teams resolves by color to the correct roster. A player whose color or number cannot be read stays unattributed. A color outside the setup or an ambiguous number within one roster also stays unattributed.

## Scorekeeper event family

Each accepted action appends an event with the game envelope, `eventFamily: "scorekeeper"`, generated event ID, actor ID, server UTC `recordedAt`, and `mediaMs`. Pregame setup uses a null media time. During scoring the host provides elapsed milliseconds on the game timeline. A configured segment bounds the timeline. The local Game Center preview exposes the video time input for synthetic in-game and replay exercises.

| Event type | Payload and effect |
| --- | --- |
| `setup` | Game revision, home and guest team IDs, names, jersey colors and roster revisions. The Game Center renders both team headings from this record. |
| `score` | Team, canonical side, integer value `1`, `2` or `3`, and the shooter resolved from the scoring team's jersey roster or null for an unconfirmed shooter. Each of the three buttons accepts an unconfirmed score. |
| `correction` | Target score event, team, side, add or take-away, delta, prior value, resulting value and current shooter fields. A correction may adjust the score to an integer from zero through three, including removal at zero. The original event and each reversal remain available in the audit stream. |
| `confirm-shooter` | Target score event and the confirmed roster identity and jersey number. A later confirmation uses the original shot timestamp for matching and the confirmation timestamp for the audit. |
| Optional `foul` | Team, side and uniquely resolved jersey number and player ID. The authenticated event endpoint accepts this type. It is outside required scoring, reconciliation and grading. Its absence is valid, as the browser run demonstrates. |

Corrections always reference the original score ID. Command IDs make retries idempotent per actor and game. The preview applies score changes synchronously to an in-memory journal that lives for the local host session. Every event and its label are appended together. The label carries the source `scorekeeper-confirmed` when the shooter is explicitly confirmed, or `scorekeeper-entered` for other actions. Score labels retain both the action and original shot timestamps. The harness reads the final active label for each score through [the scorekeeper grading entry](scorekeeper-accuracy.mjs), with separate counts for confirmed, paired and unpaired labels. The source identifier stays separate from Phase 1 stat-book ground truth.

## Mutual verification

The AI sidecar is bound by `organizationId`, `gameId`, `eventId`, `mediaMs`, canonical `side`, and roster `playerId`. Its value vocabulary is exactly `1`, `2`, `3`, `INDETERMINATE`. Its counting decision uses `COUNTED`, `WAVED OFF` or `UNRESOLVED`. AI values and scorekeeper taps remain distinct records.

A current score and AI draft can pair within 500 ms inclusive on the same canonical team side. A pair requires known shooter and value and a counted basket. Matching prioritizes exact agreement, then smaller time distance and stable event IDs. Each event can participate once. Confirmation, corrections and AI updates recompute the state from current evidence.

| State | Transition evidence |
| --- | --- |
| **MATCHED** | Team, value and shooter agree within the matching window. |
| **VALUE CONFLICT** | Team and shooter agree, and both concrete values differ. |
| **SHOOTER CONFLICT** | Team and value agree, and both identified shooters differ. |
| **SCOREKEEPER ONLY** | The score has no assigned AI counterpart. A null shooter remains unconfirmed. |
| **AI ONLY** | The AI candidate has no assigned scorekeeper counterpart. Its reason preserves waived-off, unresolved, indeterminate or unconfirmed evidence where applicable. |

The Game Center surfaces conflicts and unmatched records for human review with both sides and their evidence. AI updates refresh the review list during the local session. Its scoring controls modify the scorekeeper's provisional record. The Phase 1 human review and certification path produces official stats. A made-and-waved-off AI sidecar appears in review as “Made basket · waved off · 0 draft points.”

## Presentation and runnable preview

Run `node engage/video-stats/round11-scorekeeper/host.mjs` and open `http://127.0.0.1:8767/`. The fixture-only browser login is `owner` with `synthetic-owner`. The Game Center reuses the shipped Boss Engage header, orange accent rule, charcoal cards, state pills and score emphasis from the archived [Round 2 polish](https://github.com/eaglevisiondigital/theboss/blob/ffe5cdcfd27dc09e3bb07a37eb4e472a91b68730/engage/video-stats/review-preview/round2-polish.md) and [Round 3 presentation verification](https://github.com/eaglevisiondigital/theboss/blob/1f73791b/engage/video-stats/round3-polish-integration/README.md). Chromium verified this visual system at desktop and mobile sizes. The exact simulation comparison remains unverified. R11-1 records the delivered HTML at 4,204 bytes with SHA-256 `0ab28c090353d90f8c666d84c233feef1c2f8074207a3e982e656c0243848576`, while the named standard is 73,849 bytes with SHA-256 `016affdbd170aca2cb2273254a7a02116aa7a3226904a0a566388e38251e2a17`.

## SYNTHETIC proof

```sh
node engage/video-stats/round11-scorekeeper/proof.mjs
PLAYWRIGHT_MODULE=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs node engage/video-stats/round11-scorekeeper/browser-proof.mjs
sha256sum engage/video-stats/round11-scorekeeper/synthetic-game.json
```

- SYNTHETIC fixture SHA-256 `7ee3a8253751caaa9448da8930c6eb76660de32755f5245563d77609904a59f4`. [Game script](synthetic-game.json)
- SYNTHETIC proof exits successfully with `"permissions": "PASS"`, `"pregameWithoutStatsSource": "PASS"`, nine timestamped events and nine separately sourced labels. The stream includes add `sk-3` and take-away `sk-4`, both linked to `sk-2`, shooter confirmation `sk-5`, unconfirmed score `sk-8`, and optional foul `sk-9`. The provisional total is 4–4. [Complete event stream and labeled store output](proof.json)
- SYNTHETIC reconciliation produces five of five states. The recorded pairs are `sk-2 / ai-match` **MATCHED**, `sk-6 / ai-value` **VALUE CONFLICT**, `sk-7 / ai-shooter` **SHOOTER CONFLICT**, `sk-8` **SCOREKEEPER ONLY** and `ai-missing-score` **AI ONLY**. Both of two color-resolved #11 cases return their distinct roster identities. Four unreadable or ambiguous controls remain null. [Full proof](proof.json)
- SYNTHETIC labeled grading deliberately finds a value conflict and a different shooter conflict. The output is `"basis": "scorekeeper-confirmed"`, nine labels, three paired confirmed scores, two of three shot values correct and two of three shooter identities correct. This is a separate new-scope harness measurement. [Full proof](proof.json)
- SYNTHETIC Chromium proof exercises both widths, the real authenticated HTTP command path, eight events and eight labels without the optional foul, and an incoming made-but-waved-off event rendered with zero draft points. [Browser command output](browser.txt)

The layered path requires no Phase 1 contract changes. Real accuracy remains at 0/7 checks, awaiting David's Calvary game film, independent stat book and timed human review.
