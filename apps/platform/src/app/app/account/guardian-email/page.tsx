import type { Metadata } from "next";
import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import {
  guardianConsentFields, guardianEmailPath, readGuardianConsentChoices, type GuardianEmailRpc,
} from "@/lib/auth/guardian-email";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Guardian email & consent" };

export default async function GuardianEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireSession(guardianEmailPath);
  const params = await searchParams;
  const client = await createClient() as unknown as GuardianEmailRpc;
  const { data, error } = await client.rpc("boss_guardian_email", { p_action: "read" });
  const choices = error ? null : readGuardianConsentChoices(data);

  return (
    <section aria-labelledby="guardian-email-heading" className="registration-section">
      <h1 id="guardian-email-heading">Guardian email &amp; consent</h1>
      {choices ? (
        <>
          <p>Use your Boss account to manage enrollment and communication choices separately. Guardian access is verified through the existing family process.</p>
          {params.result === "saved" && <p role="status">Your choices were saved.</p>}
          {params.result === "invalid" && <p role="alert">Your choices could not be saved. Please try again.</p>}
          <form action="/app/account/guardian-email/save" method="post" className="registration-fields">
            <input type="hidden" name="request_id" value={crypto.randomUUID()} />
            <fieldset>
              <legend>Consent choices</legend>
              {Object.entries(guardianConsentFields).map(([name, label]) => (
                <div key={name}>
                  <label>
                    <input type="checkbox" name={name} value="yes" defaultChecked={choices[name as keyof typeof choices]} />{" "}
                    {label}
                  </label>
                </div>
              ))}
            </fieldset>
            <button type="submit" className="button button-primary">Save choices</button>
          </form>
        </>
      ) : <p>To record consent, <Link href="/login#guardian-email">verify your email address</Link>.</p>}
      <p><Link href="/app/account">Go to your account</Link></p>
    </section>
  );
}
