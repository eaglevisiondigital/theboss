// Only the protected Netlify review build supplies this exact origin. Never
// derive a login destination or select a backend from an incoming Host header.
export const stagingProject = "cfgezlchrknnmpluipjj";
export function isPortalReview() {
  return !!process.env.BOSS_PORTAL_REVIEW_ORIGIN;
}

export function integratedReview() {
  return isPortalReview() && process.env.BOSS_NINE_REVIEW === "true";
}

// A wider read surface only for the pinned integration build. The proxy
// still verifies the owner gate first and /app requires a verified session.
const integratedReads = new Set([
  "/api/child-ledger", "/api/sponsors", "/app/sponsors",
  "/app/families", "/app/people", "/app/athletes", "/app/registrations",
  "/app/teams", "/app/teams/roster", "/app/games", "/app/calendar",
  "/app/boss-bucks", "/app/boss-bucks/deals", "/app/boss-bucks/status",
  "/app/boss-bucks/discounts", "/app/boss-bucks/discounts/near-me",
  "/app/fundraising", "/app/fundraising/allocation", "/app/organizations",
  "/app/merchants", "/app/merchants/discounts", "/app/merchants/discounts/offers",
  "/app/merchants/discounts/intake", "/organizers", "/es/merchants", "/es/trial",
  "/es/trial/austin", "/es/trial/round-rock", "/es/trial/dallas",
  "/money-board/approved-desktop.png",
]);

// Only noncash actions for the exact integrated TEST build. Route handlers
// validate the parsed command again before any RPC. No generic admin writes.
const commands = new Map<string, readonly string[]>([
  ["/api/child-ledger", ["apply"]],
  ["/api/sponsors", ["add", "update", "remove"]],
  ["/app/attendance/mutate", ["response.set"]],
  ["/app/volunteers/mutate", ["assignment.signup", "assignment.cancel"]],
  ["/app/registrations/mutate", ["registration.start", "registration.save", "registration.submit",
    "registration.assign_team", "form.answer", "waiver.sign"]],
  ["/app/fundraising/mutate", ["campaign.create", "campaign.publish", "board.create", "board.configure",
    "board.generate", "board.publish", "fundraiser.enroll", "fundraiser.accept"]],
]);
const discountForms = new Set([
  "/app/merchants/discounts", "/app/merchants/discounts/offers", "/app/merchants/discounts/intake",
]);

export function reviewCommandAllowed(path: string, operation: string) {
  if (!isPortalReview()) return true;
  if ((operation === "campaign.publish" || operation === "board.publish") &&
      process.env.BOSS_PORTAL_REVIEW_ORIGIN !== "https://deploy-preview-100--thebossplatform.netlify.app") return false;
  return integratedReview() && commands.get(path)?.includes(operation) === true;
}

export const winterBoard = "8c411be3-2ca8-c393-2d88-e18351f55d93";
export const testSupporter = "52737581-1a10-464c-99a0-11d5e360afd9";

function pr100TestPreviewEnabled() {
  return integratedReview() &&
    process.env.BOSS_PORTAL_REVIEW_ORIGIN === "https://deploy-preview-100--thebossplatform.netlify.app" &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === stagingProject &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === `https://${stagingProject}.supabase.co`;
}

export function pr100TestCheckoutEnabled() {
  return pr100TestPreviewEnabled();
}

export function pr100TestGiftEnabled() {
  return pr100TestPreviewEnabled() &&
    process.env.BOSS_PLATFORM_ORIGIN === process.env.BOSS_PORTAL_REVIEW_ORIGIN;
}

export const testGiftPage = "/fundraise/test-donation";
export const testGiftRecord = testGiftPage + "/record";

export function reviewAccess(path: string, method: string, nine = integratedReview()) {
  if (nine && (path === testGiftPage || path === testGiftRecord)) {
    return pr100TestGiftEnabled() && (path === testGiftPage ? method === "GET" : method === "POST");
  }
  if (nine && pr100TestCheckoutEnabled()) {
    if (/^\/fundraise\/[a-f0-9]{48}$/.test(path)) return method === "GET" || method === "HEAD";
    if (/^\/fundraise\/[a-f0-9]{48}\/test-checkout$/.test(path)) return method === "POST";
  }
  if (method === "POST") return path === "/auth/login" || path === "/auth/logout"
    || (nine && (commands.has(path) || discountForms.has(path)));
  if (method !== "GET" && method !== "HEAD") return false;
  if (nine && (integratedReads.has(path) ||
    /^\/images\/approved\/[a-z0-9-]+\.(png|webp)$/.test(path) ||
    /^\/app\/(teams\/[a-f0-9-]{36}\/engage|stats\/[a-f0-9-]{36})$/.test(path))) return true;
  return ["/", "/app", "/login", "/app/account", "/app/ledger", "/app/finance", "/api/finance", "/preview-build",
    "/brand/boss-plus-approved.png", "/assets/hero-team-single-b.webp"].includes(path)
    || /^\/money-board\/inter-(400|500|800|900)\.woff2$/.test(path)
    || path.startsWith("/_next/static/");
}
