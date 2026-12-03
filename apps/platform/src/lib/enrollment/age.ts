// Dates of birth are calendar dates. Use UTC to agree with stored date-only values.
export function enrollmentAgeYears(value: string, today = new Date()): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return undefined;
  const birthday = new Date(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(birthday.getTime()) || birthday.toISOString().slice(0, 10) !== value) {
    return undefined;
  }
  const years = today.getUTCFullYear() - birthday.getUTCFullYear();
  const beforeBirthday = today.getUTCMonth() < birthday.getUTCMonth() ||
    (today.getUTCMonth() === birthday.getUTCMonth() && today.getUTCDate() < birthday.getUTCDate());
  const age = years - Number(beforeBirthday);
  return age >= 0 ? age : undefined;
}
