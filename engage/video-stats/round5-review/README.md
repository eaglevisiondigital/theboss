# Boss Stats Round 5 Review

Basketball post-game development preview inside Boss Engage. The checkout used
`https://github.com/eaglevisiondigital/theboss.git` and R5-1's base
`4821675f2ae790d37f8b9529b69bd5310990885f`. The remediated working head for
the runs was `7341525b21e6895bf8b9fe4b85b234d044208370`.

**Verdict: STILL DEVIATES.** All eight R2-1 inventory checks passed. The local
connected preview exercises scoped review and official snapshot permissions.
The actual Boss Engage host and durable persistence remain with the BOSS
ecosystem lane. The original five screenshots also remain unavailable for
reproduction, so their acceptance is unverified. The five newly captured
scenarios below passed on the recovered synthetic input.

## Inventory and disposition

R2-1 at `d47586b0` reported eight passing tests and five narrative findings.
R3-1 at `bc67b268` retained those eight and added a ninth regression for imported
event shape and reviewer attribution. R4-1 at `da777a8` retained all eight and
the same additional regression. R4-2 at `50c19f9` retained the component-level
host deviation. R5-1 independently mapped all eight Review items and the
supplemental host boundary. The current commands and actual output are below.

| R2-1 inventory item | V1 clause | Round 5 disposition and evidence |
| --- | --- | --- |
| Starts a review from developer-supplied draft events and OCR anchors | `validateEvent`, `validateAnchor` | PASS. Component test of the same name. The browser proof compares the authenticated event stream and draft against the archived run, and seeks from the event to 3,000 ms. |
| Rejects foreign, confirmed, duplicate and unanchored draft events before starting a run | `validateEvent`, `validateAnchor` and review intake scope | PASS. Component test of the same name. |
| Requires a separate watch source and qualified stats source | `validateGame` and the fixed-view stats source | PASS for attached uploads. Component source separation test and browser playback on digest-bound media. The linked YouTube playback check belongs to R5-5. |
| Applies org, owning-team and explicit scorekeeper policy on the server | Scoped review and separately scoped official snapshot reads | PASS on the local interface. The direct and browser calls verify missing authentication, wrong organization, wrong team, read-only draft denial and scorekeeper-only official read denial. The actual Engage host remains open below. |
| Rejects stale revisions and replays commands without a second mutation | `validateCommand` and the service's revision and command-ID guards | PASS. Component test covers stale run, stale event and replay. The browser proof forces a stale correction view and the rejected delete leaves the audit at one entry after one replay. A subsequent manual correction succeeds with the current revisions. Client fix `7341525` fetches the current draft without replaying the stale command. |
| Gates certification on attribution, coverage and exact reconciliation | `validateCommand` and the service's certify guard | PASS. Component test of the same name. The browser refuses an unresolved confirmation, accepts a reasoned team-only correction, rejects unchecked coverage and then certifies with the reviewed score and coverage attestation. |
| Certifies the exact box score and preserves certified clip and score revisions | Official box score, immutable snapshots and event-scoped highlights | PASS in the service store. Component test of the same name verifies immutable revisions. An authorized reader obtains the SYNTHETIC 16–4 official score with 12 clips at revision 29. Durable host storage remains open below. |
| Checked-in UI fixture matches the server outputs | Draft and certified output shape | PASS. Component test of the same name. |

Additional R2-1 narrative findings and closure evidence:

- **The imported field boundary, human-only team attribution, and ambiguous
  populated identity** were closed at `c6ec300`. The extra-intake regression
  rejects surplus event and confidence keys, a model event already marked
  team-only, and a model event with an explicitly ambiguous populated player.
  The browser proof confirms an ambiguous draft after the reviewer supplies a
  team-only reason and preserves its null player and explicit unattributed row.
- **Separate media and coverage** were closed for local uploaded footage through
  `c6ec300`, `8fc4867`, `14e0d7f`, and the digest-bound hosted playback in
  `211fd37`. The browser proved synchronized playback on that local path.
