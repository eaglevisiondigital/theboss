import { stagingProject } from "../src/lib/portal-review";
import { EnvironmentConfigurationError } from "../src/lib/env/validation";

type Source = Readonly<Record<string, string | undefined>>;
const platformSite = "cf09c44d-f28b-45aa-8a18-e4fa81e2008f";
const repair = "codex/boss-hosted-acceptance-20261225";

// Only this repair and its original portal review may select the staging
// backend. All other builds keep the existing project and origin checks.
export function portalReviewSettings(env: Source) {
  const branch = env.HEAD || env.BRANCH;
  const original = branch === "codex/boss-portal-structure";
  if (branch !== repair && !original) return undefined;
  const id = env.REVIEW_ID;
  const origin = "https://deploy-preview-" + id + "--thebossplatform.netlify.app";
  if (env.NETLIFY !== "true" || env.CONTEXT !== "deploy-preview" || env.SITE_ID !== platformSite ||
      !id || !/^[1-9][0-9]*$/.test(id) || (id === "65") !== original || env.DEPLOY_PRIME_URL !== origin ||
      !/^[a-f0-9]{24}$/.test(env.DEPLOY_ID ?? "") || !/^[a-f0-9]{40}$/.test(env.COMMIT_REF ?? "")) {
    throw new EnvironmentConfigurationError(["the portal requires its exact Netlify review identity"]);
  }
  const settings = {
    BOSS_PORTAL_REVIEW_ORIGIN: origin,
    BOSS_PLATFORM_ORIGIN: origin,
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: stagingProject,
    NEXT_PUBLIC_SUPABASE_URL: "https://" + stagingProject + ".supabase.co",
  };
  for (const [key, value] of Object.entries(settings)) {
    if (env[key] !== undefined && env[key] !== value) {
      throw new EnvironmentConfigurationError([key + " conflicts with the staging review"]);
    }
  }
  return settings;
}
