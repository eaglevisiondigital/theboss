# Exact projector inventory approval preparation

BOSS is not live and is not processing funds.

This preparation awaits David's decision and stays outside the Round 11 candidate. Its tested source is `a0db184e02a356a9e7e84e70c3c02855fa0bd443`, based on `773f621ddaf2454183cb405266134b39d31ef238`. It makes no schema or application changes, so the Round 11 base build record at `773f621ddaf2454183cb405266134b39d31ef238` still covers the app tree.

- The original inventory assertion is replaced with an exact two-signature expectation in `boss_calendar_public`. It fails for a missing function, altered signature, overload, or any additional projector.
- The same security suite verifies schema usage and create restrictions, the two definers and two invokers, empty search paths and exact function ACLs. It asserts RLS and anonymous raw-access denial across both projector source sets, with raw-access denial for both roles on the private widget and applicable competition and registration data. Existing calendar privilege and suite-wide security assertions remain in place.
- The new `phase6b_public_projection_contract.sql` uses existing synthetic fixtures and checks both roles and both callable paths, exact calendar and widget JSON keys, tenant provenance, private fields, calendar feature switches, recurrence, inactive and ineligible sources, registration eligibility, and standings generation changes. It complements the retained `phase6b_engage_widgets.sql` administrative isolation, private-participant and revocation checks.

## Full local replay

The CI-pinned PostgreSQL 17.11 image used no network and a read-only Git archive. The unmodified runner applied 138 migrations and reported 12,882 passing assertions across its first eight suites. The revised exact inventory and new role checks ran before the preserved next assertion failed. The SQL suite reports its count only at completion, so the stopped suite emitted no independent pass count. Later suites and subsequent gates were NOT RUN.

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:81: ERROR:  FAIL missing foreign key index: boss_private.engage_calendar_subscriptions.engage_calendar_subscriptions_person_id_fkey, boss_private.engage_check_outcomes.engage_check_outcomes_person_id_fkey, boss_private.engage_check_outcomes.engage_check_outcomes_recorded_by_fkey, boss_private.engage_poll_votes.engage_poll_votes_person_id_fkey, boss_private.engage_polls.engage_polls_author_id_fkey, boss_private.engage_push_deliveries.engage_push_deliveries_notification_id_fkey, boss_private.engage_push_subscriptions.engage_push_subscriptions_person_id_fkey, boss_private.engage_widgets.engage_widgets_published_by_fkey, boss_private.fundraising_card_payout_approvals.fundraising_card_payout_approvals_approved_by_fkey, boss_private.fundraising_card_payout_approvals.fundraising_card_payout_approvals_team_id_fkey, boss_private.fundraising_card_terms.fundraising_card_terms_recorded_by_fkey
```

## Focused projection contract

The same harness invoked `supabase/tests/run-local.sh --test phase6b_public_projection_contract.sql`. The run exited 0.

```text
Testing phase6b_public_projection_contract.sql
 passed_assertions
-------------------
                40
(1 row)

Focused SQL test passed: phase6b_public_projection_contract.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

The full replay remains failed. The missing foreign key index check was preserved and is independent of the request to approve the projector inventory.
