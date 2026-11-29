# Boss Stats Round 5 comparison

**EXPLAINED NON-REGRESSION.** The retrievable R4-3 comparison at
`4821675f2ae790d37f8b9529b69bd5310990885f` settles the disputed one-point
difference. The bundle used the SYNTHETIC Round 2 certified score of 16–4
as the Round 2 draft score. The archived SYNTHETIC R2 and R3 drafts are
both 16–3. Each reaches a SYNTHETIC certified 16–4 because the reviewer
added the same away made free throw. The installed media renderer reproduced
the archived 79,057-byte, 48-second fixture exactly. Its SHA-256 is
`deaa89c0a14e425e2294e6ee00ab53344f05bc3cad2bb2804399adc253f00cdd`.
[R4 comparison](../../r4-e2e/records/comparison.md)

The missing event is `truth-11`, an away made free throw at 31,000 ms,
period 3, with 153,000 ms on the clock. The grayscale interval
31.0–31.8 seconds defeated the default orange-ball predicate. Round 3
introduced the release tracker in `8fc4867` and kept that predicate.
SYNTHETIC Round 4, running pipeline
`211fd379ad06e35b69a7588b117e16c1097127bd`, reached 16–4 in draft and
certified review. The footage-derived ball-position fallback supplied
eight observations during the grayscale interval, 31.0–31.7 seconds.
This let the fixture-specific release hint supply team, jersey and
free-throw context for `draft-shot-31000`.
[R4 run and reviewer evidence](../../r4-e2e/records/run-record.md)

The score and event checks below were rerun for Round 5.

```sh
for spec in '11e69769 r2' '3fad35d2 r3' '4821675 r4'; do
  read -r commit round <<< "$spec"
  for name in draft-box-score confirmed-box-score; do
    printf 'SYNTHETIC %s %s ' "$round" "$name"
    git show "$commit:engage/video-stats/$round-e2e/records/$name.json" |
      jq -c '(.boxScore // .).rows | map(select(.kind == "team") | {key: .side, value: .points}) | from_entries'
  done
done
```

```text
SYNTHETIC r2 draft-box-score {"home":16,"away":3}
SYNTHETIC r2 confirmed-box-score {"home":16,"away":4}
SYNTHETIC r3 draft-box-score {"home":16,"away":3}
SYNTHETIC r3 confirmed-box-score {"home":16,"away":4}
SYNTHETIC r4 draft-box-score {"home":16,"away":4}
SYNTHETIC r4 confirmed-box-score {"home":16,"away":4}
```

```sh
for spec in '11e69769 r2' '3fad35d2 r3'; do
  read -r commit round <<< "$spec"
  git show "$commit:engage/video-stats/$round-e2e/records/run.json" |
    jq -S 'del(.runId) | .draftEvents |= map(del(.runId))' > "$BOSS_WORK/$round-compare.json"
  git show "$commit:engage/video-stats/$round-e2e/records/truth.json" |
    jq -c '.humanEvents[] | select(.eventId == "truth-11") | {eventId,mediaMs,period,clockRemainingMs,side,value,outcome}'
done
diff -u "$BOSS_WORK"/{r2,r3}-compare.json
```

Both truth lookups printed the same row. The SYNTHETIC normalized archive
diff exited 1 and listed four changes, each changing `confidence.value` to
zero for events at 9,000, 21,000, 33,000 and 45,000 ms. It showed zero
changes to the score-bearing fields.

```text
{"eventId":"truth-11","mediaMs":31000,"period":3,"clockRemainingMs":153000,"side":"away","value":1,"outcome":"made"}
```

[R2 draft and review](https://github.com/eaglevisiondigital/theboss/tree/11e69769489e9ae8f9b44aecdb4f4be6a27a61ab/engage/video-stats/r2-e2e/records) · [R3 draft and review](https://github.com/eaglevisiondigital/theboss/tree/3fad35d251cb4c5d4a085bf489f7480612fee026/engage/video-stats/r3-e2e/records)
