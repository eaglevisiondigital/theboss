export const PREVIEW_HOSTS = {
  platform: "boss-round10-platform-preview.netlify.app",
  bossplus: "boss-round10-bossplus-preview.netlify.app",
} as const;

// A separate, fixed Platform Synthetic target for the Round 3 branch build.
export const PLATFORM_BRANCH = {
  NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: "platform",
  NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: "cfgezlchrknnmpluipjj",
  BOSS_PLATFORM_ORIGIN: "https://codex-boss-round3-candidate--thebossplatform.netlify.app",
} as const;

export function isPreviewSurface(value: string | undefined): value is keyof typeof PREVIEW_HOSTS {
  return value === "platform" || value === "bossplus";
}
