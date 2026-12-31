import { portalReviewSettings } from "./scripts/portal-review";
import type { NextConfig } from "next";
import path from "node:path";
import { SECURITY_HEADERS } from "./src/lib/security-headers";
import { platformBranchSettings } from "./scripts/platform-branch";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  // Only public build identifiers and the validated, fixed preview settings.
  env: {
    BOSS_PORTAL_REVIEW_ORIGIN: "",
    BOSS_NINE_REVIEW: "",
    ...platformBranchSettings(process.env),
    ...portalReviewSettings(process.env),
    BOSS_DIAGNOSTIC_COMMIT: /^[a-f0-9]{40}$/.test(process.env.COMMIT_REF ?? "") ? process.env.COMMIT_REF : "local",
    BOSS_DIAGNOSTIC_DEPLOY: /^[a-f0-9]{24}$/.test(process.env.DEPLOY_ID ?? "") ? process.env.DEPLOY_ID : "local",
  },
  turbopack: { root: path.resolve(process.cwd()) },
  outputFileTracingRoot: path.resolve(process.cwd()),
  async headers() {
    return [
      { source: "/((?!widgets/engage/[^/]+$).*)", headers: [...SECURITY_HEADERS] },
      { source: "/widgets/engage/:widgetId", headers: SECURITY_HEADERS.filter(header =>
        !["X-Frame-Options", "Content-Security-Policy", "Content-Security-Policy-Report-Only"].includes(header.key)) },
      {
        source: "/app/teams/:teamId/watch",
        headers: SECURITY_HEADERS.filter(({ key }) => key.startsWith("Content-Security-Policy")).map(({ key, value }) => ({
          key,
          value: value + "; frame-src https://www.youtube-nocookie.com https://www.facebook.com https://vimeo.com https://player.vimeo.com https://vcloud.blueframetech.com https://pixellot-web-sdk.pixellot.tv",
        })),
      },
      ...["/app/:path*", "/auth/:path*", "/login", "/health"].map((source) => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      })),
      { source: "/recruiting/:path*", headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }, { key: "Netlify-CDN-Cache-Control", value: "no-store" }, { key: "CDN-Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, noimageindex" }] },
    ];
  },
};

export default nextConfig;
