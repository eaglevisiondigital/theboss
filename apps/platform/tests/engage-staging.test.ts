import assert from "node:assert/strict";
import test from "node:test";
import { PLATFORM_BRANCH } from "../src/lib/preview-surfaces";
import { isSyntheticEngage, syntheticHourlyForecast } from "../src/lib/engage-parity/synthetic";
import { forecastPeriod, getOutdoorForecasts } from "../src/lib/engage-parity/weather";
import { archiveCandidates, previewFeedId } from "../src/lib/engage-video/preview";

const pin = { ...PLATFORM_BRANCH, NETLIFY: "true", NEXT_PUBLIC_SUPABASE_URL: "https://cfgezlchrknnmpluipjj.supabase.co" };

test("isolated Engage responses require the exact synthetic project and preview origin", async t => {
  const previous = { ...process.env };
  t.after(() => { process.env = previous; });
  const calls = t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  const first = "https://www.youtube.com/watch?v=R4Team00001";
  const start = new Date(Date.now() + 48 * 3_600_000).toISOString();
  for (const wrong of [
    { BOSS_PLATFORM_ORIGIN: "https://other.invalid" },
    { BOSS_PLATFORM_ORIGIN: "http://127.0.0.1:3000" },
    { NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "bossplus" },
    { NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "aaaaaaaaaaaaaaaaaaaa" },
    { NEXT_PUBLIC_SUPABASE_URL: "https://other.invalid" },
  ]) {
    Object.assign(process.env, pin, wrong);
    assert.equal(isSyntheticEngage(), false);
    assert.equal((await getOutdoorForecasts(35.4844, -97.5038, [start])).get(start), null);
    assert.equal(await archiveCandidates("UCR4SyntheticChannel0001"), null);
    assert.equal(previewFeedId(first), null);
  }
  Object.assign(process.env, pin);
  assert.equal(isSyntheticEngage(), true);
  assert.equal(previewFeedId(first), "R4Team00001");
  assert.equal(previewFeedId(first.slice(0, -1) + "2"), "R4Team00002");
  assert.equal(previewFeedId(first + "&extra=1"), null);
  assert.equal(previewFeedId(), null);
  assert.deepEqual(await archiveCandidates("UCR4SyntheticChannel0001"), ["R4Archive01"]);
  assert.equal(await archiveCandidates("UCR4SyntheticChannel0002"), null);
  assert.match((await getOutdoorForecasts(35.4844, -97.5038, [start])).get(start) ?? "", /Synthetic forecast/);
  assert.equal((await getOutdoorForecasts(35.4844, 0, [start])).get(start), null);
  assert.equal(calls.mock.callCount(), 0);
  Object.assign(process.env, { NETLIFY: "false", BOSS_PLATFORM_ORIGIN: "http://127.0.0.1:3210" });
  assert.equal(isSyntheticEngage(), true);
});

test("forecast labels reflect the matching interval including a boundary at the hour", () => {
  const periods = syntheticHourlyForecast(Date.parse("2026-12-19T12:00:00Z"));
  assert.match(forecastPeriod(periods, "2026-12-21T15:59:59Z") ?? "", /15:00–16:00 UTC · Clear · 65°F/);
  assert.match(forecastPeriod(periods, "2026-12-21T16:00:00Z") ?? "", /16:00–17:00 UTC · Clear · 66°F/);
  assert.equal(forecastPeriod(periods, "2027-01-01T16:00:00Z"), null);
});
