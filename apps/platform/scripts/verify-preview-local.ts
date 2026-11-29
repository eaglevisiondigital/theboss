import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { getVerifiedIdentity } from "../src/lib/auth/verified-identity";
import { BOSS_SUPABASE_URL, parsePublicEnvironment } from "../src/lib/env/validation";
import { previewDenial } from "../src/lib/preview-gate";
import { PREVIEW_HOSTS } from "../src/lib/preview-surfaces";

function checkGate() {
  const token = randomBytes(32).toString("base64url");
  const owner = `Basic ${Buffer.from(`owner:${token}`).toString("base64")}`;
  for (const [surface, host] of Object.entries(PREVIEW_HOSTS)) {
    const env = {
      NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: surface,
      BOSS_PREVIEW_OWNER_TOKEN: token,
      BOSS_PLATFORM_ORIGIN: `https://${host}`,
      NETLIFY: "true",
    };
    const noCredential = previewDenial(new Headers({ Host: host }), env);
    assert.equal(noCredential?.status, 401);
    assert.match(noCredential.headers.get("www-authenticate") ?? "", /Basic realm=/);
    assert.match(noCredential.headers.get("cache-control") ?? "", /\bno-store\b/);
    console.log(`PASS ${surface} missing owner credential yields private 401`);

    const incorrect = previewDenial(new Headers({ Host: host, Authorization: "Basic YmFk" }), env);
    assert.equal(incorrect?.status, 401);
    console.log(`PASS ${surface} incorrect owner credential yields 401`);

    assert.equal(previewDenial(new Headers({ Host: host, Authorization: owner }), env), null);
    console.log(`PASS ${surface} owner credential admits configured host`);

    const missing = previewDenial(new Headers({ Host: host, Authorization: owner }), {
      ...env, BOSS_PREVIEW_OWNER_TOKEN: undefined,
    });
    assert.equal(missing?.status, 503);
    const wrongHost = previewDenial(new Headers({ Host: "unrelated.example.invalid", Authorization: owner }), env);
    assert.equal(wrongHost?.status, 421);
    console.log(`PASS ${surface} missing configuration and incorrect host fail closed`);
  }
}

async function checkIssuer() {
  const ref = "previewfixture000001";
  const isolated = `https://${ref}.supabase.co`;
  const key = "sb_publishable_aA9bB8cC7dD6eE5fF4gG3hH2iI1jJ0kK";
  const preview = {
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: ref,
    NEXT_PUBLIC_SUPABASE_URL: isolated,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key,
  };
  assert.equal(parsePublicEnvironment(preview).supabaseUrl, isolated);
  assert.throws(() => parsePublicEnvironment({ ...preview, NEXT_PUBLIC_SUPABASE_URL: BOSS_SUPABASE_URL }),
    /pinned synthetic preview/);
  assert.throws(() => parsePublicEnvironment({ ...preview, NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: undefined }),
    /canonical Boss project/);
  Object.assign(process.env, preview);
  const subject = "26eda7c0-855f-403d-8fa5-950492340547";
  const client = (issuer: string) => ({
    auth: { async getClaims() {
      return { data: { claims: {
        sub: subject, iss: `${issuer}/auth/v1`, role: "authenticated",
        exp: Math.floor(Date.now() / 1000) + 300,
      } }, error: null };
    } },
  });
  assert.deepEqual(await getVerifiedIdentity(client(isolated)), { subject });
  assert.equal(await getVerifiedIdentity(client(BOSS_SUPABASE_URL)), null);
  console.log("PASS preview configuration and application identity require the separately pinned synthetic issuer");
}

async function verify() {
  checkGate();
  await checkIssuer();
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
