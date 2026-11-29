# Post-game YouTube link verification

Boss Stats is a basketball post-game development preview inside Boss Engage.

The live playback probe uses the Lakeland PBS basketball segment
*BSU Basketball Getting Ready For Conference Play* (`KQhC5yYb-7U`).
Wikimedia Commons records confirmation of the uploader's Creative Commons
Attribution 3.0 declaration by YouTubeReviewBot on February 14, 2020. The
clip serves as a browser playback probe. The full stats pipeline requires
a qualified fixed, elevated, wide recording. [Original video](https://www.youtube.com/watch?v=KQhC5yYb-7U) · [License record](https://commons.wikimedia.org/wiki/File:BSU_Basketball_Getting_Ready_For_Conference_Play.webm#Licensing) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

| Step | Evidence | Remainder |
| --- | --- | --- |
| Accept a connected-channel link and save it to the game | The persistent attachment test accepted ready same-channel metadata, rejected a channel mismatch and rejected the stale concurrent request. The probe using controlled provider metadata attached locator `abcDEF12345` and read it back on `demo-org/r4-youtube-probe`. | Live metadata returned `YOUTUBE_LOOKUP_UNAVAILABLE`. The trusted process lacked `YOUTUBE_DATA_API_KEY` or an organization OAuth adapter, and the environment rejected the Google API tunnel with HTTP 403. The preview host needs authorized provider access and a connection for the qualified sample's channel. |
| Play the attached YouTube link in review | The Chromium preview loaded a seeded game referencing the sample ID and attempted the actual YouTube iframe API. Chromium returned `net::ERR_TUNNEL_CONNECTION_FAILED`, and the screen showed “YouTube could not be loaded.” Shell requests to the watch page and iframe bootstrap also failed with CONNECT 403. | The preview browser must reach the YouTube player and deliver playable media for the selected video, then verify playback and a timestamp seek on the qualified attachment. |
| Resolve and decode the recording and produce game events | The default host returned `STATS_MEDIA_UNAVAILABLE`. Supplying controlled YouTube metadata and a resolver returning the byte-identical synthetic basketball MP4 decoded 48 OCR anchors and emitted 15 draft events keyed to the probe game. | The preview host needs an authorized media resolver returning the matching video as a local decoder input. A YouTube watch URL or iframe provides playback, while the configured resolver must provide the file for analysis. Complete this check with the qualified sample after metadata, playback and authorized file access are available. |

The metadata and decode test substitutes controlled inputs. The live playback
probe alters only a temporary run's locator to reach the real YouTube iframe
bootstrap independently of the attachment prerequisite. No public sample
frames were played, downloaded or submitted to the decoder. [Probe source](../youtube-probe.mjs) · [Console](youtube-console.txt)
