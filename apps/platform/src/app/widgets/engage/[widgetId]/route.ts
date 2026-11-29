import { createClient } from "@supabase/supabase-js";
import { uuid } from "@/lib/coordination/input";
import { getPublicEnvironment } from "@/lib/env/public";
import { renderWidget } from "@/lib/engage/widget";
import type { Database } from "@/lib/supabase/database.types";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ widgetId: string }> }) {
  const { widgetId } = await params;
  if (!uuid(widgetId)) return renderWidget(null);
  try {
    const environment = getPublicEnvironment();
    const client = createClient<Database>(environment.supabaseUrl, environment.supabasePublishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    const { data, error } = await client.rpc("boss_engage_widget_public", { p_widget: widgetId });
    return renderWidget(error ? null : data);
  } catch {
    return renderWidget(null);
  }
}
