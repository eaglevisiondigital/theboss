# BOSS Stats video intake results

Tested [eda9e91](https://github.com/eaglevisiondigital/theboss/commit/eda9e912b9b3afa51d5417db1cf3eaf93ffc7bde) on the separate BOSS Stats branch. The [test suite](tests.txt) passed 53 of 53 checks. The existing post-game preview also completed. [Run the checks](../INTAKE.md#repeat-the-synthetic-proof) with Node.js 24.22.3, FFmpeg 7.1.5 and Tesseract 5.5.0.

A pass requires a saved game, matching video bytes and a new worker that generates a draft. Each run used a 12-second synthetic basketball recording. The worker read the segment from 1 to 11 seconds, found 11 scoreboard readings and produced 4 pending shots at 3, 5, 7 and 9 seconds. The tests kept the family watch source separate.

| Path | [Local](local.json) | [Platform Synthetic database](staging.json) | Evidence |
| --- | --- | --- | --- |
| Live RTMP feed | PASS | PASS | [RTMP tests](../rtmp.test.mjs) and [CLI result](cli.json). FFmpeg published in real time. The receiver saved a 17,756-byte MP4. Staging transaction 2597 returned the same digest. |
| Post-game upload | PASS | PASS | [HTTP tests](../upload.test.mjs) and [CLI result](cli.json). The receiver accepted a 16,624-byte MP4 over HTTP. Staging transaction 2624 returned the same digest. |
| YouTube link with synthetic channel data | PASS | PASS | [Archive tests](../youtube-archive.test.mjs). The operator linked test ID `abcDEF12345` to the matching 16,624-byte export. Staging transaction 2623 returned that ID and the same digest. |
| YouTube link with a live channel | FAIL | FAIL | [Provider check](youtube-live.json). The shared worker had no API key or connected account token. No authorized game export was supplied. The check stopped before calling YouTube. |

## What ran where

The [proof script](../intake-proof.mjs) created separate games for each path and environment. A local process saved the game in SQLite and closed the database. A new process checked game revision 2, source, SHA-256 digest and draft output. [The separate CLI check](cli.json) also exercised FFmpeg and curl as independent publishers, file permissions, timeout cleanup, and rejection of invalid upload tokens, family access and stale jobs.

For staging, the intake listeners and draft worker ran on the Cloud computer. The Supabase connector ran the generated SQL on **Platform Synthetic**. Each transaction wrote the game and video to a PostgreSQL large object, read both back, calculated the video digest, removed the object and rolled back. The worker decoded the returned bytes in a fresh directory. [A separate query](cleanup.json) found zero remaining test objects. This covers staging database storage and retrieval within a transaction. A hosted intake service, storage across staging sessions and a public RTMP endpoint remain untested.

YouTube used a synthetic Data API response with the same channel, completion and duration checks as the operator. Live proof still needs the organization's connected channel, server-side API access and the matching authorized export. No real game accuracy or certification claim follows from these drafts.

BOSS is not live and is not processing funds. This round made no production or payment changes.
