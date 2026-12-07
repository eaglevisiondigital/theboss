# Engage team coordination verification

The team space is available from **Teams** for users with an eligible team scope
and an active Communications module. Schedule and check-in records stay in
Calendar and Attendance. The team space adds the capacity, poll, photo, file,
outdoor forecast, subscription and push controls.

## Synthetic preview walkthrough

Use an isolated preview backend with the team coordination migration and the
Calendar, RSVP, attendance, check-in and Communications features enabled.
Provision a synthetic organizer and at least two independently signed-in eligible
participants. Use a second team or an unrelated synthetic account for access checks.

| Feature | Actions and expected record |
| --- | --- |
| RSVP, waitlist and attendance | From the team calendar, create a scheduled team event with required RSVP. Open the event card in the team space and set capacity to one. Sign in as the first participant and RSVP Attending. Repeat as the second participant. The second response reads Waitlisted. Decline as the first participant and refresh as the second. The second reads Attending. Check them in from Team attendance and confirm the independent check-in record. |
| Schedule push | Enable schedule push from the first participant's browser. From the organizer account, move the event start and end times and save. Capture the device notification and the participant's schedule push record. Repeat by changing the event status to Canceled. An accepted push provider record and a device notification are different observations. |
| Poll | Post a two-option poll in the team space. Vote as a participant and check the tally. Change their vote and verify the total remains one. Close the poll as organizer and verify further votes are rejected. |
| Photos and files | Post a synthetic PNG and a TXT file as organizer. Verify the image is in Team photos and the TXT is in Shared files for both participants. Open the two assets. Retry both URLs as an unrelated account and verify access is denied. |
| Outdoor weather | On a future event within seven days, set US venue coordinates. Verify the event card shows the condition and temperature for its start time. In the same team, leave an indoor event unconfigured and check that it has no forecast row. |
| Team subscription | Create a private calendar URL from a participant's team space and add it to an independent calendar app using subscribe by URL. Verify the event appears under its team calendar. Reschedule the event and refresh the subscription. Verify its time changes under the same identity. Cancel the event and refresh. Revoke the BOSS subscription, then check its previous feed URL returns 404. |

For a preview with browser push, configure the isolated deployment with
`BOSS_ENGAGE_VAPID_PUBLIC_KEY`, `BOSS_ENGAGE_VAPID_PRIVATE_KEY` and
`BOSS_ENGAGE_PUSH_SUPABASE_KEY`. The application attempts pending delivery
after successful Calendar and Notification mutations. A job on the same preview
can also POST to `/api/engage-push` using the preview's
`BOSS_ENGAGE_PUSH_WORKER_TOKEN` as its bearer token for retries. Store history
under the participant account and treat provider acceptance and device display
as independent checks. Outdoor weather fetches the US National Weather Service
hourly forecast for the event's venue.

## Local evidence

The disposable PostgreSQL fixture `supabase/tests/phase4b_engage_parity.sql`
exercises signed operations for event creation, RSVP capacity, waitlist promotion,
check-in, poll voting, team storage authorization, schedule push delivery records
and calendar token access. The fixture rolls back. The push worker completion in
this fixture uses a synthetic accepted result.

The five application regressions in `apps/platform/tests/engage-parity.test.ts`
cover feed identity and cancellation, all-day feed dates, forecast period
selection, push endpoint validation, waitlist status and file paths.

Hosted walkthrough outcomes and fidelity comparison are recorded against the
deployment and approved visual reference when available. BOSS is not live and is
not processing funds.
