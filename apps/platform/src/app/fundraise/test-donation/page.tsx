import { notFound } from "next/navigation";
import { getVerifiedIdentity } from "@/lib/auth/verified-identity";
import { testSupporter } from "@/lib/portal-review";
import { createClient } from "@/lib/supabase/server";
import { giftPreview } from "@/lib/fundraising/test-gift";
import "@/components/money-board/approved.css";
import Gift from "./gift";

export const dynamic = "force-dynamic";

export default async function Donation() {
  if (!giftPreview() || (await getVerifiedIdentity(await createClient()))?.subject !== testSupporter) notFound();
  return <div className="money-board">
    <div className="preview-ribbon">BOSS · TEST ONLY</div>
    <main id="main-content" style={{maxWidth: 600, paddingBlock: 48}}>
      <h1>General <span style={{color:"var(--orange)"}}>donation</span></h1>
      <p>Practice a one-time gift to the BOSS test fund. No money moves and campaign totals stay the same.</p>
      <Gift />
    </main>
  </div>;
}
