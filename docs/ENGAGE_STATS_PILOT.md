# Engage and Boss Stats pilot

The Calvary Christian School pilot uses six synthetic identities and a simulated basketball game. BOSS is not live and is not processing funds. All proof used local PostgreSQL or Platform Synthetic TEST. No deployment or permanent seed ran.

## Results on December 29, 2026

| Area | Result | What passed |
| --- | --- | --- |
| Sports hierarchy | DONE | Admin RPCs created a league, two schools, a season, a team, roles and the athlete roster. A retry kept the same records. The coach saw the correct school and league. A team could not use another school's season. |
| Live scorekeeper | DONE | The admin scheduled the game and assigned the scorer. The scorer started it and recorded 6 to 4. A duplicate score did not add history. Stale and unauthorized writes failed. The coach and guardian read the same score. |
| Messaging | DONE | The team and private group threads shared the signed message service. The guardian replied, the organizer saw the reply, a coach outside the group was denied and a duplicate team send appeared once. |
| Calendar and RSVP | DONE | The room, calendar and household used the same practice. The guardian saved the athlete's RSVP. |
| Volunteers | DONE | A welcome desk role and a one-person shift were attached to practice. Retrying signup created one commitment. The game view excluded it. |
| Stats intake and correction | DONE for the synthetic clip | Local FFmpeg decoded an MP4. PostgreSQL in both environments converted three observations into six points for jersey 12. The coach changed a three to a two. The next read showed five, the original observation, and an unchanged 6 to 4 score. A stale correction failed. |
| Stats isolation | DONE | All 33 core checks ran before the Stats migration, again while the Stats RPC raised PT503, and again with Stats installed before enrollment. A failed add-on does not block score, message, calendar, RSVP or volunteer writes. |
| Family Hub | DONE | The parent read the household schedule, authorized message threads, RSVP, own shift, score and own athlete. An outsider could not read the household. Neither the parent nor the scorer had coach access. |
| Boss Bucks isolation | DONE | The separate schedule read worked while the combined wallet view raised PT503. No wallet was created. The existing combined view retained its authorization and passed the 12 Family Hub regression checks. |
| Fixture pack | DONE | Both runs checked cleanup. All six synthetic identities, the tenant and the new schema changes rolled back. |

### Recorded output

- Local PostgreSQL 17.12 passed 116 pilot checks, including the local socket guard. The render and application scripts passed 12 checks. The full PostgreSQL runner applied 166 migrations in order and passed the authorization, bootstrap and concurrency suites. These include 22 game, five messaging, three attendance and seven volunteer races.
- The application passed typecheck, lint, 869 tests with zero skips, and the Next.js build. Build inputs were the nonworking fixtures from the validation workflow.
- Platform Synthetic TEST ran the transaction against its 163-entry migration history. The SQL result below reports the assertion sequence after rolling back the candidate changes. The final rollback also discarded the temporary sequence.

```json
[{"completed_checks":115,"rolled_back":true,"tenant_removed":true,"identities_removed":true}]
```

**UNPROVEN** on a hosted application are browser sign-in, HTTP upload and FFmpeg execution. The database checks use synthetic Auth rows and transaction-local claims under the authenticated role. Local rendering uses real SQL results. The upload handler uses a synthetic identity adapter and compares every command with the SQL transcript. TEST consumed observations produced locally.

**UNPROVEN** on real film is recognition accuracy. The pilot reads a seven-segment score and shooter number at the top of the frame. It accepts MP4 clips up to 5 MiB and 60 seconds and records made shots only. Unsupported readings and unknown jerseys fail closed. A coach can change the player or points or exclude a play. Raw footage is discarded. Only the digest, size, draft observations and correction history stay in the private schema. Drafts have no publishing or scoreboard write path.

## Repeat the proof

Use Node 24, npm 11, FFmpeg with MPEG-4 support and PostgreSQL 17. Run the following from the repository root with PG_BINDIR pointing to the PostgreSQL bin directory.

```sh
(cd apps/platform && npm ci --ignore-scripts --no-audit --no-fund)
bash supabase/tests/run-local.sh --engage
bash supabase/tests/run-local.sh
```

For the application checks, use the validation workflow's format-only environment values and run `npm run validate` from `apps/platform`. To keep a copy of the test clip, run `node --import tsx scripts/stats-pilot.ts pilot.mp4` in that directory with an unused output path.

The focused runner uses the original 162 local migrations, then includes the four candidate migrations inside the proof. It delays the Stats migration until the first pass is complete. Savepoints reset each exercise. The third pass uses the same game for the video, correction and reload. A coach in an enrolled organization can follow **Review video in Boss Stats** on a basketball game detail page. The console renders independently of that permission check.

For an authorized TEST replay, `node --import tsx scripts/engage-pilot.ts test-sql` in `apps/platform` prints the transaction without connecting. Verify the Platform Synthetic identity separately. Only run the complete output in one session on that pre-PR TEST database. The SQL checks the staging-only migration marker and refuses an existing Stats installation or conflicting pilot data. No local bootstrap, deployment, provider configuration, payment credentials or production connection is needed.
