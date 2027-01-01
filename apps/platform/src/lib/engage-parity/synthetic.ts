// These isolated responses are only for the pinned Platform Synthetic project.
// Read the static build variables individually so Next can inline branch settings.
import { PLATFORM_BRANCH } from "../preview-surfaces";

export function isSyntheticEngage() {
  const origin = process.env.BOSS_PLATFORM_ORIGIN;
  const local = process.env.NETLIFY !== "true" && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin ?? "");
  const project = PLATFORM_BRANCH.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF;
  return (origin === PLATFORM_BRANCH.BOSS_PLATFORM_ORIGIN || local)
    && process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE === "platform"
    && process.env.NEXT_PUBLIC_BOSS_PREVIEW_SUPABASE_PROJECT_REF === project
    && process.env.NEXT_PUBLIC_SUPABASE_URL === `https://${project}.supabase.co`;
}

// One synthetic response for the fixture point. It is independent of event times.
export function syntheticHourlyForecast(now: number) {
  const hour = 3_600_000;
  const start = Math.floor(now / hour) * hour;
  const periods = Array.from({ length: 168 }, (_, offset) => {
    const from = new Date(start + offset * hour);
    const to = new Date(from.getTime() + hour);
    const label = (time: Date) => time.toISOString().slice(11, 16);
    return {
      startTime: from.toISOString(), endTime: to.toISOString(),
      shortForecast: `Synthetic forecast · ${label(from)}–${label(to)} UTC · Clear`,
      temperature: 50 + from.getUTCHours(), temperatureUnit: "F",
    };
  });
  return { properties: { periods } };
}
