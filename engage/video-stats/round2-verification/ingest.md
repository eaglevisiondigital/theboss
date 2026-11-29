### Ingest — INCOMPLETE

- Remote branch `codex/engage-ai-stats-phase1-ingest`, audited detached at `af584142fcd98c723756b823fccb746ee362f33a`.
- Full branch suite: `node --test` on Node v24.22.3, exit 0. Twelve passed, six for ingest and six inherited review contract tests.
- Game attachment conforms to the v1 record. `engage/video-stats/ingest.mjs:31–63` builds the exact envelope, checks returned game identity, and appends a unique stats source without replacing the watch source. Both the pre-I/O and final records pass `validateGame` (`ingest.mjs:63,88`). The frozen validator checks allowed fields, basketball, participating source owner, segment bounds shape, and requires a selected qualified stats source alongside a distinct watch source (`contracts.mjs:21–55`). The fixed-view designation is an input qualification flag.
- Authorization and revision checks are enforced through host dependencies. `ingest.mjs:39–51` requires explicit authorization from `canAttachVideo` for the new source owner and the incumbent owner when those differ. The test host checks organization, team and scorekeep grant in `ingest.test.mjs:24–27`. The read revision and compare-and-set checks are at `ingest.mjs:44–46,89`. The concurrency test verifies one winning attachment and one stale result. Integration must wire the real grant lookup and compare-and-set store, because the branch ships only the dependency-injected service and test host. The v1 review command replay and certification path are inherited from the baseline and ingest emits neither review commands nor certification records.
- YouTube ingestion checks the organization-connected channel, completed recording status and provider-reported duration (`ingest.mjs:79–85`, `ingest-adapters.mjs:40–65`). Upload ingestion accepts three configured video MIME types and checks segment duration when a store reports it (`ingest.mjs:65–76`). The shipped local store returns only a locator (`ingest-adapters.mjs:8–28`), so the upload path as supplied cannot establish actual media duration or readability. The upload test persists three arbitrary bytes successfully (`ingest.test.mjs:40–54`). The service boundary is present, while a host entry point and upload media inspection remain integration gaps. No change to the frozen v1 record is required for these items.

Full test output from the detached checkout:

```text
✔ upload stores bytes and attaches the validated source to the game (10.937691ms)
✔ only accepts ready recordings under the connected YouTube channel (2.661845ms)
✔ checks the team grant and fixed-view requirement before external I/O (0.586576ms)
✔ uses compare-and-set to prevent simultaneous attachments from overwriting each other (0.730168ms)
✔ parses supported YouTube links and rejects host lookalikes and ambiguous IDs (0.597968ms)
✔ YouTube lookup binds its metadata to the requested video and parses its duration (0.751441ms)
✔ requires a separate watch source and qualified stats source (3.098265ms)
✔ applies org, owning-team and explicit scorekeeper policy on the server (1.306911ms)
✔ rejects stale revisions and replays commands without a second mutation (1.729582ms)
✔ gates certification on attribution, coverage and exact reconciliation (1.62024ms)
✔ certifies the exact box score and preserves certified clip and score revisions (2.69954ms)
✔ checked-in UI fixture matches the server outputs (1.658127ms)
ℹ tests 12
ℹ suites 0
ℹ pass 12
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 107.824883
```
