import { parsePublicEnvironment } from "./validation";

// Explicit references let Next.js inline only these public values in browser bundles.
export function getPublicEnvironment() {
  // A dynamic lookup lets the review's server read a Functions-scope binding
  // that was absent when Next compiled the app. Never export the runtime env.
  const runtime = typeof window === "undefined" && process.env.BOSS_PORTAL_REVIEW_ORIGIN
    ? process.env : undefined;
  // Do not use a function binding paired with a different project.
  const runtimeUrl = runtime?.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, "");
  const runtimeKey = !runtimeUrl || runtimeUrl === process.env.NEXT_PUBLIC_SUPABASE_URL
    ? runtime?.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY : undefined;
  return parsePublicEnvironment({
    NEXT_PUBLIC_BOSS_PREVIEW_SURFACE: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE,
    NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF: process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: runtime ? runtimeKey : process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
