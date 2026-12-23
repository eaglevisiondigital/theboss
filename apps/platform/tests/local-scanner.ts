import { spawnSync } from "node:child_process";
import { objectScanner } from "../src/lib/privacy/object-scanner";

// Harmless test signature. No live bucket, key or antivirus database is used.
export const BLOCKED_MARKER = "BOSS-SYNTHETIC-SCAN-BLOCK-TEST";

// Opt-in integration run. Only fixture bytes go to stdin. There is no
// filesystem mount, network, signature download or fallback after an error.
async function scanFixture(bytes: Uint8Array) {
  if (process.env.BOSS_TEST_CLAMAV !== "1") return Buffer.from(bytes).includes(BLOCKED_MARKER) ? "blocked" : "clean";
  const result = spawnSync("docker", [
    "--host=unix:///var/run/docker.sock", "run", "--pull=never", "--rm", "-i", "--network=none",
    "--read-only", "--user=clamav", "--cap-drop=ALL", "--security-opt=no-new-privileges",
    "--tmpfs=/tmp:rw,noexec,nosuid,nodev,mode=1777", "--entrypoint=sh",
    "clamav/clamav@sha256:ee425afd8686954aa1cb6588d92d38ede7b26323e8a1c16b4a9fa1d05032463a",
    "-ec", 'printf "%s\\n" "$1" > /tmp/local.ndb && exec clamscan -d /tmp/local.ndb --no-summary -',
    "scan", "Boss.Test:0:*:" + Buffer.from(BLOCKED_MARKER).toString("hex"),
  ], { input: bytes, encoding: "utf8", timeout: 30_000 });
  if (result.status === 0 && result.stdout.trim() === "stdin: OK") return "clean";
  if (result.status === 1 && result.stdout.trim() === "stdin: Boss.Test.UNOFFICIAL FOUND") return "blocked";
  return null;
}

export async function localScanner(
  read: Parameters<typeof objectScanner>[0],
  scan: Parameters<typeof objectScanner>[1] = scanFixture,
) {
  const keys = await crypto.subtle.generateKey("Ed25519", false, ["sign", "verify"]) as CryptoKeyPair;
  return objectScanner(read, scan, keys);
}
