# N22-2 regression disposition pass A

BOSS is not live and is not processing funds.

Pass A completed its assignment review at the GitHub-verified round base `029e64f3872753f0e630eba61c25644821a5e728`. The N22-1 table assigns zero regressions to N22-2. It assigns all three to N22-5 under the default rule for unestablished surfaces. The predecessor regression table and closing reconciliation identify the same three reports, and the two predecessor passes each recorded zero regression assignments. [N22-1 establishment](https://github.com/eaglevisiondigital/theboss/blob/029e64f3872753f0e630eba61c25644821a5e728/docs/NEXT22_1_ESTABLISHMENT.md#round-base-and-verification) · [N22-1 assignments](https://github.com/eaglevisiondigital/theboss/blob/029e64f3872753f0e630eba61c25644821a5e728/docs/NEXT22_1_REGRESSION_TABLE.md) · [N21 regression table](https://github.com/eaglevisiondigital/theboss/blob/2221253eac2e618be5e6d120cdeb1473a79b43bd/docs/NEXT21_1_REGRESSION_TABLE.md) · [N21 Pass A](https://github.com/eaglevisiondigital/theboss/blob/10ab603d0936ebb44cb01c03b3857d224b16d0ec/docs/NEXT21_2_RESIDUE_RECORD.md) · [N21 Pass B](https://github.com/eaglevisiondigital/theboss/blob/73b4dd402f8dbb043138328bed50d4fc3af15653/docs/NEXT21_3_RESIDUE.md) · [N21 closing dispositions](https://github.com/eaglevisiondigital/theboss/blob/f4cd772ef2f679d79341c7cea3fca2498ca35a23/docs/NEXT21_5_CLOSING_RECONCILIATION.md#regression-dispositions)

The read-only `python3 -I -` record comparison ran once at the round base and exited `0`. It checked the three row labels, predecessor blockers and evidence owners, current assignment and both predecessor passes’ quoted assignment counts. Its full output follows.

```text
Reported regression 1: predecessor blocker and owner match; assignment N22-5.
Reported regression 2: predecessor blocker and owner match; assignment N22-5.
Reported regression 3: predecessor blocker and owner match; assignment N22-5.
Both N21 pass records report zero regression assignments.
N22-2 ownership count: 0.
```

Pass A made zero regression fixes and had zero owned regressions to disposition. Regression verification runs are **NOT RUN** because Pass A had zero assignments. The assignment review is this pass’s sole committed change.
