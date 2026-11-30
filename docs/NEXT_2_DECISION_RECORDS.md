# N-2 approval decision records

BOSS is not live and is not processing funds.

David made the four decisions on November 29, 2026, at 8:44 p.m. CST.
The governing contracts and distinct owner-only designation packages are
incorporated at their committed locations below. This record updates their
execution dispositions for the post-closure round.

| Decision and work-table citation | Governing decision package | Current execution disposition |
| --- | --- | --- |
| Projector preparations approved on the approval-lands path. N7 and N22 reference C8. | `build/closure-3` `60994c11041af29b211d85aa52e402ebe41a1bb5`, [projector decision package][projector]. | **LANDED. EXECUTED IN ROUND 13** on `build/r13-3` at tested merge `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3`. Verified in place on `build/next-2`. The owning execution record quotes 40/40 for the focused projection contract and 74/74 for the Phase 3A security file. [Round 13 execution][approved-run] |
| Calendar and Engage widget signatures and RPC wrappers approved on the approval-lands path. N7 and N22 reference C9. | `build/closure-3` `60994c11041af29b211d85aa52e402ebe41a1bb5`, [widget signatures and RPC wrappers decision package][widgets]. | **LANDED. EXECUTED IN ROUND 13** on `build/r13-3` at tested merge `ca8fe6ba1ab70f8dc4162ef94a10573dae855fe3`. Verified in place on `build/next-2`. The owning execution record quotes 40/40 for the exact signatures, wrappers and projection payload. [Round 13 execution][approved-run] |
| Platform preview designated **OWNER-ONLY**. N8, N10 and N12 reference C10. | `build/closure-4` `23104418773d62b2cfab0b88c2ecf6bc576a56c5`, [platform designation package][platform]. | **NOT EXECUTED.** The owning record establishes the missing private site ID, configured owner-only visitor perimeter, ready deploy ID and matching exact SHA, authorized private visitor and app access, isolated synthetic project and compatible pinned issuer with the authorized personas and reviewed fixtures. N-4 incorporates the exact inputs under N8, N10 and N12. [Hosted execution evidence][hosted] |
| Bossplus preview designated **OWNER-ONLY**. N9 and N11 reference C11. | `build/closure-4` `23104418773d62b2cfab0b88c2ecf6bc576a56c5`, [bossplus designation package][bossplus]. | **NOT EXECUTED.** The owning record establishes the missing independently private site ID, configured owner-only visitor perimeter, ready nested deploy ID and matching exact SHA, separate authorized private visitor and app access, and separate empty synthetic project and pinned issuer. N-4 incorporates the exact inputs under N9 and N11. [Hosted execution evidence][hosted] |

The in-place verification ran on `build/next-2` at tested source
`6880972db209b42c7edb898dd4e5ccd5b329ae4c`. `git merge-base --is-ancestor`
checked the approved preparation and the tested execution, and `git diff
--exit-code` compared the approved SQL tests, migrations and generated
contracts to their governing revisions. The exact alternative ref was fetched
from GitHub and its ancestry check returned the expected exit 1.

```text
Round 13 tested approval merge is an ancestor
Approval-lands preparation is an ancestor
Both approved test files match the preparation
Denied-or-absent alternative is outside ancestry
Approval source migrations, generated contracts and signed SQL test files match the Round 13 tested revision
App and preview harness inputs match N-1
```

GitHub advertised the included `build/r11-3-approval-lands` preparation at
`042308b9b98a87955ce5cac63c171dee57c87c10` and the unexecuted alternative
`build/r11-3-approval-denied-or-absent` at
`05c297aef5693a8cc41da894711adc50753de383`. The local SQL run under N7 and
N22 also reached the two approved verification files and printed these counts.
[N-2 replay record](NEXT_2_CLOSING_RECORD.md#current-sql-replay-and-phase-7e-diagnosis)

```text
Testing phase3a_security.sql
 passed_assertions
-------------------
                74
(1 row)

Testing phase6b_public_projection_contract.sql
 passed_assertions
-------------------
                40
(1 row)
```

The owner-only designation
preparation remains recorded at `build/r13-4`
`7079c8fa67f1631cb5ed85b84252da9b37813e90`; hosted execution remains with the
prerequisites above. The current bossplus pointer's last recorded source is
`2956a394c6025009560ce969d75fea8e5d5f4f03`. [Round 13 preview preparation][preview-run] ·
[Bossplus pointer evidence][bossplus]

[projector]: https://github.com/eaglevisiondigital/theboss/blob/60994c11041af29b211d85aa52e402ebe41a1bb5/docs/CLOSURE_PROJECTOR_DECISION.md
[widgets]: https://github.com/eaglevisiondigital/theboss/blob/60994c11041af29b211d85aa52e402ebe41a1bb5/docs/CLOSURE_WIDGET_SIGNATURES_DECISION.md
[approved-run]: https://github.com/eaglevisiondigital/theboss/blob/bf234b315f3ae4facd36609342b7b7ebae9711ec/docs/ROUND_13_SQL_REPLAY.md#approval-execution
[platform]: https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_PLATFORM_PREVIEW_DESIGNATION.md
[bossplus]: https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_BOSSPLUS_PREVIEW_DESIGNATION.md
[hosted]: https://github.com/eaglevisiondigital/theboss/blob/23104418773d62b2cfab0b88c2ecf6bc576a56c5/docs/CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record
[preview-run]: https://github.com/eaglevisiondigital/theboss/blob/7079c8fa67f1631cb5ed85b84252da9b37813e90/docs/ROUND_13_PREVIEW_EXECUTION.md#engineer-preparation-and-focused-verification
