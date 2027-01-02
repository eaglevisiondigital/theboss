import { isPortalReview, pr100TestGiftEnabled, stagingProject } from "../portal-review";

export function giftPreview() {
  if (isPortalReview()) return pr100TestGiftEnabled();
  return process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === stagingProject &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === `https://${stagingProject}.supabase.co`;
}

export function cents(value: string) {
  if (!/^(0|[1-9]\d{0,4})(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ""] = value.split(".");
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return amount >= 1 && amount <= 1000000 ? amount : null;
}
