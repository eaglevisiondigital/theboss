# Boss Stats Round 8 acceptance and dependency record

Boss Stats is a basketball post-game development preview inside Boss Engage.

| Item | Closing state | Evidence |
| --- | --- | --- |
| Shots S1a | **CORRECTED AND RE-PROVEN** | R7-4's corrected check was rerun on the Round 7 tested build. SYNTHETIC calibrated `a1` and all four uncalibrated null-identity attempts passed. Verification commit `2cbc53a81a338e9d1b16f70a7e921af514587691`. [Verification](jersey.md) · [Full output](jersey.txt) |
| Review V1 | **DEPENDENCY NAMED** | The BOSS ecosystem lane owns the connected Engage development-preview host, authenticated actors, authorized media adapter and durable review store. The loopback stand-in proved the contract interface and demonstrably loses state on restart. [Host settlement](#review-v1-host-settlement) · [Full output](host-local.txt) |
| NETLIFY-CONNECT | **UNCLASSIFIED**, classification **INCOMPLETE** | A separate historical reachability evidence line. The Lane 9 Round 7 task-record custodian owns the missing target URL, exact command and proxy context, full failure output, and evidence linking the target to V1. Returned to R8-1. [CONNECT disposition](#netlify-connect-disposition) |

## Review V1 host settlement

**EXTERNAL DEPENDENCY.** The frozen Review boundary says, “The host supplies authenticated principals and trusted team-policy decisions.” It specifies scorekeeper authorization scoped to the owning team and separately authorized certified reads. The media boundary validates the owning team, opaque locator and qualified stats source, with a separate watch source. Review command processing commits the event and run revision, audit, replay response and any certified snapshot together. The same frozen contract identifies its implementation as a “synchronous store ... for the local preview” with “no media or provider access.” The connected acceptance criterion in R6-4 and R7-4 exercises these provisions through the actual Engage development-preview actor, media and durable-state adapters. The host supplies those adapters under the contract. [Review host boundary](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L16-L63) · [Media source boundary](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L36-L56) · [Review commit and replay](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L111-L139) · [Atomic state changes](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L171-L190) · [R6-4 connected criterion](https://github.com/eaglevisiondigital/theboss/blob/fdc2305d/engage/video-stats/round6-gaps/README.md#connected-engage-review-host--remainder) · [R7-4 delivery and local proof](https://github.com/eaglevisiondigital/theboss/blob/83fc762/engage/video-stats/round7-acceptance/README.md#v1--dependency-named)

The **BOSS ecosystem lane** owns delivery of a connected Engage development-preview host and a shared basketball post-game test game. Delivery includes authorized access to the attached qualified recording, authenticated Engage actors with owning-team scorekeeping and separate certified-read grants, and storage that persists review mutations atomically by organization, game and run. With those in place, the acceptance operator can reopen the run through a fresh host instance, check the retained revision and audit record, verify an identical command replay makes no second mutation, reject a stale command, and verify the authorized reader receives the exact certified score and linked clips. This is acceptance of the development-preview integration.

The local stand-in used configured principals, loopback media and process-local state against the 79,057-byte canonical SYNTHETIC clip `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`. The own-branch probe exited zero with these exact lines:

```text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
```

The restart result shows why the stand-in cannot satisfy connected durability acceptance. R8-3 records 9/9 component tests, 38/38 integrated tests and six passing Chromium scenarios on the same tested line. Both exact hosted reproductions remain unrun. [Local command and full output](host-local.txt) · [R8-3 Review evidence](https://github.com/eaglevisiondigital/theboss/blob/9318c1e780207d438b20a00ac4ec99341a2a40cf/engage/video-stats/round8-review/README.md)

## Netlify CONNECT disposition

**NETLIFY-CONNECT is UNCLASSIFIED. Classification is INCOMPLETE.** The bundle reports a Round 7 CONNECT failure. The committed R7-3 and R7-4 records provide no Netlify target URL, exact command, proxy context or raw result. Browser access to the original task history displayed `Domain forbidden`. R8-3 records the exact hosted replay as **NOT RUN**. The available artifacts establish neither whether the target was the V1 connected development preview nor whether a separate environment dependency caused the failure. The R6-4 verified CONNECT logs are for the unrelated YouTube test URLs.

The Lane 9 Round 7 task-record custodian owns recovery of the target URL, exact invocation and proxy context, raw failure output, and the target's relationship to V1. R8-1 records the returned line in its addendum. V1's named dependency rests on the frozen host boundary, connected acceptance criterion and fresh loopback restart evidence. [R7-3 record](https://github.com/eaglevisiondigital/theboss/blob/f303ae3/engage/video-stats/round7-review/README.md) · [R7-4 record](https://github.com/eaglevisiondigital/theboss/blob/83fc762/engage/video-stats/round7-acceptance/README.md) · [R8-1 addendum](https://github.com/eaglevisiondigital/theboss/blob/c20a8eed46565f7b27edbd6f3562533ece14e99e/engage/video-stats/round8-autopsy/host-evidence-addendum.md) · [R6-4 YouTube network log](https://github.com/eaglevisiondigital/theboss/blob/fdc2305d/engage/video-stats/round6-gaps/network.txt)

## Findings for David

Zero new criterion findings and zero Phase 1 contract-change flags. R7-4's closing list records zero criterion findings to carry forward. [R7-4 closing list](https://github.com/eaglevisiondigital/theboss/blob/83fc762/engage/video-stats/round7-acceptance/README.md#closing-list)
