/* global exports, process */
// Give Netlify an actionable stage even when the deploy log is unavailable.
// Never forward raw errors, process values or build output to the PR.

exports.onError = async ({ utils }) => {
  if (process.env.REVIEW_ID !== "73" || process.env.CONTEXT !== "deploy-preview") return;
  const stages = new Set(["identity", "validation", "checkout", "compilation", "packaging"]);
  let stage = "initialization";
  try {
    const { readFile } = await import("node:fs/promises");
    const current = await readFile(".netlify/review-stage", "utf8");
    if (stages.has(current)) stage = current;
  } catch {
    // The build did not reach the review command.
  }
  utils.status.show({ summary: "Platform preview failed during " + stage + "." });
};
