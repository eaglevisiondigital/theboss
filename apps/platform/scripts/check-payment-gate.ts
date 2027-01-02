// Local server check. Never create an adapter, retrieve credentials or submit a payment.
import assert from "node:assert/strict";
import { configuredPaymentProvider, configuredPaymentRuntime } from "../src/lib/payments/configured";
import { POST } from "../src/app/api/payments/webhooks/[accountId]/route";

async function check() {
  assert.equal(configuredPaymentProvider() === null, true, "Payment provider gate changed");
  assert.equal(configuredPaymentRuntime() === null, true, "Private runtime gate changed");
  const request = new Request("https://test.invalid/", {method:"POST"});
  const response = await POST(request, {params:Promise.resolve({accountId:"00000000-0000-4000-8000-000000000000"})});
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{accepted:false});
  assert.match(response.headers.get("cache-control") ?? "",/no-store/);
  console.log("External processing blocked. No configured provider or runtime. Webhook returned 503 and accepted nothing.");
}
void check().catch(()=>{ console.error("Payment gate check failed. Stop and review configuration."); process.exitCode=1; });
