# Intake generation for 1,000 school teams

**The local app accepted 1,000 of 1,000 submissions with photos in 15.990 seconds.** Each of three separate database runs without photos generated 1,000 sets in 2.956 to 3.120 seconds. Both tests used 20 concurrent clients. Hosted capacity and 1,000 simultaneous submissions remain unproven. BOSS is not live and is not processing funds.

## Local HTTP run with a team photo

At 05:25:11 UTC on December 26, 2026, a protected Next.js build of `c57245f` served the school team form on loopback. Playwright signed in through the login page as one synthetic coordinator for one organization. A disposable adapter simulated Auth and the PostgREST transport. Each database call ran the real PostgreSQL functions through a local psql process. The cluster already contained the browser walkthrough sets.

Twenty workers each made 50 sequential form POSTs to `/app/fundraising/intake/create` with no retries. Each submission included a unique team name and request ID, 24 display names, a $3,200 goal, purpose, YouTube link, four support amounts, 30 tiles and the same browser-prepared JPEG. Each URL-encoded body was 130,935 bytes. Timing included the Next.js handler and database writes through the HTTP response. It excluded sign-in, image resizing, following redirects, rendering and subsequent verification.

| Unique successful redirects | Failures | Elapsed | Sets/s | Median | p95 | p99 | Max |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 0 | 15.990 s | 62.54 | 306.29 ms | 407.93 ms | 461.30 ms | 927.49 ms |

Success required a 303 to the coordinator route with a new set ID and no error parameter. A separate SQL count found 1,000 unique active teams with the expected photo length, purpose, roster and board settings, 24,000 participant records, 1,000 receipts, 1,000 creation audits and zero payment intents. The browser found all 1,000 entries in the coordinator list. Team and last-participant HTTP reads passed for three sampled sets. The full set of HTTP reads remains untested. The coordinator list currently loads all authorized entries in one response.

## Isolated database runs without photos

### Workload

On December 26, 2026 UTC, each run started with a fresh PostgreSQL 17.12 cluster and 163 migrations through `20261225190000`. The Cloud machine ran Linux x86-64 with a four-CPU quota and 16 GiB memory limit. PostgreSQL used a private Unix socket with JIT off.

All clients shared one simulated coordinator session for one approved synthetic organization. Each client submitted 50 separate `boss_intake_mutate` transactions. Each team had a unique name and request ID, 24 public display names, a $3,000 goal for uniforms, one YouTube link, four support amounts and a 30-tile Money Board configuration. Photos were omitted.

### Generation

| UTC start | Committed | Failed | Wall time | Sets/s | p50 ms | p95 ms | p99 ms | Max ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 04:58:53 | 1,000 | 0 | 3.120 s | 323.44 | 55.456 | 96.470 | 199.887 | 354.691 |
| 04:59:15 | 1,000 | 0 | 3.063 s | 328.96 | 54.005 | 95.828 | 199.698 | 290.965 |
| 04:59:37 | 1,000 | 0 | 2.956 s | 340.72 | 51.643 | 95.985 | 185.267 | 337.892 |

Two earlier development runs also committed 1,000 sets each with zero failed transactions. One took 3.903 seconds alongside the wider SQL suite. The manual script check took 3.110 seconds. The table shows the three consecutive runs of the final benchmark.

Wall time covers the `pgbench` process, including connections. Its throughput excludes initial connection time. Four worker threads used the simple query protocol with no retries. The percentiles use nearest ranks from all 1,000 transaction logs per run. Generation times exclude setup and verification.

### Verification

Each run found 1,000 distinct active team names, 1,000 rosters of 24, 24,000 participant rows, 1,000 request receipts, 1,000 creation audits and zero payment intents. As the anonymous role, the test compared every team's ordered roster and every participant's single ID and name against the stored rows using `boss_intake_public`. As the simulated coordinator, it matched all 1,000 active set IDs and participant counts in one `boss_intake_read` list.

| SQL check, all counts matched | Run 1 | Run 2 | Run 3 |
| --- | ---: | ---: | ---: |
| 1,000 team reads | 603.316 ms | 611.307 ms | 531.715 ms |
| 24,000 participant reads | 12,338.941 ms | 12,745.111 ms | 12,048.660 ms |
| Coordinator list | 21.450 ms | 22.526 ms | 35.504 ms |

These are total SQL statement times, including comparisons. The test exercised page data only. It excluded HTTP, managed sign-in, uploads, browser rendering, tile reservations and checkout. Performance with many independent organizations, sustained traffic or a shared hosted database remains unknown.

### Repeat the database runs

Run the [manual script](../supabase/tests/intake-load.sh) from the repository root as an unprivileged user with PostgreSQL 17 and `pgbench` installed. Each invocation makes one disposable cluster, checks counts and removes it after shutdown. It takes no connection string and runs outside CI.

```sh
export PG_BINDIR="$(pg_config --bindir)"
for run in 1 2 3; do
  bash supabase/tests/intake-load.sh || exit 1
done
```
