# N22-3 regression disposition Pass B

BOSS is not live and is not processing funds.

Pass B branched from the GitHub-verified `build/next22-1` head `029e64f3872753f0e630eba61c25644821a5e728`. Its assigned regression count is **0**. The establishment maps all three reported regressions to N22-5 because the item-level defects and affected surfaces remain unestablished. [N22-1 round base](https://github.com/eaglevisiondigital/theboss/blob/029e64f3872753f0e630eba61c25644821a5e728/docs/NEXT22_1_ESTABLISHMENT.md#round-base-and-verification) · [N22-1 regression assignments](https://github.com/eaglevisiondigital/theboss/blob/029e64f3872753f0e630eba61c25644821a5e728/docs/NEXT22_1_REGRESSION_TABLE.md)

The assignment review compared the three report labels, blockers and evidence owners against the pinned N21 regression table and PR #56 closing record. Both N21 pass records also show zero assigned regressions. [N21-1 regression table](https://github.com/eaglevisiondigital/theboss/blob/2221253eac2e618be5e6d120cdeb1473a79b43bd/docs/NEXT21_1_REGRESSION_TABLE.md) · [N21-2 Pass A](https://github.com/eaglevisiondigital/theboss/blob/10ab603d0936ebb44cb01c03b3857d224b16d0ec/docs/NEXT21_2_RESIDUE_RECORD.md) · [N21-3 Pass B](https://github.com/eaglevisiondigital/theboss/blob/73b4dd402f8dbb043138328bed50d4fc3af15653/docs/NEXT21_3_RESIDUE.md) · [PR #56 regression dispositions](https://github.com/eaglevisiondigital/theboss/blob/f4cd772ef2f679d79341c7cea3fca2498ca35a23/docs/NEXT21_5_CLOSING_RECONCILIATION.md#regression-dispositions)

The read-only assignment check ran with `python3 -I -` in the Pass B worktree at the round base. It used `git rev-parse`, `git ls-remote --exit-code` and `git show` on the cited commits. It exited `0` with this output.

```text
Round base matches GitHub and Pass B worktree: 029e64f3872753f0e630eba61c25644821a5e728
Reported regression 1: predecessor blocker and evidence owner match. N22-5 assigned.
Reported regression 2: predecessor blocker and evidence owner match. N22-5 assigned.
Reported regression 3: predecessor blocker and evidence owner match. N22-5 assigned.
Both N21 regression assignment records show zero assignments to their passes.
N22-3 assigned regressions: 0
```

Pass B closes with **0 FIXED ON EVIDENCE** and **0 STANDING** within its assigned set. Regression-fix verification and app checks are **NOT RUN** for this pass because its assigned set is empty. The assignment record is the sole change from the round base.
