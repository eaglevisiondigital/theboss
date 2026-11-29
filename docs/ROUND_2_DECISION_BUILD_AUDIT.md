# Round 2 decision build audit

Verified November 29, 2026 (America/Chicago). The candidate is `f9bbeef7273074f68aa9270dff1bb276a1f95a22`. The separate guardianship build is `ea458d4b03461ab0945ede7189f52ba35b7c3940`. [Candidate comparison](https://github.com/eaglevisiondigital/theboss/compare/f9bbeef7273074f68aa9270dff1bb276a1f95a22...ea458d4b03461ab0945ede7189f52ba35b7c3940)

| Decision | Build status | Evidence |
| --- | --- | --- |
| #66 | Built on the guardianship branch. Absent from the candidate. | `boss_guardianship_approve` consumes a fresh, signed verification for the exact target, requires a separate authorized approver, closes the dispute, and records the release and evidence IDs. The focused PostgreSQL suite passed all 35 assertions. [Migration](../supabase/migrations/20261129063000_decision_67_guardianship_quarantine.sql#L140) · [Fixture](../supabase/tests/decision_67_quarantine.sql#L222) |
| #68 | Unverified | The available decision record does not identify the numbered requirement. |
| #69 | Unverified | The available decision record does not identify the numbered requirement. |
| #70 | Unverified | The available decision record does not identify the numbered requirement. |
| #71 | Unverified | The available decision record does not identify the numbered requirement. |
| #72 | Unverified | The available decision record does not identify the numbered requirement. |

The source audit used the candidate [decisions record](https://github.com/eaglevisiondigital/theboss/blob/f9bbeef7273074f68aa9270dff1bb276a1f95a22/docs/DECISIONS.md) and the [Round 2 trace](https://github.com/eaglevisiondigital/theboss/blob/12329d177b421d6b2eaeada3542aa3bee2a14b0a/docs/ROUND_2_PROMPT_2_TRACE.md). Matching implementation and test coverage for #68–#72 requires the exact numbered requirements.

`supabase/tests/run-local.sh --test decision_67_quarantine.sql` ran against disposable PostgreSQL 17.11 pinned to the CI image digest, with networking disabled. The runner replayed 130 migrations before the fixture. It checked that a stale or forged verification, wrong child, self-approval, merchant role, and repeat release are denied. Independent approval released the participant and household cases and restored the prior valid profile authority. It also checked that release audit entries recorded the actor, time, reason, and exact verification path. The disposable database was removed after the run.
