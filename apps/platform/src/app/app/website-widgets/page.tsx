import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { uuid } from "@/lib/coordination/input";
import { widgetKinds, widgetOrigin, type WidgetKind } from "@/lib/engage/widget";
import { getServerEnvironment } from "@/lib/env/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

type Choice = { id: string; label: string };
type WidgetSetup = {
  schedule_enabled: boolean;
  standings: Choice[];
  registrations: Choice[];
  widgets: { id: string; kind: WidgetKind; origin: string }[];
};

function location(org: string) { return `/app/website-widgets?org=${org}`; }

async function save(form: FormData) {
  "use server";
  const org = form.get("organization_id"), op = form.get("operation");
  if (!uuid(org) || (op !== "publish" && op !== "revoke")) notFound();
  await requireSession(location(org));
  const client = await createClient();
  const resource = form.get("resource"), requestedOrigin = form.get("origin");
  const [kind, source] = typeof resource === "string" ? resource.split(":") : [];
  const origin = widgetOrigin(requestedOrigin);
  if (op === "publish" && (!origin || !widgetKinds.some(choice => choice === kind) || (kind !== "schedule" && !uuid(source)))) {
    redirect(`${location(org)}&state=invalid`);
  }
  const { error } = await client.rpc("boss_engage_widget_admin", { p_command: {
    organization_id: org, operation: op, kind, origin, source_id: source, widget_id: String(form.get("widget_id") ?? ""),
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
  const platformOrigin = getServerEnvironment().platformOrigin ?? "http://localhost:3000";
  return <div className="coordination-console">
    <Link href={`/app/organizations?org=${org}`}>Back to Organizations</Link>
    <div className="page-heading"><h1>Website widgets</h1>
      <p>Embed your public schedule, public-team standings or an open organization registration on your website.</p>
    </div>
    {state && <p role="status" className="form-notice">{state === "saved" ? "Widget settings saved." : "The widget could not be saved. Check the resource and website origin."}</p>}
    <section className="coordination-card"><h2>Publish a widget</h2>
      <form action={save} className="coordination-fields">
        <input type="hidden" name="organization_id" value={org} />
        <input type="hidden" name="operation" value="publish" />
        <label className="form-field"><span>Content</span><select name="resource" defaultValue="" required>
          <option value="">Choose content</option>
          {data.schedule_enabled && <option value="schedule">Public schedule</option>}
          {data.standings.map(item => <option key={item.id} value={`standings:${item.id}`}>Standings · {item.label}</option>)}
          {data.registrations.map(item => <option key={item.id} value={`registration:${item.id}`}>Registration · {item.label}</option>)}
        </select></label>
        <label className="form-field"><span>Website origin</span><input type="url" name="origin" placeholder="https://sports.example.org" required /></label>
        <button className="button button-primary" type="submit">Publish widget</button>
      </form>
    </section>
    <section className="coordination-card"><h2>Published widgets</h2>
      {data.widgets.length ? <ul>{data.widgets.map(widget => <li key={widget.id}>
        <h3>{widget.kind}</h3><p>{widget.origin}</p>
        <label className="form-field"><span>Embed code</span><textarea readOnly rows={3} value={`<iframe title="BOSS ${widget.kind}" src="${platformOrigin}/widgets/engage/${widget.id}" loading="lazy" width="100%" height="440"></iframe>`} /></label>
        <form action={save}>
          <input type="hidden" name="organization_id" value={org} />
          <input type="hidden" name="operation" value="revoke" />
          <input type="hidden" name="widget_id" value={widget.id} />
          <button className="button button-outline" type="submit">Revoke widget</button>
        </form>
      </li>)}</ul> : <p>No published widgets.</p>}
    </section>
  </div>;
}
