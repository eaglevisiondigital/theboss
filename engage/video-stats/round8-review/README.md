# Boss Stats Round 8 Review evidence

Boss Stats is a basketball post-game development preview inside Boss Engage.

## Zero assigned code defects

The verified R8-1 table at `947b6bebe7007764188b7adc208cf28a34d6ffd5` assigns Review zero code defects. V1 is an external dependency on the actual Engage host boundary. V2 is unclassified pending the original Round 4 screenshot assertions, images, seed, rendering target and failed observations or equivalent evidence. The Round 7 closing record at `bdb298577da1af873762e5dc72be83cc0c98244b` identifies the tested line as `17883573dbd3cebb58fd619fadcd9dcaf021327a`; the R7 accuracy ref advertised that exact SHA before these runs. This branch contains evidence only. Fixed and re-proven, contract-change flags and failed fixes each total zero. [R8-1 classification](https://github.com/eaglevisiondigital/theboss/blob/947b6bebe7007764188b7adc208cf28a34d6ffd5/engage/video-stats/round8-autopsy/README.md#verified-classification-table) · [Checkout and source search](checkout.txt)

## Reported two-host replay

| Slot in the supplied summary | Verified target and recipe | Round 8 result |
| --- | --- | --- |
| First reported R7 host | Exact hostname, endpoint, fixture game and actors, executed command and original failure text are absent from the committed evidence. | **NOT RUN**. No exact reproducible target or command. |
| Second reported R7 host | Same missing inputs. No committed identifier distinguishes the second host from the first. | **NOT RUN**. No exact reproducible target or command. |

R7-3 at `f303ae37c010031304d201a5323ac6c126e5976e` contains the local component and integrated suite records. R7-4 at `83fc7621d5b85937ee00e331e4ec8da80a9eeeb6` gives the requirements for connected development-preview acceptance and the loopback evidence. It carries no Netlify URL, exact command or CONNECT failure output. The actual R7 task reply was unavailable. The coordinator's attempt to open Codex task history received `Domain forbidden`. The reported two failures and the Netlify failure therefore lack verified per-host transcripts. There is no evidence that the Netlify attempt targeted either reported host. No production requests were made. [R7-3 record](https://github.com/eaglevisiondigital/theboss/blob/f303ae3/engage/video-stats/round7-review/README.md) · [R7-4 record](https://github.com/eaglevisiondigital/theboss/blob/83fc762/engage/video-stats/round7-acceptance/README.md) · [R6-4 connected host remainder](https://github.com/eaglevisiondigital/theboss/blob/fdc2305d/engage/video-stats/round6-gaps/README.md#connected-engage-review-host--remainder)

## Fresh local stand-in

The loopback HTTP and Chromium checks used the same byte-identical SYNTHETIC comparison clip, SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`, from R8-1's canonical renderer run. The host used configured fixture principals and process-local state.

```sh
MEDIA=/workspace/work/r8-autopsy-material/synthetic-game.mp4
PLAYWRIGHT_ESM=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs
node --test --test-reporter=spec engage/video-stats/review.test.mjs engage/video-stats/review-preview/*.test.mjs
node --test --test-reporter=spec engage/video-stats/*.test.mjs engage/video-stats/review-preview/*.test.mjs
node engage/video-stats/round7-autopsy/baseline-probe.mjs "$MEDIA"
PLAYWRIGHT_MODULE="$PLAYWRIGHT_ESM" node engage/video-stats/round6-review/acceptance.mjs "$MEDIA" /workspace/work/r8-review-captures
```

All four commands exited 0. The component reported `tests 9`, `pass 9`, `fail 0`. The integrated suite reported `tests 38`, `pass 38`, `fail 0`. [Component output](component.txt) · [Integrated output](integrated.txt)

```text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
```

All six Chromium scenarios passed. The SYNTHETIC run sought the bound event at the expected timestamp, rejected the wrong team and organization, preserved one audit entry through command replay, left ambiguous identity null, exercised add, confirm, correct and exclude, checked the coverage gate and certified the exact SYNTHETIC 16–4 score at revision 29 with 12 linked clips. A scorekeeper lacking the separate read grant saw `Draft · certification recorded` and received HTTP 403 for the official snapshot. The restart result establishes the boundary of this local proof. R8-4 owns the V1 disposition. [HTTP output](local-http.txt) · [Browser output](local-browser.txt)
