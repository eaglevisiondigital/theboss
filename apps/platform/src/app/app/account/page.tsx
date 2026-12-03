import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { loadAdminView } from "@/lib/admin/data";
import { AdminConsole } from "@/components/admin/console";
import { deletionRequestPath } from "@/lib/account/deletion-request";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  await requireSession("/app/account");

  return <>
    <AdminConsole view="account" data={await loadAdminView("account")} />
    <nav className="admin-section" aria-label="Shared account settings">
      <Link href={deletionRequestPath}>Account deletion request</Link>
      <Link href="/app/account/guardian-email">Guardian email and consent</Link>
      <Link href="/app/invitations">Invitation preferences and access</Link>
      <Link href="/app/media">Private photos and media</Link>
    </nav>
  </>;
}
