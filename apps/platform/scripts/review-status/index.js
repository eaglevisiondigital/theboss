/* global exports, process */
// Give Netlify an actionable stage even when the deploy log is unavailable.
// Never forward raw errors, process values or build output to the PR.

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
