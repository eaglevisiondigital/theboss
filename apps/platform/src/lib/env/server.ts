import "server-only";
import { isPortalReview } from "../portal-review";
import { getPublicEnvironment } from "./public";
import { PLATFORM_BRANCH } from "../preview-surfaces";
import { parsePublicEnvironment, parseServerEnvironment } from "./validation";

export function getServerEnvironment() {
  // Netlify functions may not receive build-only settings at runtime. Use
  // the same compiled pins as the browser, verified issuer and preview gate.
  if (isPortalReview()) {
    getPublicEnvironment();
    return parseServerEnvironment({ NODE_ENV: process.env.NODE_ENV, NETLIFY: "true",
      BOSS_PLATFORM_ORIGIN: process.env.BOSS_PORTAL_REVIEW_ORIGIN });
  }
  // Next inlines static property reads, not the process.env object. Keep the
  // full runtime environment for the accidental public credential check.
  const source = process.env.BOSS_PLATFORM_ORIGIN === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" ? {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      ...process.env,
      ...PLATFORM_BRANCH,
    } : process.env;
  parsePublicEnvironment(source);
  return parseServerEnvironment(source);
}
