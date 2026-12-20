import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createECDH, createPublicKey, randomBytes, randomUUID, verify, type ECDH } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import https from "node:https";
import { createRequire } from "node:module";
import test from "node:test";
import { runInNewContext } from "node:vm";
import webPush from "web-push";
import { parseExpirySubscription, runExpiryPush } from "../src/lib/discounts/expiry-push";

// Reuse the content encoding library pinned with web-push to read the test device's message.
const platform = createRequire(import.meta.url);
const ece = createRequire(platform.resolve("web-push"))("http_ece") as {
  decrypt: (body: Buffer, options: { version: string; privateKey: ECDH; authSecret: Buffer }) => Buffer;
};

function verifyVapid(header: string, publicKey: string, origin: string) {
  const match = /^vapid t=([^,]+), k=(.+)$/.exec(header);
  assert.ok(match);
  assert.equal(match[2], publicKey);
  const [algorithm, claims, signature] = match[1].split(".");
  const point = Buffer.from(publicKey, "base64url");
  const key = createPublicKey({
    format: "jwk",
    key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") },
  });
  assert.ok(verify("sha256", Buffer.from(algorithm + "." + claims), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(signature, "base64url")));
  const payload = JSON.parse(Buffer.from(claims, "base64url").toString());
  assert.equal(payload.aud, origin);
  assert.equal(payload.sub, "https://theboss.biz");
  assert.ok(payload.exp > Date.now() / 1000);
}

