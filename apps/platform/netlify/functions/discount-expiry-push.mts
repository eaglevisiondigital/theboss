import { runExpiryPush } from "../../src/lib/discounts/expiry-push";

declare const Netlify: { env: { get(name: string): string | undefined } };

export default async function discountExpiryPush() {
  try {
    const processed = await runExpiryPush(name => Netlify.env.get(name));
    return processed === null ? new Response(null, { status: 204 }) : Response.json({ processed });
  } catch {
    console.error("Discounts expiry push worker failed.");
    return new Response(null, { status: 503 });
  }
}

// Every five minutes in UTC, with one receipt per subscription and cadence slot.
export const config = { schedule: "*/5 * * * *" };
