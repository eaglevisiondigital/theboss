import { fileHash, scanPayload, type Scanner } from "../src/lib/privacy/scanner";

// Synthetic object bytes supplied independently of the caller's upload digest.
export async function fixtureScanner(bytes: Uint8Array, verdict: "clean" | "blocked" = "clean"): Promise<Scanner> {
  const { publicKey, privateKey } = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]) as CryptoKeyPair;
  return {
    verificationKey: publicKey,
    async inspect(request) {
      const sha256 = await fileHash(bytes);
      const signature = await crypto.subtle.sign("Ed25519", privateKey, scanPayload(request, sha256, verdict));
      return { sha256, verdict, signature: new Uint8Array(signature) };
    },
  };
}