- **Engage host and persistence remains the sole carried-forward Review
  deviation.** R3-1 and R4-2 identified the need for real authenticated Engage
  principals, the owning-team policy and durable official snapshots. R4-4
  at `4e03c62` demonstrated the loopback interface and named the external
  dependency. The BOSS ecosystem lane owns supplying the authenticated
  organization/team/role principal, scoped scorekeeper and certified-read
  policy, authorized attached media, and game-keyed storage that commits
  event/run revision, audit, replay and revisioned snapshots atomically.
  The loopback process keeps its state in memory. Fresh local evidence is
  below. The local surface now stays inert during initialization and shows
  no default fixture if the connected draft request is denied (`7341525`).
  The frozen contracts and box score modules have an empty diff at
  `bbd620f4`.

## Screenshot rerun

The attachment's historical summary states that four of five screenshots failed
acceptance. Exact names, images and failure evidence are absent from the
recovered `da777a8`, `50c19f9`, `4821675` and `4e03c62` records. The
historical Codex task record is unavailable here. Searching recovered branches
for tracked PNG, JPG and WebP history returned no matches before adding this
round's captures. The original set is **FAIL for reproduction**. The owner of
the archival blocker is Lane 9's Round 4 task record custodian. The following
named local scenarios were diagnosed from the R2-1 inventory and exercised
fresh, so their PASS verdicts apply to these captures.

| Round 5 screenshot | Verdict and evidence |
| --- | --- |
| [01-scoped-timestamp.png](screens/01-scoped-timestamp.png) | PASS. The authenticated connected screen sought the event's 3,000 ms timestamp exactly on the attached video. Unauthenticated draft read returned 401. Wrong team, wrong organization and certified-read-only draft access returned 403. A denied connected request rendered zero fixture events and left controls inert. |
| [02-stale-replay.png](screens/02-stale-replay.png) | PASS. The stale delete displayed a run-change message and made zero mutations. Identical replay kept revision 2 and exactly one audit entry. A wrong-team write returned 403. The subsequent user correction operated on the reloaded draft. |
| [03-ambiguous-jersey.png](screens/03-ambiguous-jersey.png) | PASS. The initial confirm was refused. The reasoned team-only correction then confirmed the event with `playerId:null` and a separate unattributed row. |
| [04-coverage-gate.png](screens/04-coverage-gate.png) | PASS. Authorized add, confirm, correct and delete actions were present in the server audit. Certification with unchecked coverage was rejected and official output was still null. |
| [05-official-score.png](screens/05-official-score.png) | PASS. An authorized reader received SYNTHETIC 16–4 game-keyed certification at revision 29 and 12 clips after attestation. Scorekeeper-only official read was denied. Chromium reported zero page errors. |

## Commands and output

Node v24.22.3, FFmpeg 7.1.5 and Chromium 156.0.8078.79. The media generator
used the original renderer at `801ba28d769585baf8fa7e861cad9b3d9b1cbc58`.
It emitted:

```text
{"durationMs":48000,"mediaBytes":79057,"mediaDigest":"deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd"}
```

From this worktree root, set the paths to the renderer checkout and Playwright
entry for the environment:

```sh
node --test engage/video-stats/review.test.mjs engage/video-stats/review-preview/*.test.mjs
node --test engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
BOSS_MATERIAL_ONLY=1 node engage/video-stats/r4-e2e/prepare.mjs "$PWD" /tmp/boss-r5-review-material "$R2_RENDERER_CHECKOUT"
PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node engage/video-stats/round5-review/acceptance.mjs /tmp/boss-r5-review-material/synthetic-game.mp4 engage/video-stats/round5-review/screens
git diff --exit-code bbd620f4 -- engage/video-stats/contracts.mjs engage/video-stats/box-score.mjs
```

All commands exited zero. [Component output](component.txt) records 9 passed,
0 failed. [Integrated output](integrated.txt) records 38 passed, 0 failed.
[Browser output](browser.txt) quotes the assertions for all five captures.