test("W1-L239 loopback receives each of eight signed reminders once and opens the Discounts account", async t => {
  const device = createECDH("prime256v1");
  const authSecret = randomBytes(16);
  const endpoint = new URL("https://updates.push.services.mozilla.com/synthetic-device");
  const subscription = parseExpirySubscription({
    operation: "subscribe", endpoint: endpoint.href,
    publicKey: device.generateKeys().toString("base64url"), authSecret: authSecret.toString("base64url"),
  });
  assert.ok(subscription);

  const vapid = webPush.generateVAPIDKeys();
  const project = "a".repeat(20);
  const origin = `https://${project}.supabase.co`;
  const claims = { iss: origin + "/auth/v1", role: "boss_discounts_push_worker", exp: Math.floor(Date.now() / 1000) + 600 };
  const token = "e30." + Buffer.from(JSON.stringify(claims)).toString("base64url") + ".c3ludGhldGlj";
  const settings: Record<string, string> = {
    NEXT_PUBLIC_SUPABASE_URL: origin,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_abcdefghijklmn0123456789",
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: project,
    BOSS_DISCOUNTS_EXPIRY_PUSH_ENABLED: "true",
    BOSS_DISCOUNTS_EXPIRY_SUPABASE_PROJECT_REF: project,
    BOSS_DISCOUNTS_EXPIRY_WORKER_JWT: token,
    BOSS_DISCOUNTS_EXPIRY_VAPID_PUBLIC_KEY: vapid.publicKey,
    BOSS_DISCOUNTS_EXPIRY_VAPID_PRIVATE_KEY: vapid.privateKey,
  };

  // The membership queue stays in memory. No database, project or provider is contacted.
  const job = { id: randomUUID(), lease_id: randomUUID() };
  const completed = new Map<number, string>();
  const day = 86_400_000;
  const membership = { optedIn: false, expires: Date.UTC(2027, 0, 31) };
  let now = membership.expires - 31 * day;
  const slot = () => Math.ceil((membership.expires - now) / day);
  // Read the current schedule as text. The database remains offline.
  const source = readFileSync(new URL(
    "../../../supabase/migrations/20261205142000_discounts_expiry_push_delivery.sql", import.meta.url,
  ), "utf8");
  const schedule = /where e\.days_before in \(([0-9, ]+)\)/i.exec(source);
  assert.ok(schedule);
  const daysBefore = schedule[1].split(",").map(Number);
  function due() {
    return membership.optedIn && daysBefore.includes(slot());
  }
  t.mock.method(globalThis, "fetch", async (input: string | URL, init: RequestInit) => {
    const url = new URL(input);
    assert.equal(url.origin, origin);
    assert.equal(new Headers(init.headers).get("authorization"), "Bearer " + token);
    assert.equal(init.redirect, "error");
    const body = JSON.parse(String(init.body));
    if (url.pathname.endsWith("_claim")) {
      assert.deepEqual(body, { p_limit: 32 });
      return Response.json(due() && !completed.has(slot()) ? [job] : []);
    }
    assert.equal(body.p_id, job.id);
    assert.equal(body.p_lease, job.lease_id);
    if (url.pathname.endsWith("_authorize")) return Response.json(!due() ? null : {
      endpoint: subscription.p_endpoint, public_key: subscription.p_public_key, auth_secret: subscription.p_auth_secret,
    });
    assert.ok(url.pathname.endsWith("_finish"));
    completed.set(slot(), body.p_result);
    return Response.json(true);
  });

  // Generate an ephemeral loopback certificate in memory. Preserve TLS checks and
  // keep localhost out of the production subscription allowlist.
  const pem = execFileSync("openssl", [
    "req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes",
    "-keyout", "-", "-out", "-", "-subj", "/CN=localhost", "-addext", "subjectAltName=IP:127.0.0.1", "-days", "1",
  ], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const cert = pem.slice(pem.indexOf("-----BEGIN CERTIFICATE"));
  const received: { body: Buffer; headers: IncomingMessage["headers"] }[] = [];
  const server = https.createServer({ cert, key: pem }, async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk);
    received.push({ body: Buffer.concat(chunks), headers: request.headers });
    response.writeHead(201).end();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const request = https.request;
  t.mock.method(https, "request", (options: https.RequestOptions, callback: (response: IncomingMessage) => void) => {
    assert.equal(options.hostname, endpoint.hostname);
    assert.equal(options.path, endpoint.pathname);
    return request({ ...options, hostname: "127.0.0.1", port: address.port, ca: cert, agent: false }, callback);
  });

  const expected = [30, 7, 6, 5, 4, 3, 2, 1];
  for (let days = 31; days >= 0; days--) {
    now = membership.expires - days * day;
    membership.optedIn = false;
    assert.equal(await runExpiryPush(name => settings[name]), 0);
    membership.optedIn = true;
    assert.equal(await runExpiryPush(name => settings[name]), expected.includes(days) ? 1 : 0);
    assert.equal(await runExpiryPush(name => settings[name]), 0);
  }
  assert.deepEqual([...completed.keys()], expected);
  assert.ok([...completed.values()].every(status => status === "sent"));
  assert.equal(received.length, expected.length);
  const messages = received.map(({ body, headers }) => {
    verifyVapid(headers.authorization ?? "", vapid.publicKey, endpoint.origin);
    assert.equal(headers["content-encoding"], "aes128gcm");
    assert.equal(headers.topic, job.id.replaceAll("-", ""));
    assert.equal(headers.ttl, "300");
    const plaintext = ece.decrypt(body, { version: "aes128gcm", privateKey: device, authSecret });
    assert.equal(plaintext.toString(), "Discounts membership expiry reminder");
    return plaintext;
  });
  const plaintext = messages[0];

  // Exercise the shipped service worker with a simulated Notification API.
  const notices: string[] = [];
  const links: string[] = [];
  const handlers = new Map<string, (event: object) => void>();
  runInNewContext(readFileSync(new URL("../public/discount-expiry-push.js", import.meta.url), "utf8"), {
    self: {
      addEventListener: handlers.set.bind(handlers),
      registration: { showNotification: (title: string, options: { body: string }) => notices.push(title + " " + options.body) },
    },
    clients: { openWindow: (path: string) => links.push(path) },
  });
  const event = { waitUntil: () => {}, data: plaintext, notification: { close: () => {} } };
  handlers.get("push")?.(event);
  handlers.get("notificationclick")?.(event);
  assert.deepEqual(notices, ["Boss Bucks Discounts A Discounts membership is expiring soon. Open your Discounts account for details."]);
  assert.deepEqual(links, ["/app/boss-bucks/discounts?surface=account"]);
});
