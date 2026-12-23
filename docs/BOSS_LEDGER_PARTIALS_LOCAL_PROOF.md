# BOSS ledger finish report

December 23, 2026 · Local evidence only · Draft review

BOSS is not live and is not processing funds. Implementation `7af9462` builds directly on `codex/boss-ledger-local` at `cf4626b`, separate from PR #65. The item numbers refer to lines 81, 88 and 208 of the [Wave 1 inventory](BOSS_ECOSYSTEM_COMPLETION_WAVE_1.md). No deployment or merge was performed.

## W1-L81 · Private photos and media

**Proven locally.** An upload stays private while awaiting a scan. The [worker](../apps/platform/src/lib/privacy/object-scanner.ts) reads a separate stored copy, validates the bucket, path, size and format signature, computes the digest and signs a fresh challenge and verdict. Only the matching pending object can transition. An audited download rechecks access, a clean scan and the returned bytes. A blocked file, failed write or late result after withdrawal cannot release the file. Photo, profile and promotional consent are separate. Renewed consent does not restore withdrawn items or old leases.

The [synthetic copy](../apps/platform/src/lib/private-media/local-copy.ts) requires an assigned reviewer and exact source identity. PNG tests check that a mask blacks out the approved pixels, preserves the surrounding pixels, strips source text and leaves the original intact. Invalid regions and undecodable images fail closed. Logical removal closes access. Erasure affects only an in-memory copy after removal, review, the retention deadline and a new hold check. The copy records reviewer, action, item and time. SQL separately checks current authority, blocked and withdrawn objects, removal and audit history.

**Unproven or disabled.** No publication, hosted byte transfer, operational scanning service, approved redaction policy, video redaction or permanent erasure of stored originals. Removal cannot recall copies someone already downloaded.

## W1-L88 · Registration documents

**Proven locally.** A quarantined upload can be scanned independently, retried and completed by its authorized session. The [private SQL recorder](../supabase/migrations/20261223090000_registration_scan_result.sql) locks the document, checks its current intent and stored object metadata, and accepts an exact retry without rewriting a verdict. Blocked files cannot complete, enter review or obtain a lease. A replacement requires its own scan, completion and lease. It cannot inherit the previous uploader or completion time, even if a reviewer waives the requirement. No API or worker grant was added.

The [reminder queue](../apps/platform/src/lib/registration/document-jobs.ts) checks the date, current guardian capabilities, clinical approval when applicable and recipient consent. Concurrent retries produce one acceptance per recipient, channel and slot in the same queue. Local email and SMS adapters receive generic copy. Withdrawal suppresses the next delivery. Cleanup rechecks the deadline, review, legal holds and exact upload version before erasing only the [synthetic copy](../apps/platform/src/lib/registration/local-document.ts).

**Unproven or disabled.** No hosted worker or registration scanner, real email or SMS, scheduler, cross-process retry guarantee, operational clinical approval, retention schedule or Storage deletion. Database tests use synthetic metadata. Application tests use local bytes and simulated service calls. No deployed service connection was tested.

## W1-L208 · Money Board family allocations

**Proven locally.** The [in-memory ledger](../apps/platform/src/lib/fundraising-allocation/family-rehearsal.ts) keeps pending and confirmed proceeds, calculated family allocations and simulated journal entries separate. Synthetic inputs represent the verified household link, transaction eligibility and campaign agreement. Pending proceeds and unposted allocations contribute zero available value. Exact retries add no entries. A link cannot justify a second checkout. Stale snapshots, wrong scopes and unauthorized reversals fail. Two households remain isolated. The optional fan preview returns only the currency and net eligible proceeds admitted to this simulation.

In the [percentage example](../apps/platform/tests/family-estimates.test.ts), 10,001 eligible minor units at 37.5% yield a simulated credit of 3,750. A refund of 2,500 reduces the entitlement to 2,812. Reversals of 938 and 2,812 bring it to zero after a full refund.

**Unproven or disabled.** The [account contract](NEXT_3_MONEY_BOARD_BUILD_RECORD.md#current-account-contract) references Engage item 12 for the posting trigger, reversal authority and fan visibility. It does not provide their executable definitions. The examples use explicit synthetic choices. All three operations default to closed. No durable posting, Wallet issuance, public fan view, settlement, payment or payout was enabled. Actual available family value remains zero.

## Local verification

The application passed a clean locked installation, strict TypeScript checks, lint with zero warnings, 999 tests and a local Next.js build using the workflow's format-only configuration. The first application run caught a test missing the newly required mask coordinates. The corrected test verifies the pixel values and metadata.

The disposable PostgreSQL 17.11 harness applied 164 migrations and passed 1,650 assertions across five focused runs. All five temporary databases were removed.

| Local SQL suite | Passed | Scope |
| --- | ---: | --- |
| [Private media](../supabase/tests/phase3b_wave_two_private_media.sql) | 40 | Consent, access, scan transitions, withdrawal, removal and audits |
| [Registration acceptance](../supabase/tests/phase3b_acceptance.sql) | 807 | Includes 33 scan checks, renewal and waiver denial |
| [Registration security](../supabase/tests/phase3b_security.sql) | 53 | Roles and private access |
| [Registration verification](../supabase/tests/phase3b_live_verification.sql) | 730 | Executed only on the disposable database, with no residual fixture rows |
| [Fundraising allocation](../supabase/tests/global_fundraising_allocation.sql) | 20 | Existing checkout and correction regression, separate from the family simulation |

An earlier full historical run was stopped during the volunteer suite when the renewal fix superseded its migration. Full historical SQL and concurrency coverage remains unverified.

The five focused files passed 78 tests with the [local scanner](../apps/platform/tests/local-scanner.ts) configured to run ClamAV 1.5.5 without network access. Its only signature was a harmless test marker. This checks the engine handoff, clean and blocked results, signed receipts and application behavior. It does not measure general malware coverage or certify a file as safe. The 12 family tests passed again after adding the link reuse guard.

### Reproduction

From `apps/platform`, use Node 24 and npm 11 with the format-only environment in the [validation workflow](../.github/workflows/platform-validation.yml). Run `npm ci --ignore-scripts --no-audit --no-fund`, then `npm run validate`. For the optional engine run on a local Linux Docker host, fetch the pinned base image once and run the five focused files.

```sh
docker pull clamav/clamav@sha256:ee425afd8686954aa1cb6588d92d38ede7b26323e8a1c16b4a9fa1d05032463a
BOSS_TEST_CLAMAV=1 node --import tsx --test --test-concurrency=1 \
  tests/object-scanner.test.ts tests/wave-two-private-media.test.ts \
  tests/registration-security.test.ts tests/registration-document-jobs.test.ts \
  tests/family-estimates.test.ts
```

From the repository root, use the disposable PostgreSQL 17 harness with the pinned image in the same workflow. For focused checks, pass each test name separately.

```sh
bash supabase/tests/run-local.sh --test phase3b_wave_two_private_media.sql
bash supabase/tests/run-local.sh --test phase3b_acceptance.sql
bash supabase/tests/run-local.sh --test phase3b_security.sql
bash supabase/tests/run-local.sh --test phase3b_live_verification.sql
bash supabase/tests/run-local.sh --test global_fundraising_allocation.sql
```
