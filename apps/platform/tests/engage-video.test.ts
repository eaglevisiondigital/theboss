import assert from "node:assert/strict";
import test from "node:test";
import { parseWatchSource } from "../src/lib/engage-video/source";

const cases = [
  ["YouTube", "https://youtu.be/dQw4w9WgXcQ?t=9", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
  ["YouTube", "https://www.youtube.com/live/dQw4w9WgXcQ", "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"],
  ["YouTube", "https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv", "https://www.youtube-nocookie.com/embed/live_stream?channel=UCabcdefghijklmnopqrstuv"],
  ["YouTube", "https://www.youtube.com/@example/live", null],
  ["Facebook", "https://www.facebook.com/example/videos/123456789/", "https://www.facebook.com/plugins/video.php?show_text=false&href=https%3A%2F%2Fwww.facebook.com%2Fexample%2Fvideos%2F123456789"],
  ["Vimeo", "https://vimeo.com/event/123456", "https://vimeo.com/event/123456/embed"],
  ["Vimeo", "https://player.vimeo.com/video/123456?h=abcdef0123", "https://player.vimeo.com/video/123456?h=abcdef0123"],
  ["Hudl", "https://vcloud.blueframetech.com/broadcast/embed/123456?autoplay=1", "https://vcloud.blueframetech.com/broadcast/embed/123456"],
  ["Hudl", "https://fan.hudl.com/usa/il/example/organization/123/watch?B=456", null],
  ["Pixellot", "https://pixellot-web-sdk.pixellot.tv/v3-public/embed.html?project-id=demo&hd-src=https%3A%2F%2Fmedia.pixellot.tv%2Ffixture.m3u8", "https://pixellot-web-sdk.pixellot.tv/v3-public/embed.html?project-id=demo&hd-src=https%3A%2F%2Fmedia.pixellot.tv%2Ffixture.m3u8"],
  ["Pixellot", "https://you.pixellot.tv/my/game/demo", null],
  ["Veo", "https://live.veo.co/matches/demo", null],
] as const;

for (const [provider, input, embedUrl] of cases) {
  test(provider + " recognizes " + new URL(input).hostname + new URL(input).pathname, () => {
    const source = parseWatchSource(input);
    assert.equal(source?.provider, provider);
    assert.equal(source?.embedUrl, embedUrl);
    assert.deepEqual(parseWatchSource(source.sourceUrl), source);
  });
}

test("arbitrary origins and invalid provider locator paths are rejected", () => {
  for (const input of [
    "http://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com.untrusted.invalid/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com@untrusted.invalid/watch?v=dQw4w9WgXcQ",
    "https://some-user@www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://www.youtube.com:8080/watch?v=dQw4w9WgXcQ",
    "https://vimeo.com/123456/not-a-player-id",
    "javascript:example",
    "https://pixellot-web-sdk.pixellot.tv/v3-public/embed.html?project-id=demo&hd-src=https%3A%2F%2Funtrusted.invalid%2Ffeed",
    "<iframe src='https://vimeo.com/123456'></iframe>",
  ]) assert.equal(parseWatchSource(input), null, input);
});
