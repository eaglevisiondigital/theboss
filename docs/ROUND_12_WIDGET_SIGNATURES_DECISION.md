# Round 12 Engage widget signatures and RPC wrappers decision

BOSS is not live and is not processing funds.

**Decision requested from David**

Approve the Engage widget helper and RPC wrapper alongside the calendar schedule helper and RPC wrapper, with the payload limits and anonymous registration discovery fields specified in the Round 11 projector package, or withhold approval to withdraw the Engage helper and RPC wrapper and disable the schedule, standings and registration website embeds while retaining the calendar schedule projection.

Round 11 issued one combined ask covering the projector inventory and these
signatures and wrappers. This Round 12 entry records the widget part of that
same proposed inventory and the same two implementation outcomes for the
separate decision-list item. The existing package supplies the field inventory,
SQL grants, source RLS and verification requirements. Hosted Data API exposure
remains unverified pending an owner-only synthetic preview. [Round 11 projector
package on `build/r11-3` at `5ee569af619997aaca9d3a44ca4fa76d3e245595`](https://github.com/eaglevisiondigital/theboss/blob/5ee569af619997aaca9d3a44ca4fa76d3e245595/docs/ROUND_11_PROJECTOR_DECISION.md) · [Round 11 issued David record](https://github.com/eaglevisiondigital/theboss/blob/ebd6ae41512972e51f7f6fc175786a36e4e314f5/docs/ROUND_11_DAVID_INPUT.md#projector-approval)

| Outcome | Prepared change and evidence |
| --- | --- |
| Approval lands | Keep `boss_calendar_public.engage_widget_public(uuid)` and `public.boss_engage_widget_public(uuid)` with `boss_calendar_public.read_schedule(jsonb)` and `public.boss_calendar_public_read(jsonb)`. Enforce the exact inventory plus role, payload, tenant provenance and publication checks before accepting expanded coverage. [`build/r11-3-approval-lands` at `042308b9b98a87955ce5cac63c171dee57c87c10`](https://github.com/eaglevisiondigital/theboss/blob/042308b9b98a87955ce5cac63c171dee57c87c10/docs/ROUND_11_PROJECTOR_APPROVAL_PREPARATION.md) |
| Approval denied or absent | Withdraw the Engage helper and wrapper and make the three website embeds unavailable. Retain the original calendar pair and the restricted widget revocation path. [`build/r11-3-approval-denied-or-absent` at `05c297aef5693a8cc41da894711adc50753de383`](https://github.com/eaglevisiondigital/theboss/blob/05c297aef5693a8cc41da894711adc50753de383/docs/ROUND_11_PROJECTOR_WITHDRAWAL_PREPARATION.md) |

Implementation and post-decision execution are **NOT RUN, BY DAVID DECISION PENDING** under this package. Both branches remain preparations awaiting David's ruling outside the Round 12 candidate.
