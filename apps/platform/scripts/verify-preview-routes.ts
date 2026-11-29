import assert from "node:assert/strict";
import { isPreviewSurface, PREVIEW_HOSTS } from "../src/lib/preview-surfaces";

const surface = process.env.BOSS_PREVIEW_CHECK_SURFACE;
const origin = new URL(process.env.BOSS_PREVIEW_CHECK_ORIGIN ?? "");
const token = process.env.BOSS_PREVIEW_OWNER_TOKEN;
const commit = process.env.BOSS_PREVIEW_EXPECTED_COMMIT;
const deploy = process.env.BOSS_PREVIEW_EXPECTED_DEPLOY;
const visitorCookie = process.env.BOSS_PREVIEW_VISITOR_COOKIE;

const loopback = origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname);
assert.equal(origin.href, `${origin.origin}/`, "Expected a bare origin");
if (surface !== undefined) {
  assert.ok(isPreviewSurface(surface), "Expected platform or bossplus");
  assert.ok(loopback || origin.origin === `https://${PREVIEW_HOSTS[surface]}`, "Preview origin is outside the selected surface");
  assert.match(token ?? "", /^[A-Za-z0-9_-]{43}$/);
  assert.match(commit ?? "", /^[a-f0-9]{40}$/);
  if (!loopback) {
    assert.match(deploy ?? "", /^[a-f0-9]{24}$/);
    assert.ok(visitorCookie, "The protected hosted preview requires its owner visitor session");
  }
} else {
  assert.ok(loopback, "Anonymous route checks are loopback only");
}

const authorization = surface ? `Basic ${Buffer.from(`owner:${token}`).toString("base64")}` : undefined;
function get(path: string, credential?: string, includeVisitorSession = true) {
  return fetch(new URL(path, origin), {
    redirect: "manual",
    headers: {
      ...(credential ? { Authorization: credential } : {}),
      ...(includeVisitorSession && visitorCookie ? { Cookie: visitorCookie } : {}),
    },
    signal: AbortSignal.timeout(10000),
  });
}

async function verify() {
  if (surface) {
    const excluded = await get("/preview-build");
    assert.equal(excluded.status, 401);
    assert.match(excluded.headers.get("www-authenticate") ?? "", /Basic realm=/);
    console.log(`PASS ${surface} build record owner challenge HTTP ${excluded.status}`);

    const badCredential = await get("/preview-build", "Basic YmFk");
    assert.equal(badCredential.status, 401);
    console.log(`PASS ${surface} invalid app owner credential HTTP ${badCredential.status}`);

    if (!loopback) {
      const noVisitorSession = await get("/boss-bucks-account", undefined, false);
      assert.ok([302, 303, 307, 401, 403].includes(noVisitorSession.status));
      assert.doesNotMatch(noVisitorSession.headers.get("www-authenticate") ?? "", /BOSS /);
      console.log(`PASS ${surface} unauthenticated request stopped at hosting perimeter HTTP ${noVisitorSession.status}`);
    }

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
