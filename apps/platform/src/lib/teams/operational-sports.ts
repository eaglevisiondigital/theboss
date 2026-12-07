export const operationalSports = {
  track_and_field: "Track and Field",
  swimming: "Swimming",
  cheerleading: "Cheerleading",
} as const;

export type OperationalSport = keyof typeof operationalSports;

export function isOperationalSport(value: unknown): value is OperationalSport {
  return typeof value === "string" && Object.hasOwn(operationalSports, value);
}

export function operationalSportLabel(value: unknown) {
  return isOperationalSport(value) ? operationalSports[value] : null;
}
