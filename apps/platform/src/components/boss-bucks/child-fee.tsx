"use client";
import { type ReactNode, useState } from "react";
import { useRouter } from "next/navigation";

export function ChildFee({ account, child, fee, children }: { account:string; child:string; fee:string; children:ReactNode }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  async function apply() {
    setMessage("Checking…");
    try {
      const response = await fetch("/api/child-ledger", { method:"POST", headers:{"Content-Type":"application/json"},
        body: JSON.stringify({ account, child, fee }) });
      if (response.ok) { setMessage("Recorded."); router.refresh(); }
      else setMessage(response.status === 409 ? "Insufficient funds for this child." : "Fee unavailable.");
    } catch { setMessage("Unable to confirm. Refresh to check the ledger."); }
  }
  return <div><button type="button" className="button button-outline" disabled={message==="Checking…"} onClick={apply}>
    <span style={{ font: "inherit" }}>{children}</span>
  </button>
    <p role="status">{message}</p></div>;
}
