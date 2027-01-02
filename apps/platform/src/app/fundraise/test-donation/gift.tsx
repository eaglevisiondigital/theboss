"use client";
import { useState } from "react";
import { cents } from "@/lib/fundraising/test-gift";

export default function Gift() {
  const [value, edit] = useState("25");
  const [request, review] = useState("");
  const [busy, wait] = useState(false);
  const [error, report] = useState("");
  const [receipt, show] = useState("");
  const [reversed, reverse] = useState(false);
  const amount = cents(value);
  const label = amount && "$" + (amount / 100).toFixed(2);

  async function submit() {
    if (!amount || !request || busy) return;
    wait(true);
    report("");
    try {
      const response = await fetch("/fundraise/test-donation/record", {
        method: "POST", headers: {"Content-Type":"application/json"},
        body: JSON.stringify({request, value, mode:"test", action: receipt ? "reverse" : "confirm"}),
      });
      const result = await response.json();
      if (!response.ok || result?.mode !== "test" || result.currency !== "USD" ||
          result.amount_minor !== amount || typeof result.receipt !== "string" ||
          !["simulated","reversed"].includes(result.status) ||
          (receipt && (receipt !== result.receipt || result.status !== "reversed"))) throw Error();
      show(result.receipt);
      reverse(result.status === "reversed");
    } catch {
      report("We could not verify your test gift. Retry here with the same request.");
    } finally { wait(false); }
  }

  return <section className="stack">
    {!request ? <>
      <label htmlFor="gift">Amount in US dollars</label>
      <input id="gift" inputMode="decimal" value={value} onChange={e=>edit(e.target.value)} />
      {!amount && <p role="alert">Enter $0.01 to $10,000.00 with up to two decimal places.</p>}
      <button className="primary" disabled={!amount} onClick={()=>review(crypto.randomUUID())}>Review donation</button>
    </> : <>
      <h2>{reversed ? "Test gift reversed" : receipt ? "Test gift recorded" : "Review your gift"} · {label}</h2>
      {receipt && <p style={{overflowWrap:"anywhere"}}>Test receipt {receipt}</p>}
      {!reversed && <button className="primary" disabled={busy} onClick={submit}>
        {busy ? "Checking…" : receipt ? "Reverse test gift" : "Confirm test donation"}
      </button>}
      {!error && !busy && <button className="jump-toggle" onClick={()=>{review(""); show(""); reverse(false);}}>
        {receipt ? "Start another gift" : "Change amount"}
      </button>}
    </>}
    <p role="status">{error}</p>
  </section>;
}
