# Boss Bucks Discounts account acceptance

Run the [standalone review](README.md) with sample data. These checks describe the draft. Local results, CI and authenticated hosted TEST acceptance have separate evidence requirements.

| # | Condition | How to check |
| --- | --- | --- |
| 1 | The same active account exists before, during and after a trial. | Compare all three ID sets, creation dates and counts in the account proof. Review the signed-in HTTP test and PostgreSQL reopen test. |
| 2 | Each signup records the referral city. | Add a campaign for a new city from the administrator dashboard. Check that the existing process serves its link. The city and home ZIP can differ. |
| 3 | Only a campaign chooses a 30, 60 or 90 day term. | Compare all three pages in the browser walk. Submit an extra term or a different campaign on the signed-in form and expect rejection. Change a campaign in the lifecycle test and recheck its old signup. |
| 4 | Cancellation is visible and stops access immediately. | Check signup and active account copy. Cancel Dallas and sign back in. Its ordinary account still works and both alert preferences are off. |
| 5 | One matching TEST donation activates premium. | Verify that 2,499 cents leaves codes locked, 2,500 unlocks them, a wrong recipient fails and a replay cannot extend benefits. Compare the account UUID with the donation and chosen team. |
| 6 | Premium lasts one full UTC calendar year from the first qualifying donation. | Compare the signup and activation timestamps. Confirm access just before the donation anniversary and expiry at that instant, including February 29. |
| 7 | The chosen recipient remains on home. | Start a new session at the root after both cancellation and premium activation. Read the home heading without a campaign URL. |
| 8 | The form collects only approved data. | Check the exact field list, required validation, optional address explanation, independent default-off switches and server allowlist in the browser and HTTP tests. |
| 9 | Consent controls each channel and only nearby offers trigger delivery. | Check the distance boundary, exact address, ZIP fallback, disabled users, replay and opt-outs in the alert tests. Verify the per-channel TEST inbox and consent history. |
| 10 | Both simultaneous member journeys are exercised. | Run the browser walkthrough and inspect the account proof. Verify both city terms, cancellation, gift, identity stability, dates, chosen names and one nearby alert versus none outside. Repeat on verified TEST before claiming hosted acceptance. |

## Matching campaign dates and signup copy

Use the same [UTC schedule](trial-schedule.fixture.json) in the database checks and the local signup walk. From `apps/platform`, use a fresh private code directory and an unused loopback port. The following commands use two terminals with the same directory and port.

```sh
# First terminal. Keep the printed directory private.
export PORTAL_KEYS_DIR="$(mktemp -d)" PORT=3277
echo "$PORTAL_KEYS_DIR"
npm run preview:back-office -- --trial-proof
```

```sh
# Second terminal. Supply the directory printed above and the path to Chromium.
export PORTAL_KEYS_DIR="/path/from/first/terminal" PORT=3277
export BOSS_TEST_BROWSER_EXECUTABLE="/path/to/chromium"
export EXPECTED_PORTAL_REVISION="$(git rev-parse HEAD)"
export BOSS_TEST_OUTPUT="$(mktemp -d)"
node scripts/back-office/trial-walk.mjs --trial-proof
```

The flag selects a disposable in-memory database and fixes the trial clock for this local proof only. The browser permits only login, signup and campaign creation. It uses fresh contexts for return visits. Check the registry for one row per account and compare each signed-in home with the campaign and chosen recipient. The user has no control for the term. The 60-day campaign is created during the walk.

| City | Campaign days | Start in UTC | Exclusive end in UTC | Supporting |
| --- | ---: | --- | --- | --- |
| Austin | 30 | 2026-12-28 16:30 | 2027-01-27 16:30 | Owls Basketball |
| Round Rock | 60 | 2026-12-28 16:30 | 2027-02-26 16:30 | Hawks Soccer |
| Dallas | 90 | 2026-12-28 16:30 | 2027-03-28 16:30 | Lake District |

The [lifecycle tests](../../tests/trial-lifecycle.test.ts) verify the final active millisecond and exact expiry. The [signed-in test](../../tests/back-office-portal.test.ts) verifies that the original qualifying gift deadline of December 28, 2027 remains visible alongside the separate premium end after a later qualifying TEST event. Ordinary previews use server time.

## One-year premium proof

Run `node --import tsx scripts/back-office/verify-accounts.ts local` from `apps/platform` and inspect `proof.premiumWindow`. The example signs up on December 28, 2026, then records a single $25 TEST donation to Owls Basketball on December 29 at 09:00 UTC. The account is still premium at the original signup anniversary. Its premium code is visible at 08:59:59.999 UTC on December 29, 2027. Access ends at 09:00:00.000 UTC that day.

The trigger in [lifecycle.sql](../../src/lib/trials/lifecycle.sql) sets `trial_premium_at` on the same person only for a qualifying gift to their chosen recipient. The signup-based `trial_benefit_end` remains the deadline for initial qualification. [premium.sql](../../src/lib/trials/premium.sql) adds one calendar year to the gift timestamp in UTC and stores `trial_premium_end`. [lifecycle.ts](../../src/lib/trials/lifecycle.ts) checks the boundary on reads and during expiry processing. See the [lifecycle tests](../../tests/trial-lifecycle.test.ts) for late activation, replays, leap days and the cutoff.

## Hosted verification

The data-only test runner uses `node --import tsx scripts/back-office/verify-accounts.ts test`. It accepts only the designated Platform Synthetic session pooler via `BOSS_PLATFORM_STAGING_DB_URL`. It checks the starting state, applies the draft SQL files inside a bounded transaction with synthetic fixtures and unconditionally rolls back. It compares counts afterward. It must run against the original baseline without a previous trial patch. It does not use the local Auth bootstrap on TEST. Keep all output private.

A successful database rollback run alone cannot verify the UI. The protected hosting build, sign-in and browser walkthrough need separate verification. The standalone PR browser runner enforces the exact review origin and served SHA. A website preview or an unrelated platform build is insufficient.
