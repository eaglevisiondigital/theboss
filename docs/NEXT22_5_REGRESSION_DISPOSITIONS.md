# N22-5 regression dispositions

BOSS is not live and is not processing funds.

N22-5 owns all three reports because the committed record gives no attributable defect, affected surface or action, blocking state, or prior fix. Both regression passes confirmed zero assignments. [N22-1 assignment and sources](NEXT22_1_REGRESSION_TABLE.md) · [Pass A](NEXT22_2_REGRESSION_DISPOSITION.md) · [Pass B](NEXT22_3_REGRESSION_DISPOSITIONS.md) · [N21 closing dispositions](https://github.com/eaglevisiondigital/theboss/blob/f4cd772ef2f679d79341c7cea3fca2498ca35a23/docs/NEXT21_5_CLOSING_RECONCILIATION.md#regression-dispositions)

| Report | Disposition | Blocker quoted from N21 | Evidence owner |
| --- | --- | --- | --- |
| Reported regression 1 | **STANDING** | “The underlying item-level N17 report is unavailable. Its defect, surface, blocking state and prior disposition are unestablished.” | DT, holder of the N17 sweep account. |
| Reported regression 2 | **STANDING** | “The underlying item-level N17 report is unavailable. Its defect, surface, blocking state and prior disposition are unestablished.” | DT, holder of the N17 sweep account. |
| Reported regression 3 | **STANDING** | “The underlying item-level N17 report is unavailable. Its defect, surface, blocking state and prior disposition are unestablished.” | DT, holder of the N17 sweep account. |

The engineer-side review checked the original N17 branches at their GitHub heads, searched each `docs/NEXT17_*` record at those heads for the item-level report or the three report labels, reviewed the N17 closing record, and cross-checked the N21-1, N21-5, and N22-1 rows and the two assignment passes. The N21 source search documents the unavailable original task and private report. The current task inputs likewise supply no item-level report. The three labels and their exact blocker and owner are attributable. The defects remain unestablished, so regression-specific verification is **NOT RUN**. [N17 closing record](https://github.com/eaglevisiondigital/theboss/blob/1834669496d8c1f95598b69f2fc14a64a7861151/docs/NEXT17_5_CLOSING_STATEMENT.md) · [N21-1 search](https://github.com/eaglevisiondigital/theboss/blob/2221253eac2e618be5e6d120cdeb1473a79b43bd/docs/NEXT21_1_REGRESSION_TABLE.md) · [N22-1 receipt](NEXT22_1_ESTABLISHMENT.md#input-receipt-and-findings)

The read-only `python3 -I -` comparison ran at `cb242d83855d3135eacd4b7abe856ebe6bdf7027` and exited `0`. It obtained the five N17 heads with `git ls-remote --heads origin 'build/next17-*'` and read only the committed documents using `git ls-tree` and `git show`. Its output follows.

```text
build/next17-1 69254e99bf78e606e5bf77b003403390381e05ca: 4 N17 record(s), 0 item-level report label matches.
build/next17-2 3126f6181149299c8417edf9de984767b2ef9531: 6 N17 record(s), 0 item-level report label matches.
build/next17-3 89a27c36f1fa8858e346383d6e25591833a0982d: 6 N17 record(s), 0 item-level report label matches.
build/next17-4 80f9a96aadf775be1a203d31757f60b31cf99ede: 5 N17 record(s), 0 item-level report label matches.
build/next17-5 1834669496d8c1f95598b69f2fc14a64a7861151: 10 N17 record(s), 0 item-level report label matches.
Reported regression 1: blocker and owner match all three committed records. Assignment: N22-5.
Reported regression 2: blocker and owner match all three committed records. Assignment: N22-5.
Reported regression 3: blocker and owner match all three committed records. Assignment: N22-5.
N22-2 and N22-3 record zero assignments. N22 inputs provide no item-level N17 report.
```
