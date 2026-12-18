import "server-only";
import { PLATFORM_BRANCH } from "../preview-surfaces";
import { parsePublicEnvironment, parseServerEnvironment } from "./validation";

export function getServerEnvironment() {
  // Next inlines static property reads, not the process.env object. Keep the
  // full runtime environment for the accidental public credential check.
  const source = process.env.BOSS_PLATFORM_ORIGIN === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN &&
    process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform" ? {
      NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      ...process.env,
      ...PLATFORM_BRANCH,
    } : process.env;
  parsePublicEnvironment(source);
  return parseServerEnvironment(source);
}
