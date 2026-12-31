# Individual missions trips and Money Board

This is a disposable TEST review on loopback. The supporter, coordinator and administrator all use the portal sign-in. The board routes and TEST fixture handler are enabled only by the local server flag. They have no hosted counterpart. There is no submission to a payment provider, external notification, payout transfer or live checkout.

## Start a fresh review

Use the platform's Node 24 dependencies and a local PostgreSQL 17 installation as an unprivileged user on Linux. Run these commands in `apps/platform`.

```sh
# If necessary, set PG_BINDIR to the directory with postgres, pg_ctl and initdb.
export PG_BINDIR="$(pg_config --bindir)"
node --import tsx --test tests/board-*.test.ts
npm run test:money-board
npm run preview:money-board
```

The native tests and review server each initialize an independent temporary cluster on a private Unix socket with TCP disabled. They load the platform migrations with the local bootstrap roles, then add the draft account SQL and private TEST review tables. No database URL or hosted credential is used. Restarting this mode discards the data. The normal back-office preview and its stored accounts remain separate from this temporary review.

Sign in at `http://127.0.0.1:3100` in separate browser profiles using the synthetic codes in `.next/back-office/accounts.json`. Use fictional data only. Open **Individual missions trips** from the coordinator and platform administrator dashboards. For an automated review with a local Chromium installation, run this in a second terminal while the server is running.

```sh
export BOSS_TEST_BROWSER_EXECUTABLE=/usr/bin/chromium
export EXPECTED_PORTAL_REVISION="$(git rev-parse HEAD)"
node scripts/back-office/board-walk.mjs
```

The browser walk checks the revision, restricts requests to the loopback origin and saves screenshots and checks.json under `.next/back-office-board-walk`. Override that folder with `BOSS_TEST_OUTPUT`. Keep the private codes and captures outside version control.

## Acceptance checklist

| Item | Exercise | Expected local result |
| --- | --- | --- |
| 1. Verified claim | Prepare checkout as trial-one. Use the platform administrator's TEST outcomes. Read the board as trial-two. | Selection leaves the tile available. A hold, preparation and authorization leave zero claims. Decline releases it. Only verified capture creates success evidence and permanent claims together. Duplicate capture cannot create another receipt. |
| 2. Campaign fees | As coordinator, enter a new agreement reference and both rates on each campaign. Review separately as platform-admin. | The sample 10% and 3.5% produce different results from 7.25% and 2.99% on equal receipts. There are no preset percentages. Supporters see no agreement fields. |
| 3. Checkout hold | Choose 8, 9 or 10 minutes. Reserve the same tile from competing carts. Prepare and authorize the winner. | PostgreSQL sets one deadline for the group and its tiles. Preparation and authorization preserve it. Only one reservation succeeds. To check natural expiry, leave an authorized checkout alone for eight minutes on an eight-minute board. Refresh both pages. The queue drops the intent, and another supporter can reserve the released tile. |
| 4. Individual trip | Create the trip as coordinator with a name, individual, destination, story, purpose, goal, end date and board settings. Accept the terms as platform-admin. Open the supporter link in a fresh browser. | The finished page shows the trip and its board. Lake District sponsors the designated purpose. Eligibility and agreement acceptance are checked on direct reads too. |
| 5. TEST payout | Calculate as coordinator, then approve and run the simulation as platform-admin. | A 100-dollar receipt at the first example rates produces 10 dollars for the platform, 3.50 for processing and 86.50 for the organization. Personal cash and variance are zero. A new receipt invalidates an approval. A used receipt cannot be run again. |

The TEST calculation applies the campaign agreement to each settled, reconciled receipt after confirmed corrections. It uses integer cents and basis points. Largest remainders receive any remaining cents. Ties favor the sponsor, then processing, then the platform. The platform administrator reviews a snapshot, and the run rebuilds it before recording the result. This is a review assumption for the individual trip. It does not change existing card commissions, team ledger balances or the live settlement policy.

The test files under `tests/board-*.test.ts` run in platform validation. The separate native tests in `scripts/back-office/board-flow.test.ts` use the item numbers above. Their hold checks compare exact database timestamps without sleeping. The browser walk uses a nine-minute campaign and two supporters, plus a coordinator and an administrator.
