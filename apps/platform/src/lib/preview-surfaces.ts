export const PREVIEW_HOSTS = {
  platform: "boss-round10-platform-preview.netlify.app",
  bossplus: "boss-round10-bossplus-preview.netlify.app",
} as const;

export function isPreviewSurface(value: string | undefined): value is keyof typeof PREVIEW_HOSTS {
  return value === "platform" || value === "bossplus";
}
