// Only the reviewed development branch on the platform project can build this
// standalone function. Never permit a production, branch or unrelated site URL.
export function deployScope(env: Record<string, string | undefined>, revision: string) {
  const review = env.REVIEW_ID;
  const origin = "https://deploy-preview-" + review + "--thebossplatform.netlify.app";
  if (env.NETLIFY !== "true" || env.CONTEXT !== "deploy-preview" ||
      env.SITE_ID !== "cf09c44d-f28b-45aa-8a18-e4fa81e2008f" ||
      (env.HEAD || env.BRANCH) !== "codex/boss-portal-structure" ||
      !/^[1-9]\d*$/.test(review ?? "") || env.DEPLOY_PRIME_URL !== origin ||
      !/^[a-f0-9]{24}$/.test(env.DEPLOY_ID ?? "") ||
      !/^[a-f0-9]{40}$/.test(revision) || env.COMMIT_REF !== revision) {
    throw Error("The portal requires the matching platform pull request preview.");
  }
  return { origin, revision, deploy: env.DEPLOY_ID! };
}
