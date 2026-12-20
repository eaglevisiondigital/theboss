// Trusted server configuration only. The scanner reads the immutable object by
// name and computes its own SHA-256. No browser verdict or signing key is used.
export type ScanRequest = Readonly<{ bucket: string; path: string; nonce: string }>;
type Verdict = "clean" | "blocked";
type Attestation = { verdict: Verdict; sha256: string; signature: Uint8Array };
export type Scanner = Readonly<{
  verificationKey: CryptoKey;
  inspect(request: ScanRequest): Promise<Attestation | null>;
}>;

export async function fileHash(bytes: Uint8Array) {
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export function scanPayload(request: ScanRequest, sha256: string, verdict: Verdict) {
  return new TextEncoder().encode(JSON.stringify([
    "BOSS private scan v1", request.bucket, request.path, request.nonce, sha256, verdict,
  ]));
}

export async function inspectFile(scanner: Scanner | undefined, bucket: string, path: string) {
  if (!scanner) return null;
  const request = Object.freeze({ bucket, path, nonce: crypto.randomUUID() });
  try {
    const key = scanner.verificationKey;
    if (key.type !== "public" || key.algorithm.name !== "Ed25519") return null;
    const result = await scanner.inspect(request);
    if (!result) return null;
    const { sha256, verdict, signature } = result;
    if (typeof sha256 !== "string" || !/^[a-f0-9]{64}$/.test(sha256) ||
        (verdict !== "clean" && verdict !== "blocked") || !(signature instanceof Uint8Array)) return null;
    const verified = await crypto.subtle.verify("Ed25519", key, new Uint8Array(signature),
      scanPayload(request, sha256, verdict));
    return verified ? { sha256, verdict } : null;
  } catch {
    // Neither scanner failures nor private object names belong in user messages.
    return null;
  }
}
