# Round 5 base RECONSTRUCTION

This partial RECONSTRUCTION starts from the Round 2 integrated preview at
`e15965986c45c54c430e7cf88f17a55095b3088a`. It adds the three retrievable
Decision #67 commits, `33cec2a`, `554ed91` and `ea458d4`, by cherry-pick.
The Round 2 integration record documents the incorporated fundraising economics
commit `a28e048`. This file is the sole change after the tested code and schema
revision `4e1cded715143d5b38ccf3cb2558a0dd86727c8c`.

BOSS is not live and is not processing funds. The verification below used
disposable synthetic fixtures.

| Gate | Recorded Round 3 target | Fresh partial RECONSTRUCTION |
| --- | ---: | ---: |
| Application tests | 756 passed | 753 passed, 0 failed |
| Targeted baseline PostgreSQL assertions | 143 passed | 143 passed |
| Supplemental Decision #67 assertions | 35 passed | 35 passed |
| Preview guard tests | 4 passed | Unavailable |
| Typecheck, lint and build | Passed | Passed |
| Signed hosted integration assertions | 9 passed | Not run |

The local PostgreSQL 17.11 probe applied 138 migrations using the pinned CI
image with its network disabled. The eight baseline suites and the supplemental
Decision #67 suite ran in one disposable cluster. The application gate ran
`npm run validate` using the repository's CI-format fixture and loopback app
origin.

The published Round 2 integrated source and Decision #67 are the established
scope of this RECONSTRUCTION. Equivalence to the Round 3 candidate is unproven.
The unavailable Round 3 components include the synthetic session issuer,
preview configuration and its test suite, signed hosted acceptance evidence,
decision derivation, visual fidelity changes, trace closure, Fan Experience,
Sponsors and Advertising, and Engage embed and walkthrough changes. The
three-test application count difference remains unattributed. The Round 3
draft migration and website package are outside this RECONSTRUCTION.
