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

export async function getOutdoorForecast(latitude: number, longitude: number, start: string) {
  const daysUntilStart = (Date.parse(start) - Date.now()) / 86_400_000;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180 ||
    !Number.isFinite(daysUntilStart) || daysUntilStart < 0 || daysUntilStart > 7) return null;
  try {
    const request = { headers, signal: AbortSignal.timeout(3_500), next: { revalidate: 1_800 }, redirect: "error" as const };
    const point = await fetch(forecastOrigin + "/points/" + latitude.toFixed(4) + "," + longitude.toFixed(4), request);
    if (!point.ok) return null;
    const data: unknown = await point.json();
    if (!isRecord(data) || !isRecord(data.properties) || typeof data.properties.forecastHourly !== "string") return null;
    const source = new URL(data.properties.forecastHourly);
    if (source.origin !== forecastOrigin || source.search || source.hash ||
      !/^\/gridpoints\/[A-Z]{3}\/\d+,\d+\/forecast\/hourly$/.test(source.pathname)) return null;
    const forecast = await fetch(source, { ...request, signal: AbortSignal.timeout(3_500) });
    return forecast.ok ? forecastPeriod(await forecast.json(), start) : null;
  } catch { return null; }
}
