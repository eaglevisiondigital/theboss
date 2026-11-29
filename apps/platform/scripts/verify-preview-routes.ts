import assert from "node:assert/strict";
import { isPreviewSurface, PREVIEW_HOSTS } from "../src/lib/preview-surfaces";

const surface = process.env.BOSS_PREVIEW_CHECK_SURFACE;
const origin = new URL(process.env.BOSS_PREVIEW_CHECK_ORIGIN ?? "");
const token = process.env.BOSS_PREVIEW_OWNER_TOKEN;
const commit = process.env.BOSS_PREVIEW_EXPECTED_COMMIT;
const deploy = process.env.BOSS_PREVIEW_EXPECTED_DEPLOY;

const loopback = origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname);
assert.equal(origin.href, `${origin.origin}/`, "Expected a bare origin");
if (surface !== undefined) {
  assert.ok(isPreviewSurface(surface), "Expected platform or bossplus");
  assert.ok(loopback || origin.origin === `https://${PREVIEW_HOSTS[surface]}`, "Preview origin is outside the selected surface");
  assert.match(token ?? "", /^[A-Za-z0-9_-]{43}$/);
  assert.match(commit ?? "", /^[a-f0-9]{40}$/);
  if (!loopback) assert.match(deploy ?? "", /^[a-f0-9]{24}$/);
} else {
  assert.ok(loopback, "Anonymous route checks are loopback only");
}

const authorization = surface ? `Basic ${Buffer.from(`owner:${token}`).toString("base64")}` : undefined;
function get(path: string, credential?: string) {
  return fetch(new URL(path, origin), {
    redirect: "manual",
    headers: credential ? { Authorization: credential } : {},
    signal: AbortSignal.timeout(10000),
  });
}

async function verify() {
  if (surface) {
    const excluded = await get("/preview-build");
    assert.ok([401, 403].includes(excluded.status), `Expected owner challenge, received HTTP ${excluded.status}`);
    console.log(`PASS ${surface} build record owner challenge HTTP ${excluded.status}`);

    const published = await get("/preview-build", authorization);
    assert.equal(published.status, 200);
    assert.match(published.headers.get("cache-control") ?? "", /\bno-store\b/);
    assert.deepEqual(await published.json(), { surface, commit, deploy: deploy ?? "local" });
    console.log(`PASS ${surface} ${commit} deploy ${deploy ?? "local"} served with Cache-Control: no-store`);
  }

  const publicPath = "/boss-bucks-account";
  const account = await get(publicPath, authorization);
  assert.equal(account.status, 200);
  assert.equal(account.headers.get("location"), null);
  const markup = await account.text();
  assert.match(markup, /Boss Bucks Account/);
  assert.match(markup, /href="\/app\/boss-bucks\/discounts\?surface=account"/);
  console.log(`PASS ${publicPath} HTTP 200, Location absent, Account heading and account link rendered`);

  const protectedPaths = [
    "/app/boss-bucks/discounts",
    "/app/boss-bucks/deals",
    "/app/boss-bucks/discounts/near-me",
    "/app/boss-bucks/discounts?surface=favorites",
    "/app/boss-bucks/discounts?surface=account",
  ];
  for (const path of protectedPaths) {
    const response = await get(path, authorization);
    assert.equal(response.status, 307);
    const location = new URL(response.headers.get("location") ?? "", origin);
    assert.equal(location.origin, origin.origin);
    assert.equal(location.pathname, "/login");
    assert.equal(location.searchParams.get("next"), path);
    console.log(`PASS ${path} HTTP 307 Location ${location.pathname}${location.search}`);
  }
  console.log("PASS 6/6 current anonymous application route checks");
}

verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
