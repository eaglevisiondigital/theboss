import type { Metadata } from "next";
import Link from "next/link";
import { DeletionRequestPanel } from "@/components/account/deletion-request";
import { decodeDeletionRequest, deletionRequestPath, type DeletionRpc } from "@/lib/account/deletion-request";
import { requireSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account deletion request" };

export default async function DeletionRequestPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(deletionRequestPath);
  const { notice } = await searchParams;
  const client = await createClient() as unknown as DeletionRpc;
  const result = await client.rpc("boss_account_deletion_request", { p_action: "read" });
  const data = result.error ? null : decodeDeletionRequest(result.data);
  return <>
    <Link href="/app/account">Account</Link>
    <DeletionRequestPanel request={data?.request ?? null} unavailable={data === null || notice === "unavailable"}
      invalid={notice === "invalid"} />
  </>;
}
