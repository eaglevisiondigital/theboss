import type { Metadata } from "next";
import Link from "next/link";
import { PublicHeader } from "@/components/public-header";
import { discountsPath } from "@/lib/discounts/discovery";

export const metadata: Metadata = { title: "Boss Bucks Account" };

export default function BossBucksAccountPage() {
  return (
    <div className="public-page">
      <PublicHeader showSignIn={false} />
      <main id="main-content" className="container recovery-main">
        <p className="eyebrow">
          <span className="eyebrow-mark" aria-hidden="true" />
          Boss Bucks Discounts
        </p>
        <h1>Boss Bucks Account</h1>
        <p>
          Review your discount membership and access your Boss Wallet for
          eligible fundraising credits.
        </p>
        <div className="recovery-actions">
          <Link className="button button-primary" href={`${discountsPath}?surface=account`}>
            Open your account
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
