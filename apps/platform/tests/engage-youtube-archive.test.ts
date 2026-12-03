import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchYouTubeFeedVideoIds, parseYouTubeArchiveChange, parseYouTubeChannel, readYouTubeFeedVideoIds,
} from "../src/lib/engage-video/youtube-archive";

const channel = "UCabcdefghijklmnopqrstuv";
const sibling = "UCABCDEFGHIJKLMNOPQRSTUV";
const game = "a9b2ed6a-4d80-40c4-915b-947f82982d7f";
const video = "OwnedVideo1";
const entry = (owner: string, id: string) => `<entry><yt:channelId>${owner}</yt:channelId><yt:videoId>${id}</yt:videoId></entry>`;
const feed = (body = "", owner = channel) => `<feed><yt:channelId>${owner}</yt:channelId>${body}</feed>`;

test("organization channel settings accept canonical YouTube locators only", () => {
  assert.equal(parseYouTubeChannel(channel), channel);
  assert.equal(parseYouTubeChannel(`https://www.youtube.com/channel/${channel}`), channel);
  assert.equal(parseYouTubeChannel(`https://www.youtube.com.untrusted.invalid/channel/${channel}`), null);
  assert.equal(parseYouTubeChannel("https://www.youtube.com/@school"), null);
  assert.equal(parseYouTubeChannel("https://youtu.be/OwnedVideo1"), null);
});

test("channel, rights review, archive and removal submissions use distinct finite forms", () => {
  const parse = (form: string) => parseYouTubeArchiveChange(new URLSearchParams(form));
  assert.deepEqual(parse("action=channel&revision=0&channel="), { action: "channel", revision: 0, value: null, gameId: null });
  assert.deepEqual(parse("action=confirm&revision=1"), { action: "confirm", revision: 1, value: null, gameId: null });
  assert.deepEqual(parse(`action=archive&revision=2&game=${game}&video=${video}`), { action: "archive", revision: 2, value: video, gameId: game });
  assert.deepEqual(parse(`action=remove&revision=3&game=${game}`), { action: "remove", revision: 3, value: null, gameId: game });
  assert.equal(parse(`action=archive&revision=2&game=${game}&video=${video}&video=OtherVideo3`), null);
  assert.equal(parse(`action=confirm&revision=1&game=${game}`), null);
  assert.equal(parse("action=withdraw&revision=2147483648"), null);
});

test("archive candidates are distinct uploads from the configured channel", () => {
  assert.deepEqual(readYouTubeFeedVideoIds(feed(
    entry(channel, video) + entry(sibling, "OtherVideo2") + entry(channel, video) + entry(channel, "invalid"),
  ), channel), [video]);
  assert.equal(readYouTubeFeedVideoIds(feed(entry(channel, video), sibling), channel), null);
  assert.equal(readYouTubeFeedVideoIds("<!DOCTYPE feed>" + feed(), channel), null);
  assert.equal(readYouTubeFeedVideoIds("<feed>", channel), null);
});

test("the provider request uses the fixed YouTube feed and fails closed on invalid responses", async () => {
  const verified = await fetchYouTubeFeedVideoIds(channel, async (request, options) => {
    assert.equal(String(request), `https://www.youtube.com/feeds/videos.xml?channel_id=${channel}`);
    assert.equal(options?.redirect, "error");
    assert.equal(options?.cache, "no-store");
    assert.ok(options?.signal);
    return new Response(feed(entry(channel, video)), { headers: { "Content-Type": "application/atom+xml; charset=UTF-8" } });
  });
  assert.deepEqual(verified, [video]);
  assert.equal(await fetchYouTubeFeedVideoIds(channel, async () => new Response(feed(), { status: 503 })), null);
  assert.equal(await fetchYouTubeFeedVideoIds(channel, async () => new Response(feed())), null);
  assert.equal(await fetchYouTubeFeedVideoIds(channel, async () => new Response("X".repeat(512 * 1024 + 1), {
    headers: { "Content-Type": "application/atom+xml" },
  })), null);
});
