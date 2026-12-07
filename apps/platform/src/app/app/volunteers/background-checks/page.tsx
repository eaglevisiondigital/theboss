import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/coordination/input";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Choice = { id: string; label: string };
type CheckData = {
  people: Choice[];
  roles: Choice[];
  policies: { kind: "coach" | "volunteer"; scope_id: string; provider: string }[];
  outcomes: { kind: "coach" | "volunteer"; person_id: string; status: string; provider: string }[];
};

function location(organizationId: string) {
  return `/app/volunteers/background-checks?org=${organizationId}`;
}

async function save(form: FormData) {
  "use server";
  const organizationId = form.get("organization_id");
  if (!uuid(organizationId)) notFound();
  const path = location(organizationId);
  await requireSession(path);
  const operation = form.get("operation"), kind = form.get("kind");
  if ((operation !== "policy.set" && operation !== "outcome.set") || (kind !== "coach" && kind !== "volunteer")) notFound();
  const client = await createClient();
  const { error } = await client.rpc("boss_engage_checks", {
    p_command: {
      organization_id: organizationId, operation, kind,
      scope_id: kind === "coach" ? organizationId : String(form.get("scope_id") ?? "") || undefined,
      provider: String(form.get("provider") ?? ""),
      person_id: String(form.get("person_id") ?? "") || undefined,
      status: String(form.get("status") ?? ""),
    },
  });
  const state = error?.code === "PT409" ? "in-use" : error ? "error" : "saved";
  redirect(`${path}&state=${state}`);
}

export default async function BackgroundChecks({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { org, state } = await searchParams;
  if (!uuid(org)) notFound();
  await requireSession(location(org));
  const client = await createClient();
  const result = await client.rpc("boss_engage_checks", { p_command: { operation: "read", organization_id: org } });
  if (result.error?.code === "PT403" || result.error?.code === "PT401") notFound();
  const data = result.data as CheckData | null;
  if (result.error || !data) return <p role="status">Background checks are temporarily unavailable.</p>;
  const notice = state === "saved" ? "Background check settings saved." :
    state === "in-use" ? "Clear or end any existing assignments that would be affected, then try again." :
    state === "error" ? "The change was rejected. Review the details and your permissions." : "";
  return <div className="coordination-console">
    <Link href={`/app/volunteers?org=${org}&view=manage`}>Back to Volunteers</Link>
    <div className="page-heading"><h1>Background checks</h1>
      <p>Use your organization’s provider to run checks, then record the outcome here. Assignments requiring a check open after clearance.</p>
    </div>
    {notice && <p className="form-notice" role="status">{notice}</p>}
    <section className="coordination-card">
      <h2>Required checks</h2>
      <p>Enter a provider to require checks. Clear the provider field to remove that requirement.</p>
      <form className="coordination-fields" action={save}>
        <input type="hidden" name="organization_id" value={org} />
        <input type="hidden" name="operation" value="policy.set" />
        <input type="hidden" name="kind" value="coach" />
        <label className="form-field"><span>Coach check provider</span><input name="provider" maxLength={120} defaultValue={data.policies.find(policy => policy.kind === "coach")?.provider} /></label>
        <button className="button button-primary" type="submit">Save coach requirement</button>
      </form>
      {data.roles.map(role => <form className="coordination-fields" action={save} key={role.id}>
        <input type="hidden" name="organization_id" value={org} />
        <input type="hidden" name="operation" value="policy.set" />
        <input type="hidden" name="kind" value="volunteer" />
        <input type="hidden" name="scope_id" value={role.id} />
        <label className="form-field"><span>{role.label} check provider</span><input name="provider" maxLength={120} defaultValue={data.policies.find(policy => policy.scope_id === role.id)?.provider} /></label>
        <button className="button button-outline" type="submit">Save requirement</button>
      </form>)}
    </section>
    <section className="coordination-card">
      <h2>Record a provider outcome</h2>
      <form className="coordination-fields" action={save}>
        <input type="hidden" name="organization_id" value={org} />
        <input type="hidden" name="operation" value="outcome.set" />
        <label className="form-field"><span>Person</span><select name="person_id" required defaultValue=""><option value="">Choose a person</option>{data.people.map(person => <option value={person.id} key={person.id}>{person.label}</option>)}</select></label>
        <label className="form-field"><span>Role type</span><select name="kind"><option value="coach">Coach</option><option value="volunteer">Volunteer</option></select></label>
        <label className="form-field"><span>Provider</span><input name="provider" maxLength={120} defaultValue={data.policies[0]?.provider} required /></label>
        <label className="form-field"><span>Status</span><select name="status"><option value="pending">Pending</option><option value="cleared">Cleared</option><option value="not_cleared">Not cleared</option><option value="revoked">Revoked</option></select></label>
        <button className="button button-primary" type="submit">Save outcome</button>
      </form>
      {data.outcomes.length > 0 && <ul>{data.outcomes.map(outcome => <li key={`${outcome.person_id}:${outcome.kind}:${outcome.provider}`}>
        {data.people.find(person => person.id === outcome.person_id)?.label ?? "Former member"} · {outcome.kind} · {outcome.provider} · {outcome.status.replace("_", " ")}
      </li>)}</ul>}
    </section>
  </div>;
}
