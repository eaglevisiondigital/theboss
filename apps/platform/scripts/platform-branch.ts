import { portalReviewSettings } from "./portal-review";
import { PLATFORM_BRANCH } from "../src/lib/preview-surfaces";
import { EnvironmentConfigurationError } from "../src/lib/env/validation";

const platformSite = "cf09c44d-f28b-45aa-8a18-e4fa81e2008f";
const candidate = "codex/boss-round3-candidate";

// Next builds all deploy contexts with NODE_ENV=production. Only Netlify's
// exact branch metadata can select these defaults. Never infer them from a URL
// supplied by the Supabase configuration or an incoming request.
export function platformBranchSettings(source: Readonly<Record<string, string | undefined>>) {
  // An independently verified PR build supplies its own pinned TEST settings.
  if (source.CONTEXT === "deploy-preview" && portalReviewSettings(source)) return undefined;
  // A dedicated preview site may build the same Git branch with its own pins.
  const platformCandidate = source.BRANCH === candidate && (!source.SITE_ID || source.SITE_ID === platformSite);
  if (platformCandidate || source.DEPLOY_PRIME_URL === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN) {
    if (source.NETLIFY !== "true" || source.CONTEXT !== "branch-deploy" ||
        source.SITE_ID !== platformSite || source.BRANCH !== candidate ||
        source.DEPLOY_PRIME_URL !== PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN) {
      throw new EnvironmentConfigurationError(["incomplete or mismatched Netlify staging branch identity"]);
    }
    for (const [name, expected] of Object.entries(PLATFORM_BRANCH)) {
      if (source[name] !== undefined && source[name] !== expected) {
        throw new EnvironmentConfigurationError([`${name} conflicts with the Platform staging branch`]);
      }
    }
    return PLATFORM_BRANCH;
  }
  // The dedicated protected preview sites have their own explicit selectors.
  // Do not let a selector override the production site's canonical validation.
  if (source.SITE_ID === platformSite && source.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE !== undefined) {
    throw new EnvironmentConfigurationError(["the Platform site requires the canonical Boss project outside its staging branch"]);
  }
  return undefined;
}
