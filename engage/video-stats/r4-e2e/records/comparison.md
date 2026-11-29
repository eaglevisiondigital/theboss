# R2 and R3 comparison

Boss Stats is a basketball post-game development preview inside Boss Engage.

| Measurement on the synthetic game | R2 | R3 |
| --- | ---: | ---: |
| Draft points, home–away | 16–3 | 16–3 |
| Certified points, home–away | 16–4 | 16–4 |
| Draft scoring plays covered | 11/12 | 11/12 |
| Reviewed scoring plays covered | 12/12 | 12/12 |
| OCR matched against generated anchors | 48/48 | 48/48 |
| Agent-operated active review | 50.969 s | 50.824 s |

Both archives report the same 79,057-byte, 48-second synthetic MP4
with SHA-256 `deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
R3 review was 0.145 s faster, a marginal change. The bundle's R2 figures
of 16–4 and 12/12 refer to the certified stage. Both rounds' certified
results matched the synthetic reference. [R2 archive](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records) · [R3 archive](https://github.com/eaglevisiondigital/theboss/tree/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records)

## EXPLAINED NON-REGRESSION

Both drafts omitted `truth-11`, the away player's made free throw at
31,000 ms in period 3, with 2:33 left on the scoreboard. The reviewer
added it in both rounds and each certified line gained one away point.
The fixture desaturates 31.0–31.8 s. The default predicate in both
versions of `shot-video.mjs` demands red, green and blue channel
differences that grayscale pixels cannot satisfy. Round 3 commit
`8fc4867` introduced a release tracker but kept that color detection
predicate. Comparing the two archived `run.json` objects after removing
run IDs showed only four changes, all to value confidence at 9,000,
21,000, 33,000 and 45,000 ms, from approximately 0.778 to zero for releases
without usable shooter evidence. The 15 draft timestamps and their
score-bearing fields agree across rounds.

```sh
for round in 2 3; do
  case "$round" in
    2) record=11e69769 ;;
    3) record=3fad35d2 ;;
  esac
  git show "$record:engage/video-stats/r$round-e2e/records/run.json" |
    jq -S 'del(.runId) | .draftEvents |= map(del(.runId))' > "/tmp/boss-r$round-run.json"
done
diff -u /tmp/boss-r2-run.json /tmp/boss-r3-run.json
git diff 801ba28d 1f73791b -- engage/video-stats/shot-video.mjs
```

[Archived run comparison output](r2-r3-run.diff)
