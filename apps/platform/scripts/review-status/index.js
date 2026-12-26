/* global exports, process, fetch, AbortSignal */
// Give Netlify an actionable stage even when the deploy log is unavailable.
// Never forward raw errors, process values or build output to the PR.

// Check the public owner challenge after Netlify has published this preview.
// This is an anonymous GET. It never sends credentials or follows redirects.
exports.onSuccess = async ({ utils }) => {
  const preview = "https://deploy-preview-73--thebossplatform.netlify.app";
  if (process.env.NETLIFY !== "true" || process.env.CONTEXT !== "deploy-preview" ||
      process.env.SITE_ID !== "cf09c44d-f28b-45aa-8a18-e4fa81e2008f" ||
      process.env.REVIEW_ID !== "73" || process.env.DEPLOY_PRIME_URL !== preview ||
      (process.env.HEAD || process.env.BRANCH) !== "codex/boss-hosted-acceptance-20261225") return;

  let summary = "PR 73 owner challenge could not be reached";
  try {
    const response = await fetch(preview + "/app/account", {
      redirect: "manual", credentials: "omit", cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    const challenge = response.headers.get("www-authenticate");
    const verified = response.status === 401 &&
      challenge === 'Basic realm="BOSS platform preview", charset="UTF-8"' &&
      /\bno-store\b/i.test(response.headers.get("cache-control") ?? "");
    summary = verified
      ? "PR 73 /app/account returned HTTP 401 with the BOSS platform preview Basic challenge and no-store"
      : "PR 73 /app/account returned HTTP " + response.status + " without the expected owner challenge or cache policy";
    await response.body?.cancel();
  } catch {
    // Only a fixed summary or HTTP status is safe to share.
  }
  utils.status.show({ summary });
};

exports.onError = async ({ utils }) => {
  if (process.env.REVIEW_ID !== "73" || process.env.CONTEXT !== "deploy-preview") return;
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
