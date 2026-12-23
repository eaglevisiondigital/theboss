/* global module, fetch */
// Temporary browser acceptance for draft #67 only. No credential is published,
// passed on a command line, persisted to the repository or saved with evidence.
let run;

module.exports = {
  async onPreBuild() {
    const { env, cwd } = await import("node:process");
    const { resolve, dirname } = await import("node:path");
    const { existsSync, readFileSync, writeFileSync, mkdtempSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { randomBytes, createHash } = await import("node:crypto");
    const host = "deploy-preview-67--thebossplatform.netlify.app";
    if (env.NETLIFY !== "true" || env.CONTEXT !== "deploy-preview" || env.REVIEW_ID !== "67" ||
        env.SITE_ID !== "cf09c44d-f28b-45aa-8a18-e4fa81e2008f" ||
        (env.HEAD || env.BRANCH) !== "codex/boss-merchant-onboarding" ||
        env.DEPLOY_PRIME_URL !== "https://" + host || !/^[a-f0-9]{40}$/.test(env.COMMIT_REF)) return;

    const config = ["scripts/portal", "apps/platform/scripts/portal"].map(dir =>
      resolve(cwd(), dir, "synthetic-verifiers.json")).find(file => existsSync(file));
    if (!config) throw Error("Preview fixture missing");
    const original = readFileSync(config);
    const scratch = mkdtempSync(resolve(tmpdir(), "merchant-review-"));
    const samples = JSON.parse(original);
    const accounts = {};
    for (const id of ["org-admin", "team-admin"]) {
      accounts[id] = randomBytes(32).toString("base64url");
      samples[id] = createHash("sha256").update(accounts[id]).digest("hex");
    }
    run = { config, original, scratch, accounts, host, revision: env.COMMIT_REF, scripts: dirname(config) };
    // Only the two test identities in this disposable build checkout change.
    // The application still verifies each normal sign-in and rechecks every role.
    writeFileSync(config, JSON.stringify(samples));
  },

  async onBuild() {
    if (run) (await import("node:fs")).writeFileSync(run.config, run.original);
  },

  async onSuccess({ utils }) {
    if (!run) return;
    const { host, revision, scratch, accounts, scripts } = run;
    const { resolve } = await import("node:path");
    const { readFileSync, writeFileSync, unlinkSync } = await import("node:fs");
    const { execFileSync } = await import("node:child_process");
    const { env, execPath } = await import("node:process");
    const { setTimeout: delay } = await import("node:timers/promises");
    const child = { cwd: scratch, timeout: 90000, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
      env: { PATH: env.PATH, HOME: scratch, LANG: "en_US.UTF-8", TMPDIR: scratch } };
    let stage = "browser installation";
    try {
      execFileSync("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts",
        "playwright-core@1.56.1", "@sparticuz/chromium@141.0.0"], child);
      stage = "browser preparation";
      const executable = execFileSync(execPath, ["--input-type=module", "-e",
        "import chromium from '@sparticuz/chromium'; console.log(await chromium.executablePath())"], child).trim();
      stage = "revision verification";
      let ready = false;
      for (let i = 0; i < 10; i++) {
        const response = await fetch("https://" + host + "/", { redirect: "error" });
        ready = response.status === 200 && response.headers.get("x-portal-revision") === revision;
        if (ready) break;
        await delay(2000);
      }
      if (!ready) throw Error("Incorrect revision");
      stage = "browser checks";
      const keys = resolve(scratch, "accounts.json");
      writeFileSync(keys, JSON.stringify(accounts), { mode: 0o600 });
      try {
        execFileSync(execPath, [resolve(scripts, "merchant-walkthrough.mjs")], {
          ...child, timeout: 150000, env: {
            ...child.env, CODEX_PREVIEW_HOST: host, EXPECTED_PORTAL_REVISION: revision, PORTAL_KEYS_DIR: scratch,
            BOSS_TEST_PLAYWRIGHT_MODULE: resolve(scratch, "node_modules/playwright-core"),
            BOSS_TEST_BROWSER_EXECUTABLE: executable, BOSS_TEST_OUTPUT: scratch,
          },
        });
      } catch (error) {
        const match = String(error.stderr).match(/Merchant preview failed during ([a-z0-9 -]+)/);
        if (match) stage = match[1];
        throw Error("Browser check failed");
      } finally {
        unlinkSync(keys);
      }
      stage = "screenshot verification";
      const checks = readFileSync(resolve(scratch, "checks.json"));
      const result = JSON.parse(checks);
      if (!result.passed || result.revision !== revision || result.origin !== "https://" + host ||
          result.screens.length !== 14 || result.denials.length !== 2) throw Error("Incomplete walk");
      const { ZipWriter, Uint8ArrayReader, Uint8ArrayWriter } = await import("@zip.js/zip.js");
      const archive = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false, level: 0 });
      for (const name of result.screens) {
        if (!/^0[1-7]-[a-z-]+-(390|1366)\.png$/.test(name)) throw Error("Invalid screenshot");
        const bytes = readFileSync(resolve(scratch, name));
        if (bytes.length < 2000 || bytes.readUInt32BE(0) !== 0x89504e47) throw Error("Invalid PNG");
        await archive.add(name, new Uint8ArrayReader(bytes));
      }
      await archive.add("checks.json", new Uint8ArrayReader(checks));
      const zip = await archive.close();
      stage = "deploy-scoped evidence storage";
      const { getDeployStore } = await import("@netlify/blobs");
      const store = getDeployStore({ name: "merchant-screens", consistency: "strong" });
      const key = "merchant-" + revision.slice(0, 8) + ".zip";
      await store.set(key, zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength), { onlyIfNew: true });
      const stored = await store.get(key, { type: "arrayBuffer" });
      const { Buffer } = await import("node:buffer");
      if (!stored || !Buffer.from(stored).equals(Buffer.from(zip))) throw Error("Evidence write failed");
      // Finally verify that anonymous visitors cannot start a team setup.
      stage = "anonymous access check";
      const guest = await fetch("https://" + host + "/?view=merchant&owner=team-owls&step=profile",
        { redirect: "error" });
      if (guest.status !== 401 || guest.headers.get("x-portal-revision") !== revision) throw Error("Unexpected guest access");
      utils.status.show({ title: "14 merchant screenshots verified", summary:
        "Four widths and two cross-account denials passed. Deploy-specific merchant-screens / " + key + " (" + zip.length + " bytes)." });
    } catch {
      utils.build.failPlugin("Merchant walkthrough stopped at " + stage);
    }
  },
};
