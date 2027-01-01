/* global exports, process, fetch, AbortSignal */
// Give Netlify an actionable stage even when the deploy log is unavailable.
// Never forward raw errors, process values or build output to the PR.

// Check the public owner challenge after Netlify has published this preview.
// These requests never send credentials or follow redirects.
exports.onSuccess = async ({ utils }) => {
  const id = process.env.REVIEW_ID;
  if (id !== "73" && id !== "100") return;
  const branch = id === "100" ? "codex/boss-test-nine-20261231" : "codex/boss-hosted-acceptance-20261225";
  const preview = "https://deploy-preview-" + id + "--thebossplatform.netlify.app";
  if (process.env.NETLIFY !== "true" || process.env.CONTEXT !== "deploy-preview" ||
      process.env.SITE_ID !== "cf09c44d-f28b-45aa-8a18-e4fa81e2008f" ||
      process.env.DEPLOY_PRIME_URL !== preview ||
      (process.env.HEAD || process.env.BRANCH) !== branch) return;

  async function checkOwnerChallenge(path, method) {
    const response = await fetch(preview + path, {
      method, redirect: "manual", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    const verified = response.status === 401 &&
      response.headers.get("www-authenticate") === 'Basic realm="BOSS platform preview", charset="UTF-8"' &&
      /\bno-store\b/i.test(response.headers.get("cache-control") ?? "");
    await response.body?.cancel();
    return { verified, status: response.status };
  }

  let path = "/app/account";
  let summary;
  try {
    let result = await checkOwnerChallenge(path, "GET");
    if (result.verified) {
      // Check that an anonymous HEAD cannot read the protected build metadata either.
      path = "/preview-build";
      result = await checkOwnerChallenge(path, "HEAD");
    }
    summary = result.verified
      ? "PR " + id + " account and build metadata returned the BOSS platform preview Basic challenge and no-store"
      : "PR " + id + " " + path + " returned HTTP " + result.status + " without the expected owner challenge or cache policy";
  } catch {
    summary = "PR " + id + " owner challenge could not be reached on " + path;
  }
  utils.status.show({ summary });
};

exports.onError = async ({ utils }) => {
  if (!["73", "100"].includes(process.env.REVIEW_ID) || process.env.CONTEXT !== "deploy-preview") return;
  const stages = new Set(["identity", "validation", "public target validation", "server origin validation", "checkout", "compilation", "packaging"]);
  let stage = "initialization";
  try {
    const { readFile } = await import("node:fs/promises");
    const current = await readFile(".netlify/review-stage", "utf8");
    if (stages.has(current)) stage = current;
    const messages = [
      ...["site", "pull request", "review URL", "deployment", "revision"].map(field =>
        "the portal requires its exact Netlify " + field),
      ...["BOSS_PORTAL_REVIEW_ORIGIN", "BOSS_PLATFORM_ORIGIN", "NEXT_PUBLIC_BOSS_PREVIEW_SURFACE",
        "NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF", "NEXT_PUBLIC_SUPABASE_URL"].map(field =>
        field + " conflicts with the staging review"),
    ];
    const known = messages.find(message => current === "Platform configuration is invalid: " + message + ".");
    if (known) {
      utils.status.show({ summary: "Platform configuration is invalid: " + known + "." });
      return;
    }
  } catch {
    // The build did not reach the review command.
  }
  utils.status.show({ summary: "Platform preview failed during " + stage + "." });
};
