# Engage projector withdrawal preparation

BOSS is not live and is not processing funds.

This preparation awaits David's decision and stays outside the Round 11 candidate. The verified source tree is `c03d2626c913d61155e868e67e970dac34b0d494`, from the Round 11 base `773f621ddaf2454183cb405266134b39d31ef238`.

The new migration drops the public Engage widget RPC and its underlying projection without a cascading drop. It preserves the preexisting calendar schedule projector and the restricted widget administration records and revocation path. The public embed route uses the existing unavailable response without a backend call. The management page no longer publishes widgets or generates code for an unavailable embed and still supports revocation. The generated API type omits the withdrawn RPC.

## Local SQL isolation

The CI-pinned PostgreSQL 17.11 image was run with no network, a read-only Git archive and its standard disposable synthetic harness. The SQL replay applied 139 migrations. Nine suites reported 12,886 passing assertions, including the withdrawal test's four checks. The unchanged calendar-only assertion was reached and the original next check stopped on the missing foreign key indexes shown below. No existing SQL assertion was edited or skipped. The later SQL suites and subsequent gates were NOT RUN.

```text
Testing phase3a_projector_withdrawal.sql
 passed_assertions
-------------------
                 4
(1 row)

Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL missing foreign key index: boss_private.engage_calendar_subscriptions.engage_calendar_subscriptions_person_id_fkey, boss_private.engage_check_outcomes.engage_check_outcomes_person_id_fkey, boss_private.engage_check_outcomes.engage_check_outcomes_recorded_by_fkey, boss_private.engage_poll_votes.engage_poll_votes_person_id_fkey, boss_private.engage_polls.engage_polls_author_id_fkey, boss_private.engage_push_deliveries.engage_push_deliveries_notification_id_fkey, boss_private.engage_push_subscriptions.engage_push_subscriptions_person_id_fkey, boss_private.engage_widgets.engage_widgets_published_by_fkey, boss_private.fundraising_card_payout_approvals.fundraising_card_payout_approvals_approved_by_fkey, boss_private.fundraising_card_payout_approvals.fundraising_card_payout_approvals_team_id_fkey, boss_private.fundraising_card_terms.fundraising_card_terms_recorded_by_fkey
```

The preparation does not amend the separate foreign key index check. The earlier calendar inventory error is absent on this preparation, and that result does not establish a full SQL replay pass.

## App verification

The R11-1 build record at `773f621ddaf2454183cb405266134b39d31ef238` does not cover this preparation's app edits. The fresh app verification used the workflow's format-only values. Its typecheck, lint, and build supersede that build record for this preparation branch only.

```text
> next typegen && tsc --noEmit
Generating route types...
✓ Types generated successfully

> eslint . --max-warnings=0

ℹ tests 753
ℹ pass 753
ℹ fail 0
ℹ skipped 0

Platform public and server environment validation passed.
✓ Generating static pages using 4 workers (17/17) in 290ms
└ ƒ /widgets/engage/[widgetId]

Withdrawn Engage embed response: 404 without outbound fetch
```

Typecheck, lint, the app test command, build, and the direct route check all exited 0. The direct route check invoked the route loader with a stub that rejects outbound fetch.
