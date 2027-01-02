import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test, { before } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

const account = "00000000-0000-4000-8000-000000000001";
const child = "00000000-0000-4000-8000-000000000002";
const router: AppRouterInstance = { bfcacheId: "child-test", back() {}, forward() {}, refresh() {}, push() {}, replace() {}, prefetch() {} };
const list = { accounts: [{ account, child, name: "Casey" }] };
const ledger = {
  account, child, currency: "USD", balance: 123456, from: "2026-12-01", until: "2027-12-01",
  entries: [{ label: "TEST grant", amount: 123461, posted: "2026-12-01" },
    { label: "TEST debit", amount: -5, posted: "2026-12-02" }],
  fees: [{ label: "TEST registration", amount: 1200, id: "registration" }],
};

// Route just the server dependencies to this file's synthetic review and RPC.
export const integratedReview = () => true;
export const createClient = async () => ({
  async rpc(name: string, { command }: { command: { action: string } }) {
    assert.equal(name, "boss_child_ledger");
    if (command.action === "list") return { data: list };
    assert.deepEqual(command, { action: "read", account, child });
    return { data: ledger };
  },
});

let ChildWallet: typeof import("../src/components/boss-bucks/child-wallet").ChildWallet;
before(async () => {
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === "@/lib/portal-review" || specifier === "@/lib/supabase/server")
        return { url: import.meta.url, shortCircuit: true };
      return next(specifier, context);
    },
  });
  try {
    ({ ChildWallet } = await import("../src/components/boss-bucks/child-wallet"));
  } finally {
    hooks.deregister();
  }
});

async function render(selection: { account?: string; child?: string }) {
  return renderToStaticMarkup(createElement(AppRouterContext.Provider, { value: router }, await ChildWallet(selection)));
}

test("child balance, signed activity and fee button raise only the dollar sign", async () => {
  const html = await render({ account, child });
  const text = html.replace(/<[^>]*>/g, "");
  assert.ok(text.includes("Available balance $1,234.56"));
  assert.ok(text.includes("Only this child’s credits can cover their TEST fees."));
  assert.ok(text.includes("TEST grant · $1,234.61"));
  assert.ok(text.includes("TEST debit · -$0.05"));
  assert.ok(text.includes("Apply $12.00 to TEST registration"));
  assert.equal(html.match(/<sup style="font-size:0\.5em;line-height:0;vertical-align:super">\$<\/sup>/g)?.length, 4);
});

test("the picker excludes checkout session IDs and shows no amounts or fee buttons without a matching account", async () => {
  const checkoutSession = "cs_test_child_wallet_123";
  for (const input of [{}, { child, account: child }, { child, account: checkoutSession }]) {
    const html = await render(input);
    assert.match(html, /Select a child/);
    assert.ok(html.includes(`?child=${child}&amp;account=${account}`));
    assert.ok(!html.includes(checkoutSession));
    assert.doesNotMatch(html, /\$|<button|TEST grant/);
  }
});
