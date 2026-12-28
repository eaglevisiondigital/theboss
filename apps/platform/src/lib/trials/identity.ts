import { createHash } from "node:crypto";

// Fixture IDs, never a resolver for real accounts. Auth, account and person IDs
// are separate, stable namespaces. Signup is not an identity creation operation.
export function personId(name: string) {
  const key = createHash("sha256").update("boss:synthetic:75:" + name).digest("hex");
  return [key.slice(0, 8), key.slice(8, 12), "4" + key.slice(13, 16), "b" + key.slice(17, 20), key.slice(20, 32)].join("-");
}
