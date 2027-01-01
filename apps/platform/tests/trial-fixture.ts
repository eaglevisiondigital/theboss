import { after, type TestContext } from "node:test";
import { openPortal, seedPeople } from "../scripts/back-office/accounts";
import { schema } from "../scripts/back-office/schema";

let engine: ReturnType<typeof openPortal> | undefined;
after(async () => { if (engine) await (await engine).close(); });

// Each test starts from an empty set of pre-existing TEST people.
export async function testDatabase(t: TestContext, names: string[]) {
  const db = await (engine ??= openPortal(schema(), { people: [] }));
  await db.exec("begin");
  t.after(async () => { await db.exec("rollback"); });
  await seedPeople(db, names);
  return db;
}
