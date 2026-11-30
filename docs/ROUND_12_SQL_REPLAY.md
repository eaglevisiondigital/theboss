# Round 12 projector and database replay evidence

BOSS is not live and is not processing funds.

## Round 11 establishment

R11-3 classified the candidate stop as **REPLAY-HARNESS ARTIFACT** and
recorded the cause as “calendar-only projector inventory predates intentional
Engage widget publication.” The exact catalog expectation was `{}` and the
observed set was `{boss_calendar_public.engage_widget_public(uuid)}`. Its
synthetic catalog confirmed the helper was a security definer with an empty
search path and role-specific execute, and showed the Engage RPC wrapper in the
separate `public` schema. The helper projects explicitly published, unrevoked
schedule, standings and registration widgets for active organizations from
`boss_private.engage_widgets` and the limited source relations listed in the
decision package. The stop does not establish hosted Data API exposure. [R11-3
replay and quoted catalog output on `build/r11-3` at `5ee569af619997aaca9d3a44ca4fa76d3e245595`](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md#exact-projector-diagnosis)

The assertion is the following predicate at source line 23, in the block
whose exception location is line 29. [Candidate SQL source](https://github.com/eaglevisiondigital/theboss/blob/133104fe5bad1393566214b5854ad17b09ecf706/supabase/tests/phase3a_security.sql#L23)

```sql
 IF EXISTS(SELECT 1 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='boss_calendar_public' AND p.proname<>'read_schedule') THEN RAISE EXCEPTION 'FAIL unexpected public projector';END IF;v_passed:=v_passed+1;
```

The Round 11 candidate run reached that assertion after 138 migrations and
12,882 reported passes from eight SQL files. A separate focused Engage widget
run reported seven passing assertions. R11-3 recorded the historical
754-assertion replay **NOT RUN** because the original selection, invocation and
synthetic fixtures could not be recovered. [R11-3 run and source audit](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md)

## Fresh Round 12 candidate replay

The source was `build/r12-3` at `133104fe5bad1393566214b5854ad17b09ecf706`,
based on GitHub-verified `build/r12-1` at
`196ecd92ce57acc1cb2388f95dca3337bcb1ae28`. This source adds the independent
index migration and a decision record. The platform application tree is
identical to the one covered by the [R12-1 build record](https://github.com/eaglevisiondigital/theboss/blob/196ecd92ce57acc1cb2388f95dca3337bcb1ae28/docs/ROUND_12_BUILD_RECORD.md).

The unchanged no-argument `bash supabase/tests/run-local.sh` ran on a read-only
Git archive with synthetic bootstrap, a fresh private Unix-socket cluster,
unprivileged PostgreSQL and disabled networking. The CI-pinned image was
PostgreSQL 17.11 at
`sha256:d74eeac9a635390a49bc21bd49fccd973de707e2a53a76ac49b552b8712ec46f`.
The Docker command returned exit 3. All 139 migrations applied. These are
the `passed_assertions` values emitted by PostgreSQL in the eight completed
SQL files.

| File | Reported passes |
| --- | ---: |
| `phase2a_authorization.sql` | 3,482 |
| `phase2a_live_verification.sql` | 3,393 |
| `phase2b_live_verification.sql` | 3,438 |
| `phase2b_operations.sql` | 1,943 |
| `phase3a_acceptance.sql` | 208 |
| `phase3a_family_hub.sql` | 12 |
| `phase3a_live_verification.sql` | 300 |
| `phase3a_recurrence.sql` | 106 |
| **Total before the stop** | **12,882** |

```text
Testing phase3a_recurrence.sql
 passed_assertions
-------------------
               106
(1 row)

Testing phase3a_security.sql
psql:/workspace/supabase/tests/phase3a_security.sql:29: ERROR:  FAIL unexpected public projector
```

The exact cause remains the calendar-only inventory predicate encountering
`boss_calendar_public.engage_widget_public(uuid)`. The default selection on
this source expands to 175 SQL files. The ninth file stopped before reporting
a count. The later 166 files and subsequent checks are **NOT RUN, BY DAVID
DECISION PENDING** under the projector package. The full assertion denominator
remains unestablished. [Standing projector package](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md)

## Foreign-key index finding closed

The preparation records independently reported the same 11 missing foreign-key
indexes after they passed the earlier projector inventory check. A separate
read-only synthetic catalog probe against the exact R12-1 base repeated the
preserved predicate for valid, nonpartial, nonexpression indexes covering every
foreign-key column as leading keys. The probe returned the following 11
missing constraints and their referencing columns, matching the preparation
records.

| Private relation | Missing constraint coverage | Column |
| --- | --- | --- |
| `engage_calendar_subscriptions` | `engage_calendar_subscriptions_person_id_fkey` | `person_id` |
| `engage_check_outcomes` | `engage_check_outcomes_person_id_fkey` | `person_id` |
| `engage_check_outcomes` | `engage_check_outcomes_recorded_by_fkey` | `recorded_by` |
| `engage_poll_votes` | `engage_poll_votes_person_id_fkey` | `person_id` |
| `engage_polls` | `engage_polls_author_id_fkey` | `author_id` |
| `engage_push_deliveries` | `engage_push_deliveries_notification_id_fkey` | `notification_id` |
| `engage_push_subscriptions` | `engage_push_subscriptions_person_id_fkey` | `person_id` |
| `engage_widgets` | `engage_widgets_published_by_fkey` | `published_by` |
| `fundraising_card_payout_approvals` | `fundraising_card_payout_approvals_approved_by_fkey` | `approved_by` |
| `fundraising_card_payout_approvals` | `fundraising_card_payout_approvals_team_id_fkey` | `team_id` |
| `fundraising_card_terms` | `fundraising_card_terms_recorded_by_fkey` | `recorded_by` |

The independent migration adds only the 11 matching nonunique B-tree indexes.
The same scratch catalog probe ran against the tested R12-3 source after the
migration. The Docker command returned exit 0. It reported the same projector,
one successful catalog-shape assertion and zero rows from the missing-index
query. [Index migration](https://github.com/eaglevisiondigital/theboss/blob/133104fe5bad1393566214b5854ad17b09ecf706/supabase/migrations/20261130032100_round12_foreign_key_indexes.sql)

```text
Testing phase3a_projector_index_catalog.sql
psql:/workspace/supabase/tests/phase3a_projector_index_catalog.sql:16: NOTICE:  unexpected_projectors: {boss_calendar_public.engage_widget_public(uuid)}
 passed_assertions
-------------------
                 1
(1 row)

 relation | constraint_name | column_name
----------+-----------------+-------------
(0 rows)

Focused SQL test passed: phase3a_projector_index_catalog.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

To confirm the stop was resolved at the preserved check, separate disposable
archives of the tested R12-3 source overlaid the already-published approval
preparation's exact `phase3a_security.sql` or the withdrawal preparation's
exact local migration. Each ran `bash supabase/tests/run-local.sh --test
phase3a_security.sql`. The Docker commands returned exit 0. These focused
overlay runs verify the independent indexes under the two prepared outcomes.

```text
Testing phase3a_security.sql
 passed_assertions
-------------------
                74
(1 row)

Focused SQL test passed: phase3a_security.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

```text
Testing phase3a_security.sql
 passed_assertions
-------------------
                45
(1 row)

Focused SQL test passed: phase3a_security.sql. Full run without --test remains required.
Ephemeral PostgreSQL cluster removed.
```

## Preparations verified and carried

GitHub advertised both preparation refs at the following exact heads. The
Round 11 owning evidence applies to these exact branches. Compared with their
shared base at `773f621ddaf2454183cb405266134b39d31ef238`, the R12-1 SQL-tree
changes add an opt-in selector and nested preview fixture checks. Default SQL
selection, migrations and the projector assertion at the shared base stayed
equivalent for the carried runs. Both preparation heads remain outside the
candidate ancestry. The Round 12 overlay checks above have separate inputs and
scope from the original preparation runs.

| Preparation | Verified head and change set | Original execution |
| --- | --- | --- |
| Approval lands | `build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10`. Exact two-signature inventory, exact role grants, definer and invoker modes, search paths, source RLS and synthetic projection-contract tests. [Owning record](https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md) | Focused projection contract 40/40, exit 0. Full run stopped at `phase3a_security.sql:81` on the 11 missing indexes after 138 migrations and 12,882 reported passes. |
| Approval denied or absent | `build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383`. Withdraw the Engage helper and RPC, return the public embed's unavailable response, remove publication from the widget UI and preserve revocation and the calendar projection. [Owning record](https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md) | Four withdrawal checks completed inside the full run. It stopped at `phase3a_security.sql:29` on the 11 missing indexes after 139 migrations and 12,886 reported passes. Fresh branch-specific app verification included 753 passing tests and the unavailable-route check. |

## Historical 754-assertion DB replay

**NOT RUN.** Suite selection remains the exact source gap. The original
assertion selection or equivalent manifest, runnable invocation and synthetic
fixture set remain absent from the retrievable inputs. No historical mismatch
was measured or classified. The R11-3 audit includes its exact additional
GitHub artifact and commit lookup results. [R11-3 source audit](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md#historical-754-assertion-database-replay)

| Round 12 source search | Result |
| --- | --- |
| Owning [R11-3](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_SQL_REPLAY.md#historical-754-assertion-database-replay), [R10-3](https://github.com/eaglevisiondigital/theboss/blob/2ebe721ce997678967b9f053d1683cde578ab836/docs/ROUND_10_SQL_REPLAY.md#historical-754-assertion-database-replay) and [R9-3](https://github.com/eaglevisiondigital/theboss/blob/5b674a5641f5a7769f57abeb8cd025c231702f4e/docs/ROUND_9_SQL_REPLAY.md#historical-db-replay) replay records | Each preserves the missing suite selection, runner and fixtures. None names a recoverable original artifact. |
| Earlier [R8-5](https://github.com/eaglevisiondigital/theboss/blob/dd2fa18e5ba3442b7f6ab0a182076d6000b813fe/docs/ROUND_8_HISTORICAL_GAPS.md), [R7-2](https://github.com/eaglevisiondigital/theboss/blob/9cb58b67d548f07d91931e0a798dba1dbd59ce9b/docs/ROUND_7_DB_REPLAY.md#source-audit) and [R6-4](https://github.com/eaglevisiondigital/theboss/blob/aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db/docs/ROUND_6_CUMULATIVE_GATE.md#r5-1-reported-replay-mismatch) source trail | The original manifest and named results are absent. The adjacent 753 value belongs to application tests. Current SQL output and the 143/35 targeted counts have separate recorded selections. |
| GitHub advertised heads, tags, and pull-request head and merge refs | No BOSS Round 3 ref carrying the historical selection was advertised. |
| GitHub commits search for `"754" "replay"`, issues search for `"6a64675e" OR "754 assertions" OR "754-assertion"`, and PR-triggered workflows for `6a64675e` | Each returned an empty result list. |
| Candidate `docs` and `supabase` trees and local attachment inventory | Searches for 754 in replay and assertion context, the Round 3 head, and fixture/replay/manifest filenames found carry records and current harnesses. The attached bundle gives the target count. It does not provide historical test identities, invocation or synthetic fixtures. |

The engineer owns execution after sourcing the exact manifest, runnable
invocation and synthetic fixtures or assertion-level evidence sufficient to
establish those inputs. The baseline remains 754.

## Decision packages

The existing projector package provides an individually sourced inventory of
all four functions, their purpose, SQL access and payload, checkable security
coverage and consequences under both outcomes. It marks hosted exposure as
**UNVERIFIED EXPOSURE** and gives the checks that establish it. It meets the
required form and is carried from `build/r11-3` at
`5ee569af619997aaca9d3a44ca4fa76d3e245595`. Its exact ask follows. [Standing
projector package](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md)

> Approve the calendar schedule and Engage widget signatures and their two RPC wrappers as the exact public projection inventory at the coverage specified below, including anonymous publication of the listed registration discovery fields, so `build/r11-3-approval-lands` can apply the exact inventory and coverage assertions, or withhold approval and use `build/r11-3-approval-denied-or-absent` to withdraw the Engage helper and RPC, disable all three website embed kinds, and retain the existing calendar schedule projection.

R11-6 issued the signatures and wrappers within its projector ask. The
separate Round 12 widget entry states the widget part in a decidable form and
maps it to the same outcome branches. Its exact ask follows. [Issued R11-6 David
record](https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_DAVID_INPUT.md#projector-approval) · [Round 12 widget package](ROUND_12_WIDGET_SIGNATURES_DECISION.md)

> Approve the Engage widget helper and RPC wrapper alongside the calendar schedule helper and RPC wrapper, with the payload limits and anonymous registration discovery fields specified in the Round 11 projector package, or withhold approval to withdraw the Engage helper and RPC wrapper and disable the schedule, standings and registration website embeds while retaining the calendar schedule projection.

| Pending item | Disposition |
| --- | --- |
| Projector inventory and post-decision candidate replay | **NOT RUN, BY DAVID DECISION PENDING**, under the standing projector package. |
| Engage widget signatures and RPC wrappers | **NOT RUN, BY DAVID DECISION PENDING**, under the Round 12 widget package. |
