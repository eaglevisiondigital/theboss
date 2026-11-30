# Platform preview designation and execution

BOSS is not live and is not processing funds.

**MADE, OWNER-ONLY.** David designated the platform preview on November 29, 2026 at 8:44 p.m. CST. This record updates the Round 13 decision and execution record, carried by reference from `build/r13-4` at `7079c8fa67f1631cb5ed85b84252da9b37813e90`. [Round 13 platform package][prior]

The exact design target is `boss-round10-platform-preview.netlify.app`. The designated configuration uses Netlify Private project visibility or Team login protection over all deploys, with David as sole visitor. The app adds an exact-host HTTP Basic owner gate with a platform-specific server-only token. The isolated Platform Synthetic Supabase project supplies only synthetic people and fixtures. Its issuer `https://<platform-synthetic-ref>.supabase.co/auth/v1` must match the deploy's pinned ref, and the Supabase SDK verifies the session identity against that issuer. [Prior design and access record][prior]

The nested `apps/platform` build verifies the clean candidate SHA and embeds Netlify's commit and deployment IDs. An owner-only, `Cache-Control: no-store` response from `GET /preview-build` is compared to the exact GitHub SHA and ready Netlify deploy record. A successful one-pass run proves the independent perimeter and app gate, exact served source, six anonymous Account and Discounts routes and two signed synthetic isolation cases. The access gate, fixture and verifier, deployment recording and one-pass run packs are itemized in the [engineer preparation record](CLOSURE_4_HOSTED_EXECUTION.md#engineer-preparation).

**NOT EXECUTED in the closure round.** Netlify Get Projects for the exact target returned `[]`. Supabase List Projects supplied no Platform Synthetic project. The [read-only inventory and itemized execution record](CLOSURE_4_HOSTED_EXECUTION.md#current-surface-record) give the current results.

| Set | Executed / total | Remaining | Closing record |
| --- | --- | --- | --- |
| Current perimeter, app gate and exact served build | 0/4 | 4 | [C12](CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record) |
| Current anonymous Account and Discounts routes | 0/6 | 6 | [C14](CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record) |
| Current signed synthetic platform cases | 0/2 | 2 | [C16](CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record) |
| Historical guards | 0/4 | 4 | [C3](CLOSURE_4_HOSTED_EXECUTION.md#historical-case-record) |
| Historical signed hosted assertions | 0/9 | 9 | [C5](CLOSURE_4_HOSTED_EXECUTION.md#historical-case-record) |

[prior]: https://github.com/eaglevisiondigital/theboss/blob/7079c8fa67f1631cb5ed85b84252da9b37813e90/docs/ROUND_13_PLATFORM_PREVIEW_DESIGNATION.md
