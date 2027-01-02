import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { readSink, runOutbox } from "../scripts/test-outbox";

test("worker respects audience, consent and timing, then the sink observes the rendered message once", async () => {
  const db = new PGlite();
  try {
    await db.exec("create schema boss_private; create role anon; create role authenticated; create role service_role;");
    await db.exec(readFileSync("../../supabase/preview/j116.sql","utf8"));
    await db.exec(readFileSync("../../supabase/tests/preview/j116.sql","utf8"));
    await db.exec(`insert into boss_private.j116_queue(audience,opted_in,due) values
      ('synthetic-adult',true,now()),('synthetic-adult',false,now()),('excluded',true,now()),
      ('synthetic-adult',true,now()+interval '1 day')`);
    const run = (sql:string,params:string[])=>db.query<Record<string,unknown>>(sql,params);
    assert.deepEqual((await runOutbox(run)).map(row=>row.status).sort(),["sent","suppressed","suppressed"]);
    assert.deepEqual(await runOutbox(run),[]);
    const {rows} = await run("select body,received_at from boss_private.j116_sink",[]);
    assert.equal(rows.length,1);
    assert.match(String(rows[0].body),/practice schedule/);
    assert.equal(rows[0].received_at,null);
    assert.deepEqual(await readSink(run),{received:1});
    assert.deepEqual(await readSink(run),{received:0});
  } finally { await db.close(); }
});
