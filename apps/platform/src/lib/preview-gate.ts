import { stagingProject } from "./portal-review";
import { timingSafeEqual } from "node:crypto";
import { isPreviewSurface, PLATFORM_BRANCH, PREVIEW_HOSTS } from "./preview-surfaces";

export const previewNoStore = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Netlify-CDN-Cache-Control": "no-store",
  "Vary": "Authorization",
};

export function previewDenial(headers: Headers, environment = {
  NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE,
  BOSS_PLATFORM_ORIGIN: process.env.BOSS_PLATFORM_ORIGIN,
  BOSS_PREVIEW_OWNER_TOKEN: process.env.BOSS_PREVIEW_OWNER_TOKEN,
  NETLIFY: process.env.NETLIFY,
}): Response | null {
  const surface = environment.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE;
  const review = process.env.BOSS_PORTAL_REVIEW_ORIGIN;
  if (!review && surface === undefined) return null;
  if (!isPreviewSurface(surface)) return new Response(null, { status: 503, headers: previewNoStore });

  const configuredOrigin = environment.BOSS_PLATFORM_ORIGIN;
  const token = environment.BOSS_PREVIEW_OWNER_TOKEN;
  const hosted = review
    ? surface === "platform" && configuredOrigin === review &&
      /^https:\/\/deploy-preview-[1-9][0-9]*--thebossplatform\.netlify\.app$/.test(review) &&
      process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === stagingProject &&
      process.env.NEXT_PUBLIC_SUPABASE_URL === `https://${stagingProject}.supabase.co`
    : (configuredOrigin === `https://${PREVIEW_HOSTS[surface]}` ||
    (surface === "platform" && configuredOrigin === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN &&
      process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === PLATFORM_BRANCH.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF));
  const local = !review && environment.NETLIFY !== "true" &&
    /^http:\/\/(?:localhost|127\.0\.0\.1):[0-9]+$/.test(configuredOrigin ?? "");
  if ((!hosted && !local) || !token || !/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return new Response(null, { status: 503, headers: previewNoStore });
  }

  if (headers.get("host") !== new URL(configuredOrigin!).host) {
    return new Response(null, { status: 421, headers: previewNoStore });
  }

  const expected = Buffer.from(`Basic ${Buffer.from(`owner:${token}`).toString("base64")}`);
  const provided = Buffer.from(headers.get("authorization") ?? "");
  if (provided.length === expected.length && timingSafeEqual(provided, expected)) return null;

  return new Response(null, {
    status: 401,
    headers: { ...previewNoStore, "WWW-Authenticate": `Basic realm="BOSS ${surface} preview", charset="UTF-8"` },
  });
}
