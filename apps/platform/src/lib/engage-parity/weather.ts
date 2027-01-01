import { isSyntheticEngage, syntheticHourlyForecast } from "./synthetic";
import { isRecord } from "../communications/input";

export function forecastPeriod(data: unknown, start: string) {
  if (!isRecord(data) || !isRecord(data.properties) || !Array.isArray(data.properties.periods)) return null;
  const time = Date.parse(start);
  for (const period of data.properties.periods) {
    if (!isRecord(period) || typeof period.startTime !== "string" || typeof period.endTime !== "string" ||
      !(Date.parse(period.startTime) <= time && time < Date.parse(period.endTime))) continue;
    if (typeof period.shortForecast !== "string" || typeof period.temperature !== "number" ||
      !["F", "C"].includes(String(period.temperatureUnit))) return null;
    const weather = period.shortForecast.slice(0, 100);
    return weather + " · " + period.temperature + "°" + period.temperatureUnit;
  }
  return null;
}

const forecastOrigin = "https://api.weather.gov";
const headers = { Accept: "application/geo+json", "User-Agent": "BOSS Engage team calendar (theboss.biz)" };

export async function getOutdoorForecasts(latitude: number, longitude: number, starts: string[]) {
  const fallback = () => new Map(starts.map(start => [start, null] as const));
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
    latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 || !starts.length) return fallback();
  if (process.env.NEXT_PUBLIC_BOSS_PREVIEW_SURFACE) {
    if (!isSyntheticEngage() || latitude !== 35.4844 || longitude !== -97.5038) return fallback();
    const response = syntheticHourlyForecast(Date.now());
    return new Map(starts.map(start => [start, forecastPeriod(response, start)] as const));
  }
  try {
    const request = { headers, signal: AbortSignal.timeout(3_500), next: { revalidate: 1_800 }, redirect: "error" as const };
    const point = await fetch(forecastOrigin + "/points/" + latitude.toFixed(4) + "," + longitude.toFixed(4), request);
    if (!point.ok) return fallback();
    const data: unknown = await point.json();
    if (!isRecord(data) || !isRecord(data.properties) || typeof data.properties.forecastHourly !== "string") return fallback();
    const source = new URL(data.properties.forecastHourly);
    if (source.origin !== forecastOrigin || source.search || source.hash ||
      !/^\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast\/hourly$/.test(source.pathname)) return fallback();
    const forecast = await fetch(source, { ...request, signal: AbortSignal.timeout(3_500) });
    if (!forecast.ok) return fallback();
    const periods: unknown = await forecast.json();
    return new Map(starts.map(start => [start, forecastPeriod(periods, start)] as const));
  } catch { return fallback(); }
}
