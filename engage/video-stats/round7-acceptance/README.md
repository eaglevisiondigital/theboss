# Boss Stats Round 7 acceptance and dependency record

Boss Stats is a basketball post-game development preview inside Boss Engage.

The branch starts at the GitHub-verified Round 6 tested line `1ea13c1482c19869ff7dbcd9105487b1dfadb55d`. The landed R7-1 classification at `db21fb2b169a54389b792ba879fd239de7116f4e` assigns one external dependency to this handoff. The verified autopsy addendum at `72c1c9f922f490334517d9c53e1a1f9834ac1dc4` adds a Shots acceptance defect. [Round 6 pipeline receipt](https://github.com/eaglevisiondigital/theboss/blob/2ff9636f3e42cd8ef627868a9cf31c16c83ca21b/engage/video-stats/r6-e2e/pipeline-head.txt) · [Autopsy classification table](https://github.com/eaglevisiondigital/theboss/blob/db21fb2b169a54389b792ba879fd239de7116f4e/engage/video-stats/round7-autopsy/README.md#classification-table)

## V1 · DEPENDENCY NAMED

**Owner.** The BOSS ecosystem lane owns the connected Engage review host. Architecture ruling 3 assigns app access by organization, team and role. The frozen review service specifies, “The host supplies authenticated principals and trusted team-policy decisions.” The retained R6 gap specifies the connected host's authorized media and durable review state obligations. [Frozen review boundary](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/review.mjs#L18-L65) · [Round 6 gaps](https://github.com/eaglevisiondigital/theboss/blob/fdc2305dfb932f363737cf82a97497ebd04a5b40/engage/video-stats/round6-gaps/README.md#connected-engage-review-host--remainder)

**Delivery for acceptance.** Provide a connected Engage development-preview host and a shared basketball post-game test game. The host must resolve authenticated Engage actors, enforce the owning-team scorekeep grant and separate certified-read grant, serve the game's authorized attached stats recording, and persist game/run state atomically. Persistence must retain event and run revisions, audit entries, replay results and immutable certified snapshots across host instances. The test game and fixture actors must permit running the scoped media and review checks under those real host adapters. To close V1, reopen the run in a new host instance, verify the previous revision and audit entries, replay the same command without another mutation, reject a stale command, and confirm the separately authorized official read returns the same certified score and linked clips.

**Interim local evidence.** The loopback host with configured fixture principals and in-memory review state is a stand-in for the frozen interface. On canonical SYNTHETIC media, the HTTP probe and all six connected browser scenarios exited zero. The media bytes matched the qualified attachment digest. The probe observed these exact results.

```text
Review local HTTP permissions: unsigned=401 reader-draft=403 other-team=403 reader-official=200; bound media digest matches
Review local HTTP commands: confirmed revision=2 replay revision=2 stale=409/STALE_RUN; missing coverage=COVERAGE_REVIEW_REQUIRED; pending shots=REVIEW_REQUIRED
Review host recreated from same inputs: revision=1 auditEntries=0; the previous revision=2 was process-local
```

The SYNTHETIC browser run produced a game-keyed certified score of 16–4 at revision 29 with 12 linked clips. A scorekeeper without the separate official grant received HTTP 403 and retained the Draft display. The restart result establishes why the loopback proof leaves real host acceptance open. [Executed commands and full output](local-proof.txt) · [Autopsy host evidence](https://github.com/eaglevisiondigital/theboss/blob/db21fb2b169a54389b792ba879fd239de7116f4e/engage/video-stats/round7-autopsy/README.md#v1-actual-connected-engage-review-authorization-and-durable-records)

## S1a · CORRECTED AND RE-PROVEN

The original check expected `playerId:"a1"` with player calibration removed. The rendered mark consists of five identical `110110` rows. The initial test interpreted the two bars as `00` using the private fixture dictionary, although the footage supplies no independently readable `00`. The frozen event contract permits null when identity is unresolved and requires a populated ID to match the roster for the event side. Architecture ruling 5 requires reading visible jersey numbers and matching them to the roster. The corrected check keeps the calibrated positive control and requires null identity and zero player confidence on every emitted attempt in the same footage without trusted mapping. The calibrated test explicitly supplies the mapping and expects the `a1` event at 5,000 ms with positive confidence. The uncalibrated test must inspect at least one emitted attempt. A second uncalibrated control retains the same unreadable mark, disables the possession prelude and requires null identity and zero player confidence specifically on the 5,000 ms attempt. [Autopsy addendum](https://github.com/eaglevisiondigital/theboss/blob/72c1c9f922f490334517d9c53e1a1f9834ac1dc4/engage/video-stats/round7-autopsy/s1-addendum.md#s1a-optical-identity-demand) · [Frozen event validator](https://github.com/eaglevisiondigital/theboss/blob/bbd620f4d197cc66040d37e0eb880a02408990d7/engage/video-stats/contracts.mjs#L59-L75)

On the R6 build line, the corrected SYNTHETIC run exited zero. The calibrated control returned `a1` with player confidence 0.65 at 5,000 ms. Footage alone emitted attempts at 3,000, 7,000 and 9,000 ms, all with null player ID and player confidence 0. With the possession prelude disabled, the SYNTHETIC 5,000 ms attempt was present and had null player ID and player confidence 0. The omitted uncalibrated attempt at 5,000 ms with the prelude present is the distinct S1b code defect, with its own acceptance check in R7-2. This identity-only proof leaves S1b open for that handoff. [Corrected check](opaque-jersey.mjs) · [Executed command and full output](opaque-jersey.txt)

## Closing list

| Item | State | Evidence |
| --- | --- | --- |
| Shots S1a | **CORRECTED AND RE-PROVEN** | The commit introducing the corrected check and its passing output. |
| Review V1 | **DEPENDENCY NAMED** | Owner, delivery, expected connected-host acceptance and observed stand-in results above. |

The revised classification identifies zero criterion findings for David. The historical screenshot archive items and general optical tracking remain UNCLASSIFIED in R7-1. The R6 YouTube-link remainder is a separate path from this uploaded-media acceptance item. [Classification and archive evidence](https://github.com/eaglevisiondigital/theboss/tree/db21fb2b169a54389b792ba879fd239de7116f4e/engage/video-stats/round7-autopsy)
