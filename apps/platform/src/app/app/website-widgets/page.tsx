import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/coordination/input";
import type { WidgetKind } from "@/lib/engage/widget";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type WidgetSetup = {
  widgets: { id: string; kind: WidgetKind; origin: string }[];
};

function location(org: string) { return `/app/website-widgets?org=${org}`; }

async function revoke(form: FormData) {
  "use server";
  const org = form.get("organization_id");
  const widgetId = form.get("widget_id");
  if (!uuid(org) || !uuid(widgetId)) notFound();
  await requireSession(location(org));
  const client = await createClient();
  const { error } = await client.rpc("boss_engage_widget_admin", { p_command: {
    organization_id: org, operation: "revoke", widget_id: widgetId,
  } });
  redirect(`${location(org)}&state=${error ? "invalid" : "saved"}`);
}

export default async function WebsiteWidgets({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { org, state } = await searchParams;
  if (!uuid(org)) notFound();
  await requireSession(location(org));
  const client = await createClient();
  const result = await client.rpc("boss_engage_widget_admin", { p_command: { operation: "read", organization_id: org } });
  if (result.error?.code === "PT403" || result.error?.code === "PT401") notFound();
  const data = result.data as WidgetSetup | null;
  if (!data || result.error) return <p role="status">Website widgets are temporarily unavailable.</p>;
  return <div className="coordination-console">
    <Link href={`/app/organizations?org=${org}`}>Back to Organizations</Link>
    <div className="page-heading"><h1>Website widgets</h1>
      <p>Website embeds are unavailable. You can still revoke existing widgets.</p>
    </div>
    {state && <p role="status" className="form-notice">{state === "saved" ? "Widget revoked." : "The widget could not be revoked."}</p>}
    <section className="coordination-card"><h2>Published widgets</h2>
      {data.widgets.length ? <ul>{data.widgets.map(widget => <li key={widget.id}>
        <h3>{widget.kind}</h3><p>{widget.origin}</p>
        <form action={revoke}>
          <input type="hidden" name="organization_id" value={org} />
          <input type="hidden" name="widget_id" value={widget.id} />
          <button className="button button-outline" type="submit">Revoke widget</button>
        </form>
      </li>)}</ul> : <p>No published widgets.</p>}
    </section>
  </div>;
}
