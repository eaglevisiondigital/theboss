import { stagingProject } from "../src/lib/portal-review";
import { BOSS_SUPABASE_URL, EnvironmentConfigurationError, parsePublicEnvironment, validatePublicTarget } from "../src/lib/env/validation";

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
      id !== (original ? "65" : "73") || env.DEPLOY_PRIME_URL !== origin ||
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
    // The platform site's default origin is not the PR's login destination.
    // Replace only this known default with the verified preview URL above.
    if (!original && key === "BOSS_PLATFORM_ORIGIN" && env[key] === "https://thebossplatform.netlify.app") continue;
    if (env[key] !== undefined && env[key] !== value) {
      throw new EnvironmentConfigurationError([key + " conflicts with the staging review"]);
    }
  }
  return settings;
}

export function validateBuildEnvironment(env: Source) {
  const review = portalReviewSettings(env);
  const source = review ? { ...env, ...review } : env;
  // Only the protected #73 server-rendered review supports a function-only
  // binding. An explicit blank or invalid value must still fail the build.
  const runtimeBinding = !!review && env.REVIEW_ID === "73" && env.npm_lifecycle_event === "build"
    && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === undefined;
  if (runtimeBinding) validatePublicTarget(source);
  else parsePublicEnvironment(source);
  return { review, source, runtimeBinding };
}

// Netlify can supply site defaults to every build. Isolate only the verified
// #73 child process. A site URL and its accompanying key must never be reused
// as a staging pair. Unexpected URLs still fail the existing conflict checks.
export function reviewBuildSource(env: Source): Source {
  if ((env.HEAD || env.BRANCH) !== repair) {
    throw new EnvironmentConfigurationError(["the review builder requires the repair branch"]);
  }
  const source = { ...env };
  if (source.NEXT_PUBLIC_SUPABASE_URL === BOSS_SUPABASE_URL) {
    delete source.NEXT_PUBLIC_SUPABASE_URL;
    delete source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  }
  return { ...source, ...portalReviewSettings(source) };
}
