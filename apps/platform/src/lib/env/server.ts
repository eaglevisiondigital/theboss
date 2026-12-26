import "server-only";
import { isPortalReview } from "../portal-review";
import { getPublicEnvironment } from "./public";
import { parsePublicEnvironment, parseServerEnvironment } from "./validation";

export function getServerEnvironment() {
  // Netlify functions may not receive build-only settings at runtime. Use
  // the same compiled pins as the browser, verified issuer and preview gate.
  if (isPortalReview()) {
    getPublicEnvironment();
    return parseServerEnvironment({ NODE_ENV: process.env.NODE_ENV, NETLIFY: "true",
      BOSS_PLATFORM_ORIGIN: process.env.BOSS_PORTAL_REVIEW_ORIGIN });
  }
  // Server checks can inspect all configured names for accidental public credentials.
  parsePublicEnvironment(process.env);
  return parseServerEnvironment(process.env);
}
