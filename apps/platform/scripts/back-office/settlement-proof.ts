import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import type { SettlementReport } from "../../src/lib/back-office/books";

// Load only the synthetic projection before the proof rolls back. No remote client.
export async function settlementProof() {
  const db = new PGlite();
  try {
    await db.exec("create schema boss_private; create role anon; create role authenticated; create role service_role;");
    await db.exec(readFileSync("../../supabase/preview/j132.sql","utf8"));
    const results = await db.exec(readFileSync("../../supabase/tests/preview/j132.sql","utf8"));
    const report = results.flatMap(result => result.rows)[0] as {district: SettlementReport; other: SettlementReport};
    const after = await db.query("select entry from boss_private.j132_entries");
    if (!report?.district || after.rows.length) throw Error("Settlement proof incomplete.");
    return report;
  } finally { await db.close(); }
}
