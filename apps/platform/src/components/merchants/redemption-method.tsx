"use client";

import { useState } from "react";
import type { MerchantRedemptionMethod } from "@/lib/merchants/redemption";
import { formText, type Act } from "./shared";

export function MerchantRedemptionSettings({ merchantId, version, method, act, busy }: {
  merchantId: string;
  version: number;
  method?: MerchantRedemptionMethod;
  act: Act;
  busy: boolean;
}) {
  const [kind, setKind] = useState(method?.kind ?? "");
  const [code, setCode] = useState(method && "code" in method ? method.code : "");
  const usesCode = kind !== "" && kind !== "honor";

  return (
    <details className="merchant-panel">
      <summary>Merchant redemption method</summary>
      <form className="merchant-form" action={async form => {
        await act("merchant.edit", {
          merchant_id: merchantId,
          expected_version: version,
          redemption_method: formText(form, "redemption_method"),
          ...(usesCode ? { redemption_code: code } : {}),
        });
      }}>
        <label>How members redeem your offers
          <select name="redemption_method" value={kind} onChange={event => setKind(event.target.value)} required>
            <option value="" disabled>Select a redemption method</option>
            <option value="text">Letters only</option>
            <option value="numeric">Digits only</option>
            <option value="mixed">Letters and digits</option>
            <option value="honor">Honor offer without a code</option>
          </select>
        </label>
        {usesCode && (
          <label>Short offer code
            <input name="redemption_code" value={code} onChange={event => setCode(event.target.value)}
              inputMode={kind === "numeric" ? "numeric" : "text"} autoComplete="off"
              spellCheck={false} maxLength={32} required />
          </label>
        )}
        <p>Eligible members see this method when they prepare to redeem an offer.</p>
        <button disabled={busy} className="button button-outline">Save redemption method</button>
      </form>
    </details>
  );
}

export function MerchantRedemptionInstructions({ method }: { method: MerchantRedemptionMethod }) {
  if (method.kind === "honor") return <p>Show this offer to the merchant. The merchant honors the offer without a code.</p>;
  return <p>Give the merchant this offer code <strong>{method.code}</strong>.</p>;
}
