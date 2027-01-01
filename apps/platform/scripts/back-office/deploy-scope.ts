// Pin one review on the platform project. The PR number is not caller input.
export const reviewId = "75";
const site = "cf09c44d-f28b-45aa-8a18-e4fa81e2008f";
const origin = "https://deploy-preview-" + reviewId + "--thebossplatform.netlify.app";

export function deployScope(env: Record<string, string | undefined>, revision: string) {
  const deploy = env.DEPLOY_ID;
  if (env.NETLIFY !== "true" || env.CONTEXT !== "deploy-preview" ||
      env.SITE_ID !== site || env.REVIEW_ID !== reviewId || env.DEPLOY_PRIME_URL !== origin ||
      (env.HEAD || env.BRANCH) !== "codex/boss-books-fundraiser-back-office" ||
      !deploy || !/^[a-f0-9]{24}$/.test(deploy) ||
      !/^[a-f0-9]{40}$/.test(revision) || env.COMMIT_REF !== revision) {
    throw Error("The back office requires its matching platform pull request preview.");
  }
  return { site, origin, revision, deploy };
}
