## J132 | P0.4

Built from main 2d0c95e. [January audit and Phase 0 plan](https://github.com/eaglevisiondigital/theboss/blob/cdf058042de5bc2500fdca259935a059cfaedcab/BOSS-ECOSYSTEM-AUDIT-REPORT.md). BOSS is not live and processes no funds. Project cfgezlchrknnmpluipjj only.

### What changed

A private TEST journal records a settlement and up to one open chargeback per synthetic sale and organization. Merchant and bank labels are limited to two fixture accounts. The write checks the original sale, merchant, amount and dates. Exact retries reuse an entry. There is no public API or payment, wallet, payout or provider write.

### Hosted proof

Installed supabase/preview/j132.sql as j132_synthetic_preview outside the deployment chain. Ran supabase/tests/preview/j132.sql in BEGIN and ROLLBACK. Objects remain installed. The proof keeps no fixture rows.

| Account | Transaction | Settlement | Open chargeback |
| --- | --- | --- | --- |
| TEST-merchant-district | TEST-T1 | $125.00 on January 1, 2027 | $25.00 due January 12, 2027 |
| TEST-merchant-other | TEST-T1 | $99.00 on January 1, 2027 | None |

The SQL rejected a mismatched merchant, missing sale, excessive amount and changed replay. Duplicate receipt checks and scoped read-back passed. SQL runs with operator access. App roles receive no new grants.

### Local review and regression

From apps/platform, run `npm run preview:back-office -- --settlement-proof` on loopback and use the local org-admin account at /?page=settlement. The existing tables render the projection from the same rollback proof in disposable PostgreSQL. The ordinary preview stays empty. No browser-supplied account selects records.

Typecheck, lint and TEST-configured Next build passed. 62/62 tests passed across tests/back-office*.test.ts, board-payout.test.ts and portal-review.test.ts. Includes rendered merchant, date, amount, exclusion of foreign and unmatched rows, school admin and minor denial, and the unchanged empty state.

### Limits

No signed hosted dashboard run. The fixture loader is local only. No real boarding, bank verification, settlement confirmation, dispute resolution, payout or agreement evidence. The recording model covers a single open dispute per sale. No provider is selected. Leave P0.4 closed and do not merge.
