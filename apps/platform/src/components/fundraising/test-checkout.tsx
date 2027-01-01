"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BoardTile } from "@/lib/money-board/contracts";

export function TestCheckout({ path, tile }: { path: string; tile?: BoardTile }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function confirm(id: string) {
    setBusy(true);
    try {
      const response = await fetch(`/fundraise/${path}/test-checkout`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "test", tile: id }),
      });
      const result = await response.json();
      if (!response.ok || result?.mode !== "test" || result.status !== "confirmed" ||
        result.tile !== id || result.amount_minor !== 500 || result.currency !== "USD" || !result.evidence)
        throw new Error();
      setMessage(`TEST payment confirmed · $5.00 · Receipt ${result.evidence}`);
      router.refresh();
    } catch {
      setMessage("Unable to verify the TEST payment. Refresh to check the board before retrying.");
    } finally { setBusy(false); }
  }
  return <section className="panel stack">
    <h2>Supporter checkout · TEST</h2>
    <p>Tile 5 · $5.00 USD. This simulation uses no real money.</p>
    {tile?.amount_minor === 500 && (tile.state === "available" || tile.state === "claimed") &&
      <button className="button button-primary" disabled={busy} onClick={() => confirm(tile.id)}>
        {busy ? "Checking…" : tile.state === "claimed" ? "View TEST receipt" : "Confirm $5.00 TEST payment"}
      </button>}
    <p role="status">{message}</p>
  </section>;
}
