import { PREVIEW_HOSTS } from "../src/lib/preview-surfaces";
import { stagingProject } from "../src/lib/portal-review";
import { EnvironmentConfigurationError, parsePublicEnvironment, validatePublicTarget } from "../src/lib/env/validation";

type Source = Readonly<Record<string, string | undefined>>;
const platformSite = "cf09c44d-f28b-45aa-8a18-e4fa81e2008f";
const integrated = "codex/boss-test-nine-20261231";
const repair = "codex/boss-hosted-acceptance-20261225";

// Only the named reviews may select the staging
// backend. All other builds keep the existing project and origin checks.
export function portalReviewSettings(env: Source) {
  const branch = env.HEAD || env.BRANCH;
  const original = branch === "codex/boss-portal-structure";
  const nine = branch === integrated;
  if (branch !== repair && !original && !nine) return undefined;
  const id = env.REVIEW_ID;
  const origin = "https://deploy-preview-" + id + "--thebossplatform.netlify.app";
  const identity = [
    ["site", env.NETLIFY === "true" && env.SITE_ID === platformSite],
    ["pull request", env.CONTEXT === "deploy-preview" && (nine ? id === "100" && (env.BOSS_TEST_REVIEW_ID === undefined || env.BOSS_TEST_REVIEW_ID === id) : id === (original ? "65" : "73"))],
    ["review URL", env.DEPLOY_PRIME_URL === origin],
    ["deployment", /^[a-f0-9]{24}$/.test(env.DEPLOY_ID ?? "")],
    ["revision", /^[a-f0-9]{40}$/.test(env.COMMIT_REF ?? "")],
  ] as const;
  for (const [field, matches] of identity) {
    if (!matches) throw new EnvironmentConfigurationError(["the portal requires its exact Netlify " + field]);
  }
  const settings = {
    ...(nine ? { BOSS_NINE_REVIEW: "true" } : {}),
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
  const runtimeBinding = !!review && (env.REVIEW_ID === "73" || review.BOSS_NINE_REVIEW === "true") && env.npm_lifecycle_event === "build"
    && env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY === undefined;
  if (runtimeBinding) validatePublicTarget(source);
  else parsePublicEnvironment(source);
  return { review, source, runtimeBinding };
}

// Site-wide URL defaults must not select the backend of this PR. Only the
// exact Netlify identity can obtain a source with the fixed staging target.
// Outside this launcher, conflicting inputs still fail closed.
export function reviewBuildSource(env: Source): Source {
  if (![repair, integrated].includes(env.HEAD || env.BRANCH || "")) {
    throw new EnvironmentConfigurationError(["the review builder requires the repair branch"]);
  }
  const source = { ...env };
  // The branch site and the designated staging site have different login
  // destinations. Neither is allowed to receive this PR's sign-in redirect.
  const origin = source.BOSS_PLATFORM_ORIGIN?.replace(/\/$/, "");
  if (origin !== undefined && [
    "", "https://thebossplatform.netlify.app", "https://" + PREVIEW_HOSTS.platform,
    "https://codex-boss-round3-candidate--thebossplatform.netlify.app",
  ].includes(origin)) delete source.BOSS_PLATFORM_ORIGIN;
  // The review authenticates only on the server. Keep the Netlify function
  // binding out of all build artifacts. The protected routes validate it on
  // every request and return 503 if the runtime configuration is unusable.
  delete source.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  delete source.NEXT_PUBLIC_SUPABASE_URL;
  const review = portalReviewSettings(source);
  if (!review) throw new EnvironmentConfigurationError(["the portal requires its exact Netlify site"]);
  return { ...source, ...review };
}
