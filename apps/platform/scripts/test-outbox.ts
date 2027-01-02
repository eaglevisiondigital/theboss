// Manual preview worker. No SMTP transport, provider token or arbitrary recipient.
import { Client } from "pg";
import { pathToFileURL } from "node:url";
import { renderNotificationEmail, stableDeliveryKey } from "../src/lib/notifications/templates";
import { stagingProject } from "../src/lib/portal-review";

type Run = (sql: string, params: string[]) => Promise<{rows: Record<string,unknown>[]}>;

export async function runOutbox(run: Run) {
  const pending = await run("select id from boss_private.j116_queue where status='queued' and due<=clock_timestamp() order by due,id limit 50", []);
  const template = renderNotificationEmail({
    title: "BOSS test reminder", summary: "Your practice schedule has changed. Check the time before you leave.",
    destination: "/app/calendar?org=ab77c499-33b5-4a51-8e39-1fe74d12c5d2&event=ba458084-ea82-4814-8c2a-859166610d42",
  }, "https://boss.example.invalid");
  const results = [];
  for (const job of pending.rows) {
    const id = String(job.id);
    const key = stableDeliveryKey(id);
    const {rows} = await run("select boss_private.j116_dispatch($1,$2,$3,$4) as status",
      [id, "inbox@boss.example.invalid", template.subject, template.html]);
    results.push({ key, status: rows[0].status });
  }
  return results;
}

export async function readSink(run: Run) {
  const messages = await run("select delivery_id, provider_ref, body from boss_private.j116_sink where received_at is null order by accepted_at limit 50", []);
  let received = 0;
  for (const message of messages.rows) {
    if (!String(message.body).includes("BOSS test reminder")) throw Error("Unexpected test envelope");
    const result = await run("select boss_private.j116_receive($1,$2,'delivered') as ok",
      [String(message.delivery_id),String(message.provider_ref)]);
    if (result.rows[0].ok === true) received++;
  }
  return {received};
}

async function main() {
  const mode = process.argv[2];
  if (!["dispatch","receive"].includes(mode)) throw Error("Choose dispatch or receive.");
  if (!process.env.BOSS_TEST_DB_PASSWORD) throw Error("TEST database access required.");
  const client = new Client({
    host: `db.${stagingProject}.supabase.co`, database: "postgres", user: "postgres",
    port: 5432, ssl: {rejectUnauthorized:true}, password:process.env.BOSS_TEST_DB_PASSWORD,
  });
  await client.connect();
  try {
    const run: Run = (sql,params)=>client.query(sql,params);
    console.log(mode === "dispatch" ? await runOutbox(run) : await readSink(run));
  } finally { await client.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(()=>{ console.error("Test outbox unavailable."); process.exitCode=1; });
}
