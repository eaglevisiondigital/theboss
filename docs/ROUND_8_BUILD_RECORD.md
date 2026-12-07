# Round 8 consolidated build record

BOSS is not live and is not processing funds.

The checks ran on `0c2d8239b2adb08aa504768c7ea908452482b663`. The branch started at the Round 6 consolidation head and fast-forwarded to Round 7's cumulative head. All seven refs below were verified using GitHub's advertised refs before integration. Each was verified as an ancestor of the tested head. The application, SQL, migration and GitHub workflow trees are identical to the Round 6 base. The fast-forward needed no conflict resolution, and both held historical commits (R3-5 `4b26194` and R3-8 `60095ba`) remain excluded.

| Source | GitHub branch | Integrated head |
| --- | --- | --- |
| R6-4 | `build/r6-4-cumulative-candidate` | `aa1e4d940d2a17ba94faf3c1e0cbb24623ca54db` |
| R7-1 | `build/r7-1-app-test-reconciliation` | `ab34a79f5f1773df0896d352b3be0f26ade8af84` |
| R7-2 | `build/r7-2-db-replay` | `9cb58b67d548f07d91931e0a798dba1dbd59ce9b` |
| R7-3 | `build/r7-3-preview-guards` | `cacd4f3b253e545f9d27caf8721d9a2e84932108` |
| R7-4 | `build/r7-4-signed-hosted` | `ccee2149a5fbf689a0d8a99aa7a0c93c2bc36bde` |
| R7-5 | `build/r7-5-cumulative-candidate` | `0c2d8239b2adb08aa504768c7ea908452482b663` |
| R7-6 | `build/r7-6-david-input` | `2d4d019ab70d2d7f7b757debf678483087ad3e5e` |

## Executed application checks

Working directory `apps/platform`, Node `v24.22.3`, npm `11.19.1`, locked dependencies installed with `npm ci --ignore-scripts --no-audit --no-fund` using a workspace cache. Ran typecheck, lint and build in order with telemetry disabled and a loopback app origin. The initial build command stopped at environment preflight with `Platform configuration is invalid: NEXT_PUBLIC_SUPABASE_URL must identify the canonical Boss project.` The compilation ran once following correction to the repository CI's explicitly format-only URL and publishable key. The CI value is a nonworking fixture key. No deployment or hosted test was part of these checks.

1. `npm run typecheck` exited 0.

   ```text
   > next typegen && tsc --noEmit

   Generating route types...
   ✓ Types generated successfully
   ```

2. `npm run lint` exited 0 with no findings.

   ```text
   > @boss/platform@0.1.0 lint
   > eslint . --max-warnings=0
   ```

3. `npm run build` exited 0 with the CI format-only fixture.

   ```text
   Platform public and server environment validation passed.
   ▲ Next.js 16.3.7 (Turbopack)
   ✓ Running next.config.ts took 23ms

     Creating an optimized production build ...
   ✓ Compiled successfully in 6.6s
     Running TypeScript ...
     Finished TypeScript in 10.7s ...
     Collecting page data using 4 workers ...
   ✓ Generating static pages using 4 workers (16/16) in 364ms
     Finalizing page optimization ...
   ```

   The route list concluded with these lines.

   ```text
   └ ƒ /widgets/engage/[widgetId]

   ƒ Proxy (Middleware)

   ○  (Static)   prerendered as static content
   ƒ  (Dynamic)  server-rendered on demand
   ```

## Round 7 attribution finding

The reported R7-1 versus R7-2 conflict over a 47/47 build is unsupported by both handoffs' committed records. R7-1 reports a fresh application test run of 753 passed, 0 failed and 0 skipped against the Round 6 base. R7-2 reports a broader SQL replay stopping at the public projector inventory, successful targeted runs of 143 and 35 assertions, and a historical replay that was unavailable at suite selection. It makes no application build claim. These are different checks with independent outcomes. The 47/47 attribution is discarded. The fresh consolidated result independently supports the successful typecheck, lint and build recorded by R7-5 at the tested head. This handoff executed no application or SQL test suite and claims no test count.

- [R7-1 application test reconciliation](ROUND_7_APP_TEST_RECONCILIATION.md)
- [R7-2 database replay](ROUND_7_DB_REPLAY.md)
- [R7-5 cumulative gate](ROUND_7_CUMULATIVE_GATE.md)
