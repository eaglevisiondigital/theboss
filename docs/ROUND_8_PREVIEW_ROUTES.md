# Round 8 preview routes

BOSS is not live and is not processing funds.

## Source and reproduced defect

The Round 7 [preview guards](ROUND_7_PREVIEW_GUARDS.md) on
`build/r7-3-preview-guards` at `cacd4f3b253e545f9d27caf8721d9a2e84932108`
and [cumulative gate](ROUND_7_CUMULATIVE_GATE.md) on
`build/r7-5-cumulative-candidate` at `0c2d8239b2adb08aa504768c7ea908452482b663`
have no six-route manifest, invocation or HTTP status for the reported home
redirect. The historical six-route replay remains **NOT RUN** at route
selection. It requires the original route manifest and expected outcomes.
Attribution of the home redirect additionally requires the original response
trace and identity or configuration of the listener that emitted it.

A fresh anonymous `GET /boss-bucks-account` with redirects disabled on
`build/r8-1` at `39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` returned
`HTTP/1.1 404 Not Found` with no `Location` header. The candidate route tree
had no page at this path, the application proxy matcher covers only `/app`
and `/login`, and the candidate's Next and Netlify configs define no rewrite
or redirect for the path. The reproduced local cause was a **missing page**.
The separate website tree already had its own page at `e716247`, inherited
by `2956a394`. It is outside this candidate's ancestry.

Fix `a2e54dfc13abae59ec38a04e5de96edfdbeafbe0` adds the public Account
entry page in the platform. Its account link opens the existing protected
membership view, preserving its sign-in flow and authorization controls.

## Closing loopback smoke checks

I selected the missing public route and the platform's five existing
Discounts tab endpoints for a fresh anonymous six-route set.
I built the fix revision and ran `npm run start -- --hostname 127.0.0.1 --port 3183`
from `apps/platform` with the workflow's format-only fixture and
`BOSS_PLATFORM_ORIGIN=http://localhost:3183`. Each request used a clean
session, HTTP GET and manual redirect handling. The harness asserted the
public response's status, heading and account link. For each protected
endpoint it asserted HTTP 307, same-origin `/login` and an exact decoded
`next` value. Signed account content was outside this anonymous run.

| Route | Actual closing output |
| --- | --- |
| `/boss-bucks-account` | PASS, HTTP 200, Location absent, Account heading and account link rendered |
| `/app/boss-bucks/discounts` | PASS, HTTP 307 Location `/login?next=%2Fapp%2Fboss-bucks%2Fdiscounts` |
| `/app/boss-bucks/deals` | PASS, HTTP 307 Location `/login?next=%2Fapp%2Fboss-bucks%2Fdeals` |
| `/app/boss-bucks/discounts/near-me` | PASS, HTTP 307 Location `/login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%2Fnear-me` |
| `/app/boss-bucks/discounts?surface=favorites` | PASS, HTTP 307 Location `/login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Dfavorites` |
| `/app/boss-bucks/discounts?surface=account` | PASS, HTTP 307 Location `/login?next=%2Fapp%2Fboss-bucks%2Fdiscounts%3Fsurface%3Daccount` |

Closing output: `PASS 6/6 fresh anonymous loopback route checks`.

## Branch-only build verification

`npm run validate` exited 0 at the fix revision. The rerun supersedes
R8-1's [build record](ROUND_8_BUILD_RECORD.md) at
`39465f23f02bcba1fa65e5b54fa6a3930fbd8a30` for `build/r8-3` only.
Lint emitted no findings. Closing output follows.

```text
✓ Types generated successfully
> eslint . --max-warnings=0
ℹ tests 753
ℹ pass 753
ℹ fail 0
ℹ skipped 0
✓ Compiled successfully in 7.9s
✓ Generating static pages using 4 workers (17/17) in 296ms
├ ○ /boss-bucks-account
```
