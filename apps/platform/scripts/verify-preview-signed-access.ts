import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { getVerifiedIdentity } from "../src/lib/auth/verified-identity";
import { getPublicEnvironment } from "../src/lib/env/public";
import { accessIds, previewEmail } from "./preview/access-fixtures";

async function session(persona: "org-a" | "guardian" | "merchant") {
  const environmentName = `BOSS_PREVIEW_${persona.toUpperCase().replace("-", "_")}_PASSWORD`;
  const password = process.env[environmentName];
  assert.ok(password, `${environmentName} is required`);
  const { supabaseUrl, supabasePublishableKey } = getPublicEnvironment();
  const client = createClient(supabaseUrl, supabasePublishableKey, {
    auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
  });
  const { data, error } = await client.auth.signInWithPassword({ email: previewEmail(persona), password });
  assert.ok(!error && data.user && data.session, `The synthetic ${persona} session did not authenticate`);
  assert.deepEqual(await getVerifiedIdentity(client), { subject: data.user.id });
  return client;
}

async function verify() {
  assert.equal(process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE, "platform");
  const organization = await session("org-a");
  const { data: rows, error } = await organization.from("organizations").select("id")
    .in("id", [accessIds["org-A"], accessIds["org-B"]]);
  assert.ok(!error, "The organization Data API read did not complete");
  assert.deepEqual(rows, [{ id: accessIds["org-A"] }]);
  console.log("PASS fresh signed synthetic Org A own-row control and Org B RLS denial");

  const expected = [
    ["people", accessIds.youth],
    ["households", accessIds.household],
    ["guardian_relationships", accessIds.guardianship],
    ["participants", accessIds.participant],
  ] as const;
  const guardian = await session("guardian");
  const merchant = await session("merchant");
  for (const [table, id] of expected) {
    if (table !== "participants") {
      const control = await guardian.from(table).select("id").eq("id", id);
      assert.ok(!control.error, `Guardian fixture control did not complete for ${table}`);
      assert.deepEqual(control.data, [{ id }], `Missing guardian fixture control for ${table}`);
    }
    const result = await merchant.from(table).select("id").eq("id", id);
    assert.ok(!result.error, `Merchant Data API read did not complete for ${table}`);
    assert.deepEqual(result.data, [], `Merchant Data API must filter ${table}`);
  }
  const guardianPerson = await merchant.from("people").select("id").eq("id", accessIds.guardian);
  assert.ok(!guardianPerson.error, "Merchant guardian-person read did not complete");
  assert.deepEqual(guardianPerson.data, []);
  console.log("PASS fresh signed synthetic merchant RLS denial with guardian positive controls");
  console.log("Historical nine-assertion run remains unexecuted. These are two fresh isolated Data API checks.");
}

verify().catch(() => {
  console.error("The signed synthetic access checks did not complete. Inspect the isolated fixture, issuer, and project binding without logging secrets.");
  process.exitCode = 1;
});
