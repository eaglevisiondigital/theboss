# Bossplus preview designation and execution

BOSS is not live and is not processing funds.

**MADE, OWNER-ONLY.** David designated the separate bossplus preview on November 29, 2026 at 8:44 p.m. CST. This record updates the Round 13 decision and execution record, carried by reference from `build/r13-4` at `7079c8fa67f1631cb5ed85b84252da9b37813e90`. [Round 13 bossplus package][prior]

The exact separate design target is `boss-round10-bossplus-preview.netlify.app`. The designated configuration uses Netlify Private project visibility or Team login protection over all deploys, with David as sole visitor. The app adds an exact-host HTTP Basic owner gate with an independently configured bossplus server-only token. The nested `apps/platform` build embeds the matching GitHub SHA and Netlify deploy ID, which the owner reads at `GET /preview-build` with `Cache-Control: no-store`. The build uses a dedicated empty Bossplus Synthetic Supabase project and its separately pinned ref, with zero Auth users and business rows required for the six GET checks. The access gate, empty fixture definition, deployment recording and one-pass run packs are itemized in the [engineer preparation record](CLOSURE_4_HOSTED_EXECUTION.md#engineer-preparation).

The independent, existing `bossplus` pointer continues serving `2956a394c6025009560ce969d75fea8e5d5f4f03` at deploy `6ac65a86ff66630008c4f254` until David gives separate instructions. Netlify metadata freshly verified that source and deploy ID. The designated owner-only preview has its own host, deploy, visitor access, app token and backend. [Existing deploy][existing]

**NOT EXECUTED in the closure round.** Netlify Get Projects for the exact target returned `[]`. Supabase List Projects supplied no Bossplus Synthetic project. A successful one-pass run proves the independent perimeter and app gate, exact served source, public Account page and five exact anonymous sign-in redirects. The verification pack uses GET requests. [Read-only inventory and execution evidence](CLOSURE_4_HOSTED_EXECUTION.md#current-surface-record)

| Set | Executed / total | Remaining | Closing record |
| --- | --- | --- | --- |
| Current perimeter, app gate and exact served build | 0/4 | 4 | [C13](CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record) |
| Current anonymous Account and Discounts routes | 0/6 | 6 | [C15](CLOSURE_4_HOSTED_EXECUTION.md#per-row-closing-record) |
| Historical route manifest and original home redirect | NOT RUN | Denominator unestablished | [C4](CLOSURE_4_HOSTED_EXECUTION.md#historical-case-record) |

[prior]: https://github.com/eaglevisiondigital/theboss/blob/7079c8fa67f1631cb5ed85b84252da9b37813e90/docs/ROUND_13_BOSSPLUS_PREVIEW_DESIGNATION.md
[existing]: https://app.netlify.com/projects/bossplus/deploys/6ac65a86ff66630008c4f254
