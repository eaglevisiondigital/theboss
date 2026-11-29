import { parsePublicEnvironment } from "./validation";

// Explicit references let Next.js inline only these public values in browser bundles.
export function getPublicEnvironment() {
  return parsePublicEnvironment({
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE,
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
