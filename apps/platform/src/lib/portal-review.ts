// Only the protected Netlify review build supplies this exact origin. Never
// derive a login destination or select a backend from an incoming Host header.
export const stagingProject = "cfgezlchrknnmpluipjj";
export function isPortalReview() {
  return !!process.env.BOSS_PORTAL_REVIEW_ORIGIN;
}

export function reviewAccess(path: string, method: string) {
  if (method === "POST") return path === "/auth/login" || path === "/auth/logout";
  if (method !== "GET" && method !== "HEAD") return false;
  return ["/", "/app", "/login", "/app/account", "/app/ledger", "/app/finance", "/api/finance", "/preview-build",
    "/brand/boss-plus-approved.png", "/assets/hero-team-single-b.webp"].includes(path)
    || /^\/money-board\/inter-(400|500|800|900)\.woff2$/.test(path)
    || path.startsWith("/_next/static/");
}
